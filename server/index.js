const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
require('dotenv').config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Connect to MongoDB
mongoose.connect(process.env.MONGO_URL)
  .then(() => console.log('MongoDB Connected'))
  .catch(err => console.log(err));

// Default route
app.get('/', (req, res) => {
  res.send('Welcome to Faze Eats API');
});

// Routes
app.use("/api/users", require("./routes/user"));
app.use("/api/foods", require("./routes/food"));
app.use("/api/orders", require("./routes/order"));
app.use("/api/payments", require("./routes/payment"));


// Start server
const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
