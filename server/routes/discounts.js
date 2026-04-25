const express = require('express');
const router = express.Router();
const Discount = require('../models/Discount');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const discounts = await Discount.find().sort({ createdAt:-1 });
    res.json({ discounts });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', protect, authorize('admin','manager'), async (req, res) => {
  try {
    const discount = await Discount.create({ ...req.body, createdBy: req.user._id });
    res.status(201).json({ discount });
  } catch (err) {
    if (err.code===11000) return res.status(400).json({ message: 'Coupon code already exists' });
    res.status(500).json({ message: err.message });
  }
});

router.post('/validate', protect, async (req, res) => {
  try {
    const { code, orderValue } = req.body;
    const discount = await Discount.findOne({ code: code.toUpperCase(), isActive:true });
    if (!discount) return res.status(404).json({ message: 'Invalid coupon code' });
    const now = new Date();
    if (now < discount.validFrom || now > discount.validUntil) return res.status(400).json({ message: 'Coupon expired' });
    if (discount.usageLimit && discount.usedCount >= discount.usageLimit) return res.status(400).json({ message: 'Usage limit reached' });
    if (orderValue < discount.minOrderValue) return res.status(400).json({ message: 'Min order ₹'+discount.minOrderValue+' required' });
    let discountAmount = discount.type==='percentage' ? (orderValue*discount.value)/100 : discount.value;
    if (discount.maxDiscount) discountAmount = Math.min(discountAmount, discount.maxDiscount);
    res.json({ discount, discountAmount: Math.round(discountAmount) });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/:id', protect, authorize('admin','manager'), async (req, res) => {
  try {
    const discount = await Discount.findByIdAndUpdate(req.params.id, req.body, { new:true });
    res.json({ discount });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    await Discount.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
