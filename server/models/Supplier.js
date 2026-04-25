const mongoose = require('mongoose');

const supplierSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  contactPerson: { type: String },
  email: { type: String, trim: true, lowercase: true },
  phone: { type: String },
  address: { type: String },
  city: { type: String },
  gstin: { type: String },
  brands: [{ type: String }],
  paymentTerms: { type: String, default: 'Net 30' },
  rating: { type: Number, min: 1, max: 5, default: 3 },
  isActive: { type: Boolean, default: true },
  notes: { type: String }
}, { timestamps: true });

module.exports = mongoose.model('Supplier', supplierSchema);
