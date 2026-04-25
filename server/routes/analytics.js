const express = require('express');
const router = express.Router();
const Sale = require('../models/Sale');
const Laptop = require('../models/Laptop');
const { protect } = require('../middleware/auth');

router.get('/dashboard', protect, async (req, res) => {
  try {
    const now = new Date();
    const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
    const startOfLastMonth = new Date(now.getFullYear(), now.getMonth()-1, 1);
    const endOfLastMonth = new Date(now.getFullYear(), now.getMonth(), 0);

    const [monthSales, lastMonthSales, topSelling, recentSales, brandDist, categoryDist, monthlyTrend] = await Promise.all([
      Sale.aggregate([{ $match:{ createdAt:{$gte:startOfMonth}, paymentStatus:{$ne:'Refunded'} } }, { $group:{ _id:null, revenue:{$sum:'$totalAmount'}, count:{$sum:1}, units:{$sum:{$sum:'$items.quantity'}} } }]),
      Sale.aggregate([{ $match:{ createdAt:{$gte:startOfLastMonth,$lte:endOfLastMonth}, paymentStatus:{$ne:'Refunded'} } }, { $group:{ _id:null, revenue:{$sum:'$totalAmount'}, count:{$sum:1} } }]),
      Sale.aggregate([{ $unwind:'$items' }, { $group:{ _id:'$items.laptop', name:{$first:'$items.laptopName'}, unitsSold:{$sum:'$items.quantity'}, revenue:{$sum:'$items.total'} } }, { $sort:{unitsSold:-1} }, { $limit:5 }]),
      Sale.find().sort({ createdAt:-1 }).limit(5).populate('soldBy','name'),
      Laptop.aggregate([{ $group:{ _id:'$brand', count:{$sum:1}, totalStock:{$sum:'$inventory.quantity'} } }]),
      Laptop.aggregate([{ $group:{ _id:'$category', count:{$sum:1} } }]),
      Sale.aggregate([
        { $match:{ createdAt:{$gte:new Date(now.getFullYear(),now.getMonth()-5,1)}, paymentStatus:{$ne:'Refunded'} } },
        { $group:{ _id:{ year:{$year:'$createdAt'}, month:{$month:'$createdAt'} }, revenue:{$sum:'$totalAmount'}, count:{$sum:1} } },
        { $sort:{ '_id.year':1, '_id.month':1 } }
      ])
    ]);

    const currentRevenue = monthSales[0]?.revenue||0;
    const lastRevenue = lastMonthSales[0]?.revenue||0;
    const revenueGrowth = lastRevenue ? (((currentRevenue-lastRevenue)/lastRevenue)*100).toFixed(1) : 0;

    res.json({ thisMonth: { revenue:currentRevenue, salesCount:monthSales[0]?.count||0, unitsSold:monthSales[0]?.units||0, revenueGrowth }, topSelling, recentSales, monthlyTrend, brandDistribution:brandDist, categoryDistribution:categoryDist });
  } catch (err) { res.status(500).json({ message: err.message }); }
});

module.exports = router;

// ─── STOCK DEMAND FORECASTING ──────────────────────────
// Uses last 3 months average sales to predict next 3 months demand
router.get('/forecast', protect, async (req, res) => {
  try {
    const now = new Date();

    // Get last 6 months of sales per laptop
    const sixMonthsAgo = new Date(now.getFullYear(), now.getMonth() - 5, 1);

    const salesHistory = await Sale.aggregate([
      { $match: { createdAt: { $gte: sixMonthsAgo }, paymentStatus: { $ne: 'Refunded' } } },
      { $unwind: '$items' },
      {
        $group: {
          _id: {
            laptop: '$items.laptop',
            name: '$items.laptopName',
            year: { $year: '$createdAt' },
            month: { $month: '$createdAt' }
          },
          unitsSold: { $sum: '$items.quantity' },
          revenue: { $sum: '$items.total' }
        }
      },
      { $sort: { '_id.year': 1, '_id.month': 1 } }
    ]);

    // Get all laptops with current stock
    const laptops = await Laptop.find({ status: 'Active' })
      .select('name brand sku inventory pricing category');

    // Group sales by laptop
    const salesByLaptop = {};
    salesHistory.forEach(s => {
      const id = s._id.laptop?.toString();
      if (!id) return;
      if (!salesByLaptop[id]) salesByLaptop[id] = { name: s._id.name, months: {} };
      salesByLaptop[id].months[`${s._id.year}-${s._id.month}`] = s.unitsSold;
    });

    // Generate forecasts for each laptop
    const forecasts = laptops.map(laptop => {
      const id = laptop._id.toString();
      const history = salesByLaptop[id] || { months: {} };

      // Build last 6 months array
      const monthlySales = [];
      for (let i = 5; i >= 0; i--) {
        const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
        const key = `${d.getFullYear()}-${d.getMonth() + 1}`;
        monthlySales.push(history.months[key] || 0);
      }

      // Simple moving average: use last 3 months to predict next 3
      const last3 = monthlySales.slice(-3);
      const avg = last3.reduce((a, b) => a + b, 0) / 3;

      // Trend factor: compare last 3 vs previous 3
      const prev3 = monthlySales.slice(0, 3);
      const prevAvg = prev3.reduce((a, b) => a + b, 0) / 3;
      const trendFactor = prevAvg > 0 ? (avg / prevAvg) : 1;

      // Predict next 3 months with trend
      const predictions = [1, 2, 3].map(i => {
        const predicted = Math.round(avg * Math.pow(trendFactor, i * 0.3));
        return Math.max(0, predicted);
      });

      const totalPredicted = predictions.reduce((a, b) => a + b, 0);
      const currentStock = laptop.inventory.quantity;
      const stockNeeded = Math.max(0, totalPredicted - currentStock);
      const daysOfStock = avg > 0 ? Math.round((currentStock / avg) * 30) : 999;

      // Risk level
      let risk = 'Low';
      if (daysOfStock < 15) risk = 'Critical';
      else if (daysOfStock < 30) risk = 'High';
      else if (daysOfStock < 60) risk = 'Medium';

      return {
        laptop: { _id: id, name: `${laptop.brand} ${laptop.name}`, brand: laptop.brand, sku: laptop.sku, category: laptop.category },
        currentStock,
        minStockLevel: laptop.inventory.minStockLevel,
        monthlySales,
        avgMonthlySales: parseFloat(avg.toFixed(1)),
        predictions,
        totalPredicted,
        stockNeeded,
        daysOfStock: Math.min(daysOfStock, 999),
        risk,
        trendDirection: trendFactor > 1.1 ? 'rising' : trendFactor < 0.9 ? 'falling' : 'stable',
        reorderRecommended: stockNeeded > 0 || currentStock <= laptop.inventory.minStockLevel
      };
    });

    // Sort by risk level
    const riskOrder = { Critical: 0, High: 1, Medium: 2, Low: 3 };
    forecasts.sort((a, b) => riskOrder[a.risk] - riskOrder[b.risk]);

    // Summary stats
    const summary = {
      critical: forecasts.filter(f => f.risk === 'Critical').length,
      high: forecasts.filter(f => f.risk === 'High').length,
      medium: forecasts.filter(f => f.risk === 'Medium').length,
      low: forecasts.filter(f => f.risk === 'Low').length,
      reorderNeeded: forecasts.filter(f => f.reorderRecommended).length,
    };

    // Next 3 month labels
    const monthNames = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
    const nextMonths = [1, 2, 3].map(i => {
      const d = new Date(now.getFullYear(), now.getMonth() + i, 1);
      return monthNames[d.getMonth()];
    });

    res.json({ forecasts, summary, nextMonths });
  } catch (err) { res.status(500).json({ message: err.message }); }
});