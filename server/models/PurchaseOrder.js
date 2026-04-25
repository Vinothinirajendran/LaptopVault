const mongoose = require('mongoose');

const poSchema = new mongoose.Schema({
  poNumber: { type: String, unique: true },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier', required: true },
  supplierName: { type: String },
  items: [{
    laptop: { type: mongoose.Schema.Types.ObjectId, ref: 'Laptop' },
    laptopName: { type: String, required: true },
    sku: { type: String },
    quantity: { type: Number, required: true, min: 1 },
    unitCost: { type: Number, required: true },
    total: { type: Number, required: true }
  }],
  subtotal: { type: Number, required: true },
  taxAmount: { type: Number, default: 0 },
  totalAmount: { type: Number, required: true },
  status: { type: String, enum: ['Draft','Ordered','Partially Received','Received','Cancelled'], default: 'Draft' },
  expectedDelivery: { type: Date },
  receivedDate: { type: Date },
  notes: { type: String },
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true });

poSchema.pre('validate', async function (next) {
  if (!this.poNumber) {
    const count = await mongoose.model('PurchaseOrder').countDocuments();
    this.poNumber = 'PO-' + new Date().getFullYear() + '-' + String(count + 1).padStart(4, '0');
  }
  next();
});

module.exports = mongoose.model('PurchaseOrder', poSchema);
