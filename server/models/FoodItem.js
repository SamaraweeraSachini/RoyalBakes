const mongoose = require("mongoose");

const foodItemSchema = new mongoose.Schema({
  name: String,
  description: String,
  price: Number,
  image: String,
  category: String,
  available: { type: Boolean, default: true }, // ✅ Added availability
  reviews: [
    {
      user: String,
      rating: Number,
      comment: String,
      date: { type: Date, default: Date.now }
    }
  ]
});

module.exports = mongoose.model("FoodItem", foodItemSchema);
