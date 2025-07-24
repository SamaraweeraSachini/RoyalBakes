const express = require('express');
const router = express.Router();
const crypto = require('crypto');
const md5 = require('crypto-js/md5');
const Order = require('../models/Order');
const verifyToken = require('../middleware/auth');

const MERCHANT_ID = process.env.PAYHERE_MERCHANT_ID;
const MERCHANT_SECRET = process.env.PAYHERE_MERCHANT_SECRET;

// 🚀 Initiate Payment
router.post('/initiate', verifyToken, async (req, res) => {
  const { orderId, amount, currency = 'LKR', customer, items } = req.body;
  const formattedAmount = parseFloat(amount).toFixed(2);

  try {
    // ✅ Generate hash as per PayHere standard
    const rawSecret = md5(MERCHANT_SECRET).toString().toUpperCase();
    const rawHash = MERCHANT_ID + orderId + formattedAmount + currency + rawSecret;
    const hash = crypto.createHash('md5').update(rawHash).digest('hex').toUpperCase();

    // ✅ Save order in DB (only if not already)
    let order = await Order.findOne({ orderId });
    if (!order) {
      order = await Order.create({
        orderId,
        items,
        total: formattedAmount,
        paymentMethod: 'Card',
        paymentStatus: 'Pending',
        customerEmail: customer.email,
        userId: req.user?.id || 'guest',
        status: 'Pending',
      });
    }

    res.json({
      merchant_id: MERCHANT_ID,
      order_id: orderId,
      amount: formattedAmount,
      currency,
      hash
    });

  } catch (err) {
    console.error("❌ Payment initiation error:", err.message);
    res.status(500).json({ error: "Failed to initiate payment" });
  }
});

// ✅ Handle notification from PayHere
router.post('/notify', async (req, res) => {
  const { order_id, status_code, payment_id } = req.body;

  try {
    const order = await Order.findOne({ orderId: order_id });
    if (!order) return res.status(404).send('Order not found');

    if (status_code == '2') {
      order.paymentStatus = 'Paid';
      order.status = 'Paid';
      order.paymentId = payment_id;
      await order.save();
    }

    res.sendStatus(200);
  } catch (err) {
    console.error('❌ Notify error:', err.message);
    res.sendStatus(500);
  }
});

module.exports = router;
