const express = require('express');
const Product = require('../models/Product');
const { requireAuth, requireAdmin } = require('../middleware/auth');
const { uploadProductImage, deleteLocalImageIfExists } = require('../middleware/upload');

const router = express.Router();

/**
 * Escapes special regex characters in user search text so RegExp never crashes.
 */
function escapeRegex(text) {
  return text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Normalizes tags from multiple input styles into a unique lowercase array:
 * - Array: ["Keto", "No Sugar"] -> ["keto", "no sugar"]
 * - JSON string (from form-data): '["keto", "no sugar"]' -> ["keto", "no sugar"]
 * - Comma-separated string: "keto, no sugar" -> ["keto", "no sugar"]
 */
function parseTags(rawTags) {
  if (rawTags === undefined) {
    return undefined;
  }

  let items = [];
  if (Array.isArray(rawTags)) {
    items = rawTags;
  } else if (typeof rawTags === 'string') {
    const trimmed = rawTags.trim();
    if (!trimmed) {
      return [];
    }
    if (trimmed.startsWith('[')) {
      try {
        const parsed = JSON.parse(trimmed);
        items = Array.isArray(parsed) ? parsed : [trimmed];
      } catch (_err) {
        items = trimmed.split(',');
      }
    } else {
      items = trimmed.split(',');
    }
  } else {
    return [];
  }

  const normalized = items
    .map((tag) => String(tag).trim().toLowerCase())
    .filter(Boolean);

  return [...new Set(normalized)];
}

/**
 * Parses booleans from either JSON booleans or multipart/form-data strings ("true"/"false").
 * Returns null if the value is not a valid boolean representation.
 */
function parseBoolean(value) {
  if (typeof value === 'boolean') {
    return value;
  }
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase();
    if (normalized === 'true') return true;
    if (normalized === 'false') return false;
  }
  return null;
}

/**
 * Extracts and validates product fields from req.body and optional uploaded req.file.
 * Used by both create (POST) and update (PUT/PATCH) routes.
 */
function extractProductFields(body, file) {
  const fields = {};

  if (body.name !== undefined) {
    fields.name = String(body.name).trim();
  }
  if (body.description !== undefined) {
    fields.description = String(body.description).trim();
  }
  if (body.category !== undefined) {
    fields.category = String(body.category).trim().toLowerCase() || 'cookies';
  }
  if (body.price !== undefined) {
    const parsedPrice = Number(body.price);
    if (body.price === '' || Number.isNaN(parsedPrice)) {
      const err = new Error('Price must be a valid number.');
      err.statusCode = 400;
      throw err;
    }
    fields.price = parsedPrice;
  }
  if (body.tags !== undefined) {
    fields.tags = parseTags(body.tags);
  }
  if (body.inStock !== undefined) {
    const parsedStock = parseBoolean(body.inStock);
    if (parsedStock === null) {
      const err = new Error('inStock must be true or false.');
      err.statusCode = 400;
      throw err;
    }
    fields.inStock = parsedStock;
  }

  if (file) {
    fields.imageUrl = `/uploads/${file.filename}`;
  } else if (body.imageUrl !== undefined) {
    fields.imageUrl = String(body.imageUrl).trim();
  }

  return fields;
}

/**
 * GET /api/products/tags
 * Public route: returns all distinct dietary tags currently used across products.
 * Useful for building the filter buttons on the frontend.
 */
router.get('/tags', async (_req, res, next) => {
  try {
    const tags = await Product.distinct('tags');
    tags.sort();
    res.json({ tags });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/products
 * Public route: lists products with optional filtering.
 * Query params:
 *   - tags: comma-separated list, e.g. ?tags=keto,no sugar
 *   - match: "all" (default, must have all tags) or "any" (has at least one tag)
 *   - category: e.g. ?category=cookies
 *   - inStock: ?inStock=true or ?inStock=false
 *   - search: keyword search in product name or description
 */
router.get('/', async (req, res, next) => {
  try {
    const filter = {};

    const tagList = parseTags(req.query.tags);
    if (tagList && tagList.length > 0) {
      filter.tags = req.query.match === 'any' ? { $in: tagList } : { $all: tagList };
    }

    if (req.query.category) {
      filter.category = String(req.query.category).trim().toLowerCase();
    }

    if (req.query.inStock !== undefined) {
      const parsedStock = parseBoolean(req.query.inStock);
      if (parsedStock !== null) {
        filter.inStock = parsedStock;
      }
    }

    if (req.query.search) {
      const regex = new RegExp(escapeRegex(String(req.query.search).trim()), 'i');
      filter.$or = [{ name: regex }, { description: regex }];
    }

    const products = await Product.find(filter).sort({ createdAt: -1 });
    res.json({ count: products.length, products });
  } catch (error) {
    next(error);
  }
});

/**
 * GET /api/products/:id
 * Public route: returns a single product by its MongoDB ID.
 */
router.get('/:id', async (req, res, next) => {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }
    return res.json({ product });
  } catch (error) {
    return next(error);
  }
});

/**
 * POST /api/products
 * Protected route (baker/admin only): creates a new baked good.
 * Supports either JSON or multipart/form-data (with optional `image` file field).
 */
router.post(
  '/',
  requireAuth,
  requireAdmin,
  uploadProductImage.single('image'),
  async (req, res, next) => {
    try {
      const fields = extractProductFields(req.body, req.file);
      fields.createdBy = req.user._id;

      const product = await Product.create(fields);
      return res.status(201).json({
        message: 'Product created successfully.',
        product,
      });
    } catch (error) {
      return next(error);
    }
  }
);

/**
 * Shared handler for PUT and PATCH /api/products/:id.
 * Updates product fields and replaces/cleans up the old local image if a new one is uploaded.
 */
async function updateProductHandler(req, res, next) {
  try {
    const product = await Product.findById(req.params.id);
    if (!product) {
      if (req.file) {
        deleteLocalImageIfExists(`/uploads/${req.file.filename}`);
      }
      return res.status(404).json({ error: 'Product not found.' });
    }

    const updates = extractProductFields(req.body, req.file);
    const oldImageUrl = product.imageUrl;

    Object.assign(product, updates);
    await product.save();

    if (updates.imageUrl !== undefined && oldImageUrl && oldImageUrl !== product.imageUrl) {
      deleteLocalImageIfExists(oldImageUrl);
    }

    return res.json({
      message: 'Product updated successfully.',
      product,
    });
  } catch (error) {
    return next(error);
  }
}

router.put(
  '/:id',
  requireAuth,
  requireAdmin,
  uploadProductImage.single('image'),
  updateProductHandler
);

router.patch(
  '/:id',
  requireAuth,
  requireAdmin,
  uploadProductImage.single('image'),
  updateProductHandler
);

/**
 * DELETE /api/products/:id
 * Protected route (baker/admin only): deletes a product and its local uploaded image.
 */
router.delete('/:id', requireAuth, requireAdmin, async (req, res, next) => {
  try {
    const product = await Product.findByIdAndDelete(req.params.id);
    if (!product) {
      return res.status(404).json({ error: 'Product not found.' });
    }

    deleteLocalImageIfExists(product.imageUrl);
    return res.json({ message: 'Product deleted successfully.' });
  } catch (error) {
    return next(error);
  }
});

module.exports = router;
