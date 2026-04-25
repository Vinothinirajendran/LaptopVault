const express = require('express');
const router = express.Router();
const Customer = require('../models/Customer');
const Sale = require('../models/Sale');
const { protect } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const { page=1, limit=10, search } = req.query;
    const query = {};
    if (search) query.$text = { $search: search };
    const [customers, total] = await Promise.all([
      Customer.find(query).sort({ totalSpent:-1 }).limit(Number(limit)).skip((Number(page)-1)*Number(limit)),
      Customer.countDocuments(query)
    ]);
    res.json({ customers, pagination: { total, page:Number(page), pages:Math.ceil(total/limit) } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const customer = await Customer.findById(req.params.id);
    if (!customer) return res.status(404).json({ message: 'Not found' });
    const purchases = await Sale.find({ 'customer.ref': req.params.id }).sort({ createdAt:-1 }).limit(20);
    res.json({ customer, purchases });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', protect, async (req, res) => {
  try {
    const customer = await Customer.create({ ...req.body, addedBy: req.user._id });
    res.status(201).json({ customer });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/:id', protect, async (req, res) => {
  try {
    const customer = await Customer.findByIdAndUpdate(req.params.id, req.body, { new:true });
    if (!customer) return res.status(404).json({ message: 'Not found' });
    res.json({ customer });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.delete('/:id', protect, async (req, res) => {
  try {
    await Customer.findByIdAndDelete(req.params.id);
    res.json({ message: 'Deleted' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
