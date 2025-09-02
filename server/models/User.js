const mongoose = require("mongoose");

const userSchema = new mongoose.Schema({
  firstName: { type: String, required: true },
  lastName: { type: String, required: true },
  email: { type: String, required: true, unique: true },
  password: { type: String, required: true },
  phone: { type: String, required: false },  // ✅ Added phone number field
  isAdmin: { type: Boolean, default: false },
  isDriver: { type: Boolean, default: false }, // ✅ New role for drivers
  favorites: [{ type: mongoose.Schema.Types.ObjectId, ref: "FoodItem" }],
});

module.exports = mongoose.model("User", userSchema);
