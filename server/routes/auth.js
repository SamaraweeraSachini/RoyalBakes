const express = require('express');
const router = express.Router(); // ✅ Router setup
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sendMail = require('../utils/mailer');
const verifyToken = require('../middleware/auth'); // ✅ Token verification middleware

// ✅ Register Route
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  try {
    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json("User already exists");

    // Hash the password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Save the new user
    const newUser = new User({ name, email, password: hashedPassword });
    await newUser.save();

    // ✅ Send welcome email
    await sendMail({
      to: newUser.email,
      subject: 'Welcome to Fazee Eats!',
      text: `Hi ${newUser.name || 'there'}, welcome to Fazee Eats! 🎉`,
      html: `<h2>Hi ${newUser.name || 'there'},</h2><p>Welcome to <b>Fazee Eats</b>! 🎉<br/>We’re thrilled to have you.</p>`
    });

    // ✅ Generate JWT token including isAdmin
    const token = jwt.sign(
      {
        id: newUser._id,
        isAdmin: newUser.isAdmin  // ✅ included
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        isAdmin: newUser.isAdmin
      }
    });
  } catch (err) {
    res.status(500).json({ message: "Registration failed", error: err.message });
  }
});

// ✅ Login Route
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    // Find the user
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json("Invalid credentials");

    // Check password
    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(401).json("Invalid credentials");

    // ✅ Generate JWT token including isAdmin
    const token = jwt.sign(
      {
        id: user._id,
        isAdmin: user.isAdmin  // ✅ included
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        isAdmin: user.isAdmin
      }
    });
  } catch (err) {
    res.status(500).json({ message: "Login failed", error: err.message });
  }
});

// ✅ Example protected route (optional/test)
router.get('/me', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    res.status(500).json({ message: "Failed to fetch user", error: err.message });
  }
});

module.exports = router;
