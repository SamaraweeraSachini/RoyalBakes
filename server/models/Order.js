const mongoose = require("mongoose");

const orderSchema = new mongoose.Schema(
  {
    userId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },
    items: [
      {
        productId: { type: mongoose.Schema.Types.ObjectId, ref: "Product" },
        name: String,
        quantity: Number,
        price: Number,
      },
    ],
    total: { type: Number, required: true },
    status: { type: String, default: "Pending" },
    paymentStatus: { type: String, default: "Pending" },
    paymentMethod: { type: String, default: "cash" },
    orderId: { type: String },
    customerEmail: { type: String },
    address: { type: String },  // You can keep or remove this field
  },
  { timestamps: true }
);

module.exports = mongoose.model("Order", orderSchema);
