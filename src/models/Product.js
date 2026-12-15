const mongoose = require('mongoose');

/**
 * Represents a homemade baked good in the shop.
 * `tags` stores normalized lowercase dietary labels like:
 * ["keto", "no sugar", "gluten-free", "low carb"]
 */
const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: [120, 'Product name cannot exceed 120 characters'],
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [2000, 'Description cannot exceed 2000 characters'],
    },
    price: {
      type: Number,
      required: [true, 'Price is required'],
      min: [0, 'Price cannot be negative'],
    },
    category: {
      type: String,
      trim: true,
      lowercase: true,
      default: 'cookies',
    },
    tags: {
      type: [String],
      default: [],
      index: true,
    },
    // Stores either a local upload path (e.g. "/uploads/170000-cookie.jpg") or an external URL
    imageUrl: {
      type: String,
      trim: true,
      default: '',
    },
    inStock: {
      type: Boolean,
      default: true,
    },
    createdBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Product', productSchema);
