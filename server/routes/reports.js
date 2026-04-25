const express = require('express');
const router = express.Router();
const Sale = require('../models/Sale');
const Laptop = require('../models/Laptop');
const Customer = require('../models/Customer');
const { protect } = require('../middleware/auth');

router.get('/sales', protect, async (req, res) => {
  try {
    const { startDate, endDate, format='json' } = req.query;
    const query = {};
    if (startDate||endDate) { query.createdAt={}; if (startDate) query.createdAt.$gte=new Date(startDate); if (endDate) query.createdAt.$lte=new Date(endDate+'T23:59:59'); }
    const sales = await Sale.find(query).sort({ createdAt:-1 }).populate('soldBy','name');
    const summary = {
      totalSales: sales.length,
      totalRevenue: sales.reduce((s,x)=>s+x.totalAmount,0),
      totalUnits: sales.reduce((s,x)=>s+x.items.reduce((a,i)=>a+i.quantity,0),0),
      avgOrderValue: sales.length ? sales.reduce((s,x)=>s+x.totalAmount,0)/sales.length : 0,
      byPaymentMethod: {}, byStatus: {}
    };
    sales.forEach(s => { summary.byPaymentMethod[s.paymentMethod]=(summary.byPaymentMethod[s.paymentMethod]||0)+1; summary.byStatus[s.paymentStatus]=(summary.byStatus[s.paymentStatus]||0)+1; });
    if (format==='csv') {
      const rows = [['Invoice','Date','Customer','Phone','Items','Subtotal','Coupon Disc','Tax','Total','Payment','Status'],
        ...sales.map(s=>[s.invoiceNumber, new Date(s.createdAt).toLocaleDateString('en-IN'), s.customer?.name, s.customer?.phone, s.items.length, Math.round(s.subtotal), Math.round(s.couponDiscount||0), Math.round(s.taxAmount), Math.round(s.totalAmount), s.paymentMethod, s.paymentStatus])];
      res.setHeader('Content-Type','text/csv'); res.setHeader('Content-Disposition','attachment; filename=sales-report.csv');
      return res.send(rows.map(r=>r.join(',')).join('\n'));
    }
    res.json({ sales, summary });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/inventory', protect, async (req, res) => {
  try {
    const { format='json' } = req.query;
    const laptops = await Laptop.find({ status:'Active' }).sort({ brand:1, name:1 });
    const summary = { totalProducts:laptops.length, totalUnits:laptops.reduce((s,l)=>s+l.inventory.quantity,0), totalValue:laptops.reduce((s,l)=>s+(l.pricing.costPrice*l.inventory.quantity),0), outOfStock:laptops.filter(l=>l.inventory.quantity===0).length, lowStock:laptops.filter(l=>l.inventory.quantity>0&&l.inventory.quantity<=l.inventory.minStockLevel).length };
    if (format==='csv') {
      const rows = [['Brand','Name','Model','SKU','Category','Cost','Selling','Disc%','Stock','MinStock','StockStatus','Location','Warranty'],
        ...laptops.map(l=>[l.brand,l.name,l.model,l.sku,l.category,l.pricing.costPrice,l.pricing.sellingPrice,l.pricing.discount,l.inventory.quantity,l.inventory.minStockLevel,l.stockStatus,l.inventory.location,l.warranty])];
      res.setHeader('Content-Type','text/csv'); res.setHeader('Content-Disposition','attachment; filename=inventory-report.csv');
      return res.send(rows.map(r=>r.join(',')).join('\n'));
    }
    res.json({ laptops, summary });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.get('/customers', protect, async (req, res) => {
  try {
    const { format='json' } = req.query;
    const customers = await Customer.find().sort({ totalSpent:-1 });
    if (format==='csv') {
      const rows = [['Name','Email','Phone','City','GSTIN','Total Purchases','Total Spent','Loyalty Points'],
        ...customers.map(c=>[c.name,c.email||'',c.phone||'',c.city||'',c.gstin||'',c.totalPurchases,Math.round(c.totalSpent),c.loyaltyPoints])];
      res.setHeader('Content-Type','text/csv'); res.setHeader('Content-Disposition','attachment; filename=customers-report.csv');
      return res.send(rows.map(r=>r.join(',')).join('\n'));
    }
    res.json({ customers });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;
