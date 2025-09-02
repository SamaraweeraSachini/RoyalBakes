// server/index.js
const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const http = require('http');
const { Server } = require('socket.io');
require('dotenv').config();
const userRoutes = require("./routes/user");

const app = express();

// ✅ Middleware
app.use(cors());
app.use(express.json());

// ✅ Connect to MongoDB
mongoose
  .connect(process.env.MONGO_URL)
  .then(() => console.log('MongoDB Connected'))
  .catch((err) => console.log(err));

// ✅ Default route
app.get('/', (req, res) => {
  res.send('Welcome to Faze Eats API');
});

// ✅ Route handlers
app.use("/api/users", require("./routes/user"));
app.use("/api/foods", require("./routes/food"));
app.use("/api/orders", require("./routes/order"));
app.use("/api/payments", require("./routes/payment"));
app.use("/api/auth", require("./routes/auth"));   // ➕ Auth route
app.use("/api/admin", require("./routes/admin"));
app.use("/api/deliveries", require("./routes/delivery"));
app.use("/api/users", userRoutes);
app.use('/api/reservation', require('./routes/reservation'));

// ✅ Create HTTP server for Socket.IO
const server = http.createServer(app);

// ✅ Initialize Socket.IO with CORS support
const io = new Server(server, {
  cors: {
    origin: [
      'http://localhost:3000',
      'http://localhost:3001',
      'http://localhost:3004',
      'http://localhost:3007',
    ],
    methods: ['GET', 'POST', 'PATCH'],
    credentials: true,
  },
});

// ✅ Socket.IO event handlers
io.on('connection', (socket) => {
  console.log('Client connected:', socket.id);

  // Future real-time events (like order updates)
  socket.on('order-status-updated', (data) => {
    io.emit('order-status-updated', data); // Broadcast to all clients
  });

  socket.on('disconnect', () => {
    console.log('Client disconnected:', socket.id);
  });
});

// ✅ Share io instance globally via Express
app.set('io', io);

// ✅ Start the server
const PORT = process.env.PORT || 5000;
server.listen(PORT, () => console.log(`Running on port ${PORT}`));
