const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const User = require("../models/User");
const sendMail = require("../utils/mailer");
const verifyToken = require("../middleware/auth");

// Create new order
router.post("/", verifyToken, async (req, res) => {
  try {
    const { items, total, paymentMethod } = req.body;

    const order = new Order({
      userId: req.user.id,
      orderId: `FAZE${Date.now()}`,
      items,
      total,
      paymentMethod,
      status: "Pending",
      paymentStatus: "Pending",
    });

    const savedOrder = await order.save();
    res.status(201).json(savedOrder);
  } catch (error) {
    console.error("Order creation error:", error);
    res.status(500).json({ message: "Server error" });
  }
});

// Fetch user orders
router.get("/my", verifyToken, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.id }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error("Fetch user orders error:", error);
    res.status(500).json({ message: "Failed to fetch user orders" });
  }
});

// Fetch all orders (Admin)
router.get("/", async (req, res) => {
  try {
    const orders = await Order.find().sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error("Fetch all orders error:", error);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

// Update order status and send email if status = "Shipped"
router.put("/status/:orderId", async (req, res) => {
  try {
    const { status } = req.body;

    const order = await Order.findOne({ orderId: req.params.orderId });

    if (!order) return res.status(404).json({ message: "Order not found" });

    order.status = status;
    const updatedOrder = await order.save();

    // Send email only if status changed to "Shipped"
    if (status === "Shipped") {
      const user = await User.findById(order.userId);
      if (user && user.email) {
        await sendMail({
          to: user.email,
          subject: `Your Order ${order.orderId} has been Shipped`,
          text: `Hi ${user.name || "Customer"},\n\nYour order has been shipped and will arrive soon.\n\nThanks for shopping with us!\n\n- FAZE Store`,
        });
      }
    }

    res.json(updatedOrder);
  } catch (error) {
    console.error("Update status error:", error);
    res.status(500).json({ message: "Failed to update order status" });
  }
});

// Alias for old PATCH route (fallback for older frontend)
router.patch("/update-status/:orderId", async (req, res) => {
  req.params.orderId && (req.url = `/status/${req.params.orderId}`);
  return router.handle(req, res); // reuse PUT logic
});

module.exports = router;
