const express = require("express");
const router = express.Router();
const Order = require("../models/Order");
const User = require("../models/User");
const sendMail = require("../utils/mailer");
const verifyToken = require("../middleware/auth");

// Create new order
router.post("/", verifyToken, async (req, res) => {
  try {
    const { items, total, paymentMethod, customerEmail, address } = req.body;

    const order = new Order({
      userId: req.userId,
      orderId: `FAZE${Date.now()}`,
      items,
      total,
      paymentMethod,
      customerEmail,
      address,  // <---- added address support here
      status: "Pending",
      paymentStatus: "Pending",
    });

    const savedOrder = await order.save();
    res.status(201).json(savedOrder);
  } catch (error) {
    console.error("Order creation error:", error);
    res.status(500).json({ message: "Server error", error: error.message });
  }
});

// Fetch user orders
router.get("/my", verifyToken, async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.userId }).sort({ createdAt: -1 });
    res.json(orders);
  } catch (error) {
    console.error("Fetch user orders error:", error);
    res.status(500).json({ message: "Failed to fetch user orders" });
  }
});

// Fetch all orders (Admin)
router.get("/", async (req, res) => {
  try {
    const orders = await Order.find()
      .sort({ createdAt: -1 })
      .populate("userId", "firstName lastName email"); // <--- populate user info for Admin
    res.json(orders);
  } catch (error) {
    console.error("Fetch all orders error:", error);
    res.status(500).json({ message: "Failed to fetch orders" });
  }
});

// Update order status and send email if status = "Shipped"
router.patch("/update-status/:orderId", async (req, res) => {
  try {
    const { status } = req.body;

    const order = await Order.findOne({ orderId: req.params.orderId });

    if (!order) return res.status(404).json({ message: "Order not found" });

    order.status = status;
    const updatedOrder = await order.save();

    if (status === "Shipped") {
      const user = await User.findById(order.userId);
      if (user && user.email) {
        await sendMail({
          to: user.email,
          subject: `Your Order ${order.orderId} has been Shipped`,
          text: `Hi ${user.firstName || "Customer"},\n\nYour order has been shipped and will arrive soon.\n\nThanks for shopping with us!\n\n- FAZE Store`,
        });
      }
    }

    res.json(updatedOrder);
  } catch (error) {
    console.error("Status update error:", error);
    res.status(500).json({ message: "Failed to update order status", error: error.message });
  }
});

module.exports = router;
