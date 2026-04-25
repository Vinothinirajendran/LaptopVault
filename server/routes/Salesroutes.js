const express = require('express');
const router = express.Router();
const Sale = require('../models/Sale');
const Laptop = require('../models/Laptop');
const Customer = require('../models/Customer');
const Discount = require('../models/Discount');
const Notification = require('../models/Notification');
const { protect } = require('../middleware/auth');

router.get('/', protect, async (req, res) => {
  try {
    const { page=1, limit=10, startDate, endDate, paymentStatus, paymentMethod } = req.query;
    const query = {};
    if (startDate||endDate) { query.createdAt={}; if (startDate) query.createdAt.$gte=new Date(startDate); if (endDate) query.createdAt.$lte=new Date(endDate+'T23:59:59'); }
    if (paymentStatus) query.paymentStatus=paymentStatus;
    if (paymentMethod) query.paymentMethod=paymentMethod;
    const [sales, total] = await Promise.all([
      Sale.find(query).sort({ createdAt:-1 }).limit(Number(limit)).skip((Number(page)-1)*Number(limit)).populate('soldBy','name'),
      Sale.countDocuments(query)
    ]);
    res.json({ sales, pagination: { total, page:Number(page), pages:Math.ceil(total/limit) } });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', protect, async (req, res) => {
  const session = await Sale.startSession();
  session.startTransaction();
  try {
    const { customer, items, paymentMethod, paymentStatus, taxRate=18, notes, couponCode } = req.body;
    let subtotal = 0;
    const processedItems = [];

    for (const item of items) {
      const laptop = await Laptop.findById(item.laptopId).session(session);
      if (!laptop) throw new Error('Laptop not found: ' + item.laptopId);
      if (laptop.inventory.quantity < item.quantity) throw new Error('Insufficient stock for ' + laptop.name + '. Available: ' + laptop.inventory.quantity);
      const unitPrice = laptop.pricing.sellingPrice * (1 - (item.discount||laptop.pricing.discount)/100);
      const total = unitPrice * item.quantity;
      subtotal += total;
      processedItems.push({ laptop: laptop._id, laptopName: laptop.brand+' '+laptop.name, sku: laptop.sku, quantity: item.quantity, unitPrice, discount: item.discount||laptop.pricing.discount, total });
      laptop.inventory.quantity -= item.quantity;
      await laptop.save({ session });
    }

    // Apply coupon
    let couponDiscount = 0;
    if (couponCode) {
      const disc = await Discount.findOne({ code: couponCode.toUpperCase(), isActive: true });
      if (disc && new Date() >= disc.validFrom && new Date() <= disc.validUntil) {
        couponDiscount = disc.type==='percentage' ? Math.min((subtotal*disc.value/100), disc.maxDiscount||Infinity) : disc.value;
        disc.usedCount += 1;
        await disc.save({ session });
      }
    }

    const taxableAmount = subtotal - couponDiscount;
    const taxAmount = (taxableAmount * taxRate) / 100;
    const totalAmount = taxableAmount + taxAmount;

    const [sale] = await Sale.create([{ customer, items: processedItems, subtotal, couponCode, couponDiscount, taxRate, taxAmount, totalAmount, paymentMethod, paymentStatus: paymentStatus||'Paid', notes, soldBy: req.user._id }], { session });

    // Update customer stats if ref provided
    if (customer.ref) {
      await Customer.findByIdAndUpdate(customer.ref, { $inc: { totalPurchases:1, totalSpent:totalAmount, loyaltyPoints: Math.floor(totalAmount/100) } }, { session });
    }

    await Notification.create([{ type:'new_sale', title:'New Sale', message:'Invoice '+sale.invoiceNumber+' — ₹'+Math.round(totalAmount).toLocaleString()+' from '+customer.name, severity:'success', relatedId:sale._id, relatedModel:'Sale' }], { session });

    await session.commitTransaction();
    res.status(201).json({ sale, message: 'Sale recorded' });
  } catch (err) { await session.abortTransaction(); res.status(400).json({ message: err.message }); }
  finally { session.endSession(); }
});

router.get('/:id', protect, async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id).populate('soldBy','name email').populate('items.laptop');
    if (!sale) return res.status(404).json({ message: 'Not found' });
    res.json({ sale });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;

// ─── FEATURE 1: Sales Return / Refund ─────────────────
router.post('/:id/return', protect, async (req, res) => {
  const session = await Sale.startSession();
  session.startTransaction();
  try {
    const sale = await Sale.findById(req.params.id).session(session);
    if (!sale) return res.status(404).json({ message: 'Sale not found' });
    if (sale.paymentStatus === 'Refunded') return res.status(400).json({ message: 'Already refunded' });

    const { reason, returnItems } = req.body;

    // Restore stock for returned items
    for (const ri of returnItems) {
      await Laptop.findByIdAndUpdate(ri.laptopId, { $inc: { 'inventory.quantity': ri.quantity } }, { session });
    }

    const refundAmount = returnItems.reduce((sum, ri) => {
      const saleItem = sale.items.find(i => i.laptop.toString() === ri.laptopId);
      return sum + (saleItem ? (saleItem.unitPrice * ri.quantity) : 0);
    }, 0);

    sale.paymentStatus = 'Refunded';
    sale.returnReason = reason;
    sale.refundAmount = refundAmount;
    sale.returnedAt = new Date();
    await sale.save({ session });

    if (sale.customer?.ref) {
      await Customer.findByIdAndUpdate(sale.customer.ref, { $inc: { totalSpent: -refundAmount, totalPurchases: -1, loyaltyPoints: -Math.floor(refundAmount/100) } }, { session });
    }

    await Notification.create([{ type:'system', title:'Sale Returned', message:'Invoice '+sale.invoiceNumber+' refunded — ₹'+Math.round(refundAmount).toLocaleString(), severity:'warning' }], { session });

    await session.commitTransaction();
    res.json({ message: 'Return processed', refundAmount, sale });
  } catch (err) { await session.abortTransaction(); res.status(400).json({ message: err.message }); }
  finally { session.endSession(); }
});

// ─── FEATURE 2: Get single sale for invoice ────────────
router.get('/:id/invoice', protect, async (req, res) => {
  try {
    const sale = await Sale.findById(req.params.id).populate('soldBy', 'name email').populate('items.laptop', 'name brand specs warranty');
    if (!sale) return res.status(404).json({ message: 'Not found' });
    res.json({ sale });
  } catch (err) { res.status(500).json({ message: err.message }); }
});