const express = require('express');
const router = express.Router();
const PurchaseOrder = require('../models/PurchaseOrder');
const Laptop = require('../models/Laptop');
const Notification = require('../models/Notification');
const { protect, authorize } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const { page=1, limit=10, status } = req.query;
    const query = status ? { status } : {};
    const [orders, total] = await Promise.all([
      PurchaseOrder.find(query).sort({ createdAt:-1 }).limit(Number(limit)).skip((Number(page)-1)*Number(limit)).populate('supplier','name').populate('createdBy','name'),
      PurchaseOrder.countDocuments(query)
    ]);
    res.json({ orders, pagination: { total, page:Number(page), pages:Math.ceil(total/limit) } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', protect, authorize('admin','manager'), async (req, res) => {
  try {
    const Supplier = require('../models/Supplier');
    const supplier = await Supplier.findById(req.body.supplier);
    const po = await PurchaseOrder.create({ ...req.body, supplierName: supplier?.name, createdBy: req.user._id });
    res.status(201).json({ order: po });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.put('/:id', protect, authorize('admin','manager'), async (req, res) => {
  try {
    const po = await PurchaseOrder.findByIdAndUpdate(req.params.id, req.body, { new:true });
    if (!po) return res.status(404).json({ message: 'Not found' });
    res.json({ order: po });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/:id/receive', protect, authorize('admin','manager'), async (req, res) => {
  try {
    const po = await PurchaseOrder.findById(req.params.id);
    if (!po) return res.status(404).json({ message: 'PO not found' });
    if (po.status === 'Received') return res.status(400).json({ message: 'Already received' });
    for (const item of po.items) {
      if (item.laptop) {
        await Laptop.findByIdAndUpdate(item.laptop, { $inc: { 'inventory.quantity': item.quantity } });
      }
    }
    po.status = 'Received';
    po.receivedDate = new Date();
    await po.save();
    await Notification.create({ type:'po_received', title:'Purchase Order Received', message: po.poNumber+' from '+po.supplierName+' received. Stock updated.', severity:'success', relatedId:po._id, relatedModel:'PurchaseOrder' });
    res.json({ order: po, message: 'Stock updated successfully' });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.patch('/:id/cancel', protect, authorize('admin','manager'), async (req, res) => {
  try {
    const po = await PurchaseOrder.findByIdAndUpdate(req.params.id, { status:'Cancelled' }, { new:true });
    res.json({ order: po });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
