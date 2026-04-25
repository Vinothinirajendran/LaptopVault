const express = require('express');
const router = express.Router();
const Laptop = require('../models/Laptop');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const { page=1, limit=10, search, brand, category, status, sortBy='createdAt', sortOrder='desc', minPrice, maxPrice } = req.query;
    const query = {};
    if (search) query.$text = { $search: search };
    if (brand) query.brand = brand;
    if (category) query.category = category;
    if (status) query.status = status;
    if (minPrice || maxPrice) { query['pricing.sellingPrice'] = {}; if (minPrice) query['pricing.sellingPrice'].$gte = Number(minPrice); if (maxPrice) query['pricing.sellingPrice'].$lte = Number(maxPrice); }
    const [laptops, total] = await Promise.all([
      Laptop.find(query).sort({ [sortBy]: sortOrder==='desc'?-1:1 }).limit(Number(limit)).skip((Number(page)-1)*Number(limit)).populate('addedBy','name').populate('supplier','name'),
      Laptop.countDocuments(query)
    ]);
    res.json({ laptops, pagination: { total, page: Number(page), pages: Math.ceil(total/Number(limit)), limit: Number(limit) } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/stats', protect, async (req, res) => {
  try {
    const [totalCount, outOfStock, lowStock, categories, valueAgg] = await Promise.all([
      Laptop.countDocuments({ status:'Active' }),
      Laptop.countDocuments({ 'inventory.quantity':0, status:'Active' }),
      Laptop.countDocuments({ $expr: { $and: [{ $gt:['$inventory.quantity',0] }, { $lte:['$inventory.quantity','$inventory.minStockLevel'] }] } }),
      Laptop.aggregate([{ $group: { _id:'$category', count:{$sum:1}, totalQty:{$sum:'$inventory.quantity'} } }]),
      Laptop.aggregate([{ $group: { _id:null, value:{$sum:{$multiply:['$pricing.costPrice','$inventory.quantity']}} } }])
    ]);
    res.json({ totalProducts: totalCount, outOfStock, lowStock, inventoryValue: valueAgg[0]?.value||0, byCategory: categories });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const laptop = await Laptop.findById(req.params.id).populate('addedBy','name email').populate('supplier','name');
    if (!laptop) return res.status(404).json({ message: 'Not found' });
    res.json({ laptop });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', protect, authorize('admin','manager'), async (req, res) => {
  try {
    const laptop = await Laptop.create({ ...req.body, addedBy: req.user._id });
    res.status(201).json({ laptop });
  } catch (err) {
    if (err.code===11000) return res.status(400).json({ message: 'SKU already exists' });
    res.status(500).json({ message: err.message });
  }
});

router.put('/:id', protect, authorize('admin','manager'), async (req, res) => {
  try {
    const laptop = await Laptop.findByIdAndUpdate(req.params.id, req.body, { new:true, runValidators:true });
    if (!laptop) return res.status(404).json({ message: 'Not found' });
    res.json({ laptop });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/:id/stock', protect, async (req, res) => {
  try {
    const { quantity, operation='set' } = req.body;
    const laptop = await Laptop.findById(req.params.id);
    if (!laptop) return res.status(404).json({ message: 'Not found' });
    if (operation==='add') laptop.inventory.quantity += Number(quantity);
    else if (operation==='subtract') { if (laptop.inventory.quantity < quantity) return res.status(400).json({ message: 'Insufficient stock' }); laptop.inventory.quantity -= Number(quantity); }
    else laptop.inventory.quantity = Number(quantity);
    await laptop.save();
    res.json({ laptop });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:id', protect, authorize('admin'), async (req, res) => {
  try {
    await Laptop.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
