const express = require('express');
const router = express.Router();
const Notification = require('../models/Notification');
const Laptop = require('../models/Laptop');
const { protect } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const notifications = await Notification.find({ readBy:{ $ne: req.user._id } }).sort({ createdAt:-1 }).limit(50);
    const unreadCount = await Notification.countDocuments({ readBy:{ $ne: req.user._id } });
    res.json({ notifications, unreadCount });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/read-all', protect, async (req, res) => {
  try {
    await Notification.updateMany({ readBy:{ $ne: req.user._id } }, { $addToSet:{ readBy: req.user._id } });
    res.json({ message: 'All read' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/:id/read', protect, async (req, res) => {
  try {
    await Notification.findByIdAndUpdate(req.params.id, { $addToSet:{ readBy: req.user._id } });
    res.json({ message: 'Read' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/check-stock', protect, async (req, res) => {
  try {
    const outOfStock = await Laptop.find({ status:'Active', 'inventory.quantity':0 });
    const lowStock = await Laptop.find({ status:'Active', $expr:{ $and:[{ $gt:['$inventory.quantity',0] },{ $lte:['$inventory.quantity','$inventory.minStockLevel'] }] } });
    const cutoff = new Date(Date.now() - 24*60*60*1000);
    for (const l of outOfStock) {
      const exists = await Notification.findOne({ type:'out_of_stock', relatedId:l._id, createdAt:{ $gte:cutoff } });
      if (!exists) await Notification.create({ type:'out_of_stock', title:'Out of Stock', message:l.brand+' '+l.name+' ('+l.sku+') is out of stock', severity:'error', relatedId:l._id, relatedModel:'Laptop' });
    }
    for (const l of lowStock) {
      const exists = await Notification.findOne({ type:'low_stock', relatedId:l._id, createdAt:{ $gte:cutoff } });
      if (!exists) await Notification.create({ type:'low_stock', title:'Low Stock Alert', message:l.brand+' '+l.name+' has only '+l.inventory.quantity+' units left', severity:'warning', relatedId:l._id, relatedModel:'Laptop' });
    }
    res.json({ checked:true, outOfStock:outOfStock.length, lowStock:lowStock.length });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
