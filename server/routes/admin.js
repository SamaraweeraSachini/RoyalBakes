const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const verifyToken = require("../middleware/auth");

// Middleware to check admin
const checkAdmin = (req, res, next) => {
  if (!req.user || !req.user.isAdmin) {
    return res.status(403).json({ message: "Access denied: Admins only" });
  }
  next();
};

// 📊 Admin Dashboard Metrics
router.get("/dashboard", verifyToken, checkAdmin, async (req, res) => {
  try {
    const deliveredOrders = await Order.find({ status: "Delivered" });

    // Total revenue
    const totalRevenue = deliveredOrders.reduce((sum, order) => sum + order.total, 0);

    // Total delivered orders
    const totalDeliveredOrders = deliveredOrders.length;

    // Top selling items
    const itemCountMap = {};
    deliveredOrders.forEach(order => {
      order.items.forEach(item => {
        if (itemCountMap[item.name]) {
          itemCountMap[item.name] += item.quantity;
        } else {
          itemCountMap[item.name] = item.quantity;
        }
      });
    });

    const topItems = Object.entries(itemCountMap)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 5)
      .map(([name, quantity]) => ({ name, quantity }));

    // Revenue per day (last 7 days)
    const today = new Date();
    const pastWeek = Array.from({ length: 7 }).map((_, i) => {
      const day = new Date(today);
      day.setDate(day.getDate() - i);
      return day.toISOString().split("T")[0]; // format: yyyy-mm-dd
    });

    const salesByDate = {};
    pastWeek.forEach(date => (salesByDate[date] = 0));

    deliveredOrders.forEach(order => {
      const date = new Date(order.createdAt).toISOString().split("T")[0];
      if (salesByDate[date] !== undefined) {
        salesByDate[date] += order.total;
      }
    });

    const salesLast7Days = pastWeek.reverse().map(date => ({
      date,
      revenue: salesByDate[date],
    }));

    // Recent orders
    const recentOrders = deliveredOrders
      .sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt))
      .slice(0, 5);

    res.json({
      totalRevenue,
      totalDeliveredOrders,
      topItems,
      salesLast7Days,
      recentOrders,
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: "Failed to fetch dashboard data" });
  }
});

module.exports = router;