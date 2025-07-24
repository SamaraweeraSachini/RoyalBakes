const express = require("express");
const router = express.Router();
const FoodItem = require("../models/FoodItem");

// ✅ Get all food items
router.get("/", async (req, res) => {
  try {
    const food = await FoodItem.find();
    res.json(food);
  } catch (err) {
    res.status(500).json("Error fetching food items");
  }
});

// ✅ Add new food item (ADMIN)
router.post("/add", async (req, res) => {
  try {
    const { name, description, price, image, category, available } = req.body;
    const item = new FoodItem({ name, description, price, image, category, available });
    await item.save();
    res.status(201).json(item);
  } catch (err) {
    res.status(500).json("Error adding food item");
  }
});

// ✅ Update a food item
router.put("/:id", async (req, res) => {
  try {
    const updated = await FoodItem.findByIdAndUpdate(req.params.id, req.body, { new: true });
    res.json(updated);
  } catch (err) {
    res.status(500).json("Error updating food item");
  }
});

// ✅ Delete food item (ADMIN)
router.delete("/:id", async (req, res) => {
  try {
    await FoodItem.findByIdAndDelete(req.params.id);
    res.json({ message: "Deleted" });
  } catch (err) {
    res.status(500).json("Error deleting item");
  }
});

// ✅ Add a review to a food item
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

// ✅ Get all unique food categories
router.get("/categories", async (req, res) => {
  try {
    const categories = await FoodItem.distinct("category");
    res.json(categories);
  } catch (err) {
    res.status(500).json("Error fetching categories");
  }
});


module.exports = router;
