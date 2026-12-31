const mongoose = require('mongoose');

const productSchema = new mongoose.Schema({
  name: { type: String, required: true },
  description: { type: String, required: true },
  price: { type: Number, required: true, min: [0, 'Price cannot be negative'] },
  category: { type: String, required: true },
  stock: { type: Number, required: true, min: [0, 'Stock cannot be negative'] },
  imageUrl: { type: String, required: true },
  vendorId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Vendor',
    required: true
  },
  ratings: { type: Number, default: 0 },
  numReviews: { type: Number, default: 0 },
  gender: { type: String },
  brand: { type: String },
  discount: { type: Number, default: 0, min: [0, 'Discount cannot be negative'], max: [100, 'Discount cannot exceed 100'] },
  sizes: [{ type: String }],
  colors: [{ type: String }],
  fabric: { type: String },
  fit: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Product', productSchema);