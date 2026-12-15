const fs = require('fs');
const path = require('path');
const multer = require('multer');

const UPLOADS_DIR = path.resolve(__dirname, '../../uploads');

// Ensure the uploads directory exists even if cloned fresh
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const ALLOWED_MIME_TO_EXT = {
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/webp': '.webp',
};

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, UPLOADS_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = ALLOWED_MIME_TO_EXT[file.mimetype] || path.extname(file.originalname).toLowerCase();
    const uniqueSuffix = `${Date.now()}-${Math.round(Math.random() * 1e6)}`;
    cb(null, `product-${uniqueSuffix}${ext}`);
  },
});

function imageFileFilter(_req, file, cb) {
  if (!ALLOWED_MIME_TO_EXT[file.mimetype]) {
    const err = new Error('Only JPG, PNG, and WEBP image files are allowed.');
    err.statusCode = 400;
    return cb(err);
  }
  return cb(null, true);
}

const uploadProductImage = multer({
  storage,
  fileFilter: imageFileFilter,
  limits: {
    fileSize: 5 * 1024 * 1024, // 5 MB max
  },
});

/**
 * Deletes a locally uploaded image file when a product is deleted,
 * its image is replaced, or a create/update request fails after upload.
 */
function deleteLocalImageIfExists(imageUrl) {
  if (!imageUrl || typeof imageUrl !== 'string' || !imageUrl.startsWith('/uploads/')) {
    return;
  }

  // path.basename prevents path traversal (e.g. "../../server.js")
  const filename = path.basename(imageUrl);
  if (!filename || filename === '.gitkeep') {
    return;
  }

  const fullPath = path.join(UPLOADS_DIR, filename);
  if (fs.existsSync(fullPath)) {
    fs.unlink(fullPath, (err) => {
      if (err) {
        console.error(`Failed to delete old image ${fullPath}:`, err.message);
      }
    });
  }
}

module.exports = {
  UPLOADS_DIR,
  uploadProductImage,
  deleteLocalImageIfExists,
};
