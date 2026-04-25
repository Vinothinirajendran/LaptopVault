const mongoose = require('mongoose');

const saleSchema = new mongoose.Schema({
  invoiceNumber: { type: String, unique: true, required: true },
  customer: {
    ref: { type: mongoose.Schema.Types.ObjectId, ref: 'Customer' },
    name: { type: String, required: true },
    email: { type: String },
    phone: { type: String },
    address: { type: String },
    gstin: { type: String }
  },
  items: [{
    laptop: { type: mongoose.Schema.Types.ObjectId, ref: 'Laptop', required: true },
    laptopName: { type: String, required: true },
    sku: { type: String },
    quantity: { type: Number, required: true, min: 1 },
    unitPrice: { type: Number, required: true },
    discount: { type: Number, default: 0 },
    total: { type: Number, required: true }
  }],
  subtotal: { type: Number, required: true },
  couponCode: { type: String },
  couponDiscount: { type: Number, default: 0 },
  taxRate: { type: Number, default: 18 },
  taxAmount: { type: Number, required: true },
  totalAmount: { type: Number, required: true },
  paymentMethod: { type: String, enum: ['Cash','Card','UPI','Bank Transfer','EMI'], required: true },
  paymentStatus: { type: String, enum: ['Paid','Pending','Partial','Refunded'], default: 'Paid' },
  notes: { type: String },
  returnReason: { type: String },
  refundAmount: { type: Number, default: 0 },
  returnedAt: { type: Date },
  soldBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

saleSchema.pre('validate', async function (next) {
  if (!this.invoiceNumber) {
    const count = await mongoose.model('Sale').countDocuments();
    this.invoiceNumber = 'INV-' + new Date().getFullYear() + '-' + String(count + 1).padStart(4, '0');
  }
  next();
});

module.exports = mongoose.model('Sale', saleSchema);