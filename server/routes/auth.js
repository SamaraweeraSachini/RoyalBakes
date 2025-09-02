const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sendMail = require('../utils/mailer');
const verifyToken = require('../middleware/auth');

// =============================
// REGISTER USER
// =============================
router.post('/register', async (req, res) => {
  const { firstName, lastName, email, password, phone, isDriver } = req.body;

  try {
    // Validate required fields
    if (!firstName || !lastName || !email || !password) {
      return res.status(400).json({ message: "First name, last name, email and password are required" });
    }

    // Check if user already exists
    const existingUser = await User.findOne({ email });
    if (existingUser) return res.status(400).json({ message: "User already exists" });

    // Hash password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(password, salt);

    // Create new user
    const newUser = new User({
      firstName,
      lastName,
      email,
      phone: phone || "",
      isDriver: isDriver || false,
      password: hashedPassword
    });

    await newUser.save();

    // Send Welcome Email (optional)
    await sendMail({
      to: newUser.email,
      subject: 'Welcome to Fazee Eats!',
      text: `Hi ${newUser.firstName}, welcome to Fazee Eats! 🎉`,
      html: `<h2>Hi ${newUser.firstName},</h2>
             <p>Welcome to <b>Fazee Eats</b>! 🎉<br/>We’re thrilled to have you.</p>`
    });

    // Generate JWT
    const token = jwt.sign(
      {
        id: newUser._id,
        isAdmin: newUser.isAdmin || false,
        isDriver: newUser.isDriver || false,
        phone: newUser.phone || ""
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.status(201).json({
      token,
      user: {
        id: newUser._id,
        firstName: newUser.firstName,
        lastName: newUser.lastName,
        email: newUser.email,
        phone: newUser.phone,
        isAdmin: newUser.isAdmin,
        isDriver: newUser.isDriver
      }
    });
  } catch (err) {
    console.error("Register error:", err.message);
    res.status(500).json({ message: "Registration failed", error: err.message });
  }
});

// =============================
// LOGIN USER
// =============================
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const user = await User.findOne({ email });
    if (!user) return res.status(401).json({ message: "Invalid credentials" });

    const validPassword = await bcrypt.compare(password, user.password);
    if (!validPassword) return res.status(401).json({ message: "Invalid credentials" });

    const token = jwt.sign(
      {
        id: user._id,
        isAdmin: user.isAdmin || false,
        isDriver: user.isDriver || false,
        phone: user.phone || ""
      },
      process.env.JWT_SECRET,
      { expiresIn: '1d' }
    );

    res.json({
      token,
      user: {
        id: user._id,
        firstName: user.firstName,
        lastName: user.lastName,
        email: user.email,
        phone: user.phone,
        isAdmin: user.isAdmin,
        isDriver: user.isDriver
      }
    });
  } catch (err) {
    console.error("Login error:", err.message);
    res.status(500).json({ message: "Login failed", error: err.message });
  }
});

// =============================
// GET CURRENT USER
// =============================
router.get('/me', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).select('-password');
    if (!user) return res.status(404).json({ message: "User not found" });
    res.json(user);
  } catch (err) {
    console.error("Get current user error:", err.message);
    res.status(500).json({ message: "Failed to fetch user", error: err.message });
  }
});

module.exports = router;
