const mongoose = require("mongoose");
const FoodItem = require("./models/FoodItem");

mongoose.connect("mongodb://127.0.0.1:27017/fazeeats");

const items = [
  {
    name: "Burger",
    description: "Cheesy beef burger",
    price: 650,
    image: "https://i.imgur.com/burger.jpg",
    category: "Main"
  },
  {
    name: "Fried Rice",
    description: "Chicken fried rice",
    price: 750,
    image: "https://i.imgur.com/friedrice.jpg",
    category: "Main"
  },
  {
    name: "Chocolate Shake",
    description: "Chilled shake with cream",
    price: 400,
    image: "https://i.imgur.com/shake.jpg",
    category: "Drink"
  }
];

async function seedDB() {
  await FoodItem.deleteMany({});
  await FoodItem.insertMany(items);
  console.log("Database Seeded");
  mongoose.disconnect();
}
seedDB();
