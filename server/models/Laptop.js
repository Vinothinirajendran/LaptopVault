const mongoose = require('mongoose');

const laptopSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  brand: { type: String, required: true, enum: ['Apple','Dell','HP','Lenovo','Asus','Acer','MSI','Samsung','Microsoft','Razer','Other'] },
  model: { type: String, required: true, trim: true },
  sku: { type: String, required: true, unique: true, uppercase: true, trim: true },
  category: { type: String, enum: ['Gaming','Business','Ultrabook','Budget','Workstation','Chromebook','2-in-1'], required: true },
  specs: {
    processor: { type: String, required: true },
    ram: { type: String, required: true },
    storage: { type: String, required: true },
    display: { type: String, required: true },
    gpu: { type: String, default: 'Integrated' },
    battery: { type: String },
    os: { type: String, default: 'Windows 11' },
    weight: { type: String }
  },
  pricing: {
    costPrice: { type: Number, required: true, min: 0 },
    sellingPrice: { type: Number, required: true, min: 0 },
    discount: { type: Number, default: 0, min: 0, max: 100 }
  },
  inventory: {
    quantity: { type: Number, required: true, default: 0, min: 0 },
    minStockLevel: { type: Number, default: 5 },
    location: { type: String, default: 'Main Showroom' }
  },
  supplier: { type: mongoose.Schema.Types.ObjectId, ref: 'Supplier' },
  tags: [{ type: String }],
  status: { type: String, enum: ['Active','Discontinued','Coming Soon'], default: 'Active' },
  warranty: { type: String, default: '1 Year' },
  addedBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }
}, { timestamps: true, toJSON: { virtuals: true } });

laptopSchema.virtual('effectivePrice').get(function () {
  return this.pricing.sellingPrice * (1 - this.pricing.discount / 100);
});
laptopSchema.virtual('profitMargin').get(function () {
  const ep = this.pricing.sellingPrice * (1 - this.pricing.discount / 100);
  return (((ep - this.pricing.costPrice) / ep) * 100).toFixed(2);
});
laptopSchema.virtual('stockStatus').get(function () {
  if (this.inventory.quantity === 0) return 'Out of Stock';
  if (this.inventory.quantity <= this.inventory.minStockLevel) return 'Low Stock';
  return 'In Stock';
});

laptopSchema.index({ brand: 1, category: 1 });
laptopSchema.index({ sku: 1 });
laptopSchema.index({ name: 'text', brand: 'text', model: 'text' });

module.exports = mongoose.model('Laptop', laptopSchema);
