const express = require("express");
const router = express.Router();
const FoodItem = require("../models/FoodItem");

// Get all food items
router.get("/", async (req, res) => {
  try {
    const food = await FoodItem.find();
    res.json(food);
  } catch (err) {
    res.status(500).json("Error fetching food items");
  }
});

// Add new food item (ADMIN)
router.post("/add", async (req, res) => {
  try {
    const { name, description, price, image, category } = req.body;
    const item = new FoodItem({ name, description, price, image, category });
    await item.save();
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json("Error adding food item");
  }
});

// Delete food item (ADMIN)
router.delete("/:id", async (req, res) => {
  try {
    await FoodItem.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json("Error deleting item");
  }
});

// Add a review to a food item
router.post("/review/:id", async (req, res) => {
  try {
    const { user, rating, comment } = req.body;
    const food = await FoodItem.findById(req.params.id);
    food.reviews.push({ user, rating, comment });
    await food.save();
    res.json(food);
  } catch (err) {
    res.status(500).json("Error adding review");
  }
});

module.exports = router;
