const express = require("express");
const router = express.Router();
const Delivery = require("../models/Delivery");
const Order = require("../models/Order");
const User = require("../models/User");
const verifyToken = require("../middleware/auth");

// =======================
// 1. Assign delivery driver to an order
// =======================
router.post("/assign", async (req, res) => {
  try {
    const { orderId, driverId } = req.body;

    if (!orderId || !driverId) {
      return res.status(400).json({ message: "Order ID and Driver ID are required" });
    }

    // Check if order exists
    const order = await Order.findById(orderId);
    if (!order) return res.status(404).json({ message: "Order not found" });

    // Check if driver exists and is a driver
    const driver = await User.findById(driverId);
    if (!driver || !driver.isDriver) {
      return res.status(404).json({ message: "Driver not found or not authorized" });
    }

    const delivery = new Delivery({
      orderId,
      driverId: driver._id,
      driverName: `${driver.firstName} ${driver.lastName}`,
      driverPhone: driver.phone,
      status: "Assigned",
    });

    await delivery.save();
    res.status(201).json(delivery);
  } catch (err) {
    console.error("Assign delivery error:", err.message);
    res.status(500).json({ message: "Server error", error: err.message });
  }
});

// =======================
// 2. Get all deliveries (with customer details)
// =======================
router.get("/", async (req, res) => {
  try {
    const deliveries = await Delivery.find()
      .populate({
        path: "orderId",
        populate: { path: "userId", select: "firstName lastName email" }
      })
      .populate("driverId", "firstName lastName phone");
    res.json(deliveries);
  } catch (err) {
    console.error("Get deliveries error:", err.message);
    res.status(500).json({ message: "Failed to fetch deliveries" });
  }
});

// =======================
// 3. Update delivery status
// =======================
router.patch("/update-status/:id", async (req, res) => {
  try {
    const { status } = req.body;
    const allowedStatuses = ["Assigned", "Pending", "Out for Delivery", "Delivered", "Cancelled"];

    if (!allowedStatuses.includes(status)) {
      return res.status(400).json({ message: "Invalid status value" });
    }

    const delivery = await Delivery.findById(req.params.id);
    if (!delivery) return res.status(404).json({ message: "Delivery not found" });

    delivery.status = status;
    await delivery.save();

    res.json(delivery);
  } catch (err) {
    console.error("Update delivery status error:", err.message);
    res.status(500).json({ message: "Failed to update delivery status" });
  }
});

// =======================
// 4. Get deliveries assigned to logged-in driver
// =======================
router.get("/my-deliveries", verifyToken, async (req, res) => {
  try {
    if (!req.user.isDriver) {
      return res.status(403).json({ message: "Access denied, not a driver" });
    }

    const deliveries = await Delivery.find({ driverId: req.user.id })
      .populate({
        path: "orderId",
        populate: { path: "userId", select: "firstName lastName email" }
      })
      .populate("driverId", "firstName lastName phone");

    res.json(deliveries);
  } catch (err) {
    console.error("Get driver deliveries error:", err.message);
    res.status(500).json({ message: "Failed to fetch deliveries" });
  }
});

module.exports = router;
