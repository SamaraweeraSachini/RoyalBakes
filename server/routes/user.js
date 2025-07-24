const express = require('express');
const router = express.Router();
const User = require('../models/User');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const sendMail = require('../utils/mailer');
const verifyToken = require('../middleware/auth');

// ✅ Register route
router.post('/register', async (req, res) => {
  const { name, email, password } = req.body;

  const existingUser = await User.findOne({ email });
  if (existingUser) return res.status(400).json("User already exists");

  const salt = await bcrypt.genSalt(10);
  const hashedPassword = await bcrypt.hash(password, salt);

  const newUser = new User({ name, email, password: hashedPassword });
  await newUser.save();

  await sendMail({
    to: newUser.email,
    subject: 'Welcome to Fazee Eats!',
    text: `Hi ${newUser.name || 'there'}, welcome to Fazee Eats! 🎉`,
    html: `<h2>Hi ${newUser.name || 'there'},</h2><p>Welcome to <b>Fazee Eats</b>! 🎉<br/>We’re thrilled to have you.</p>`
  });

  const token = jwt.sign({ id: newUser._id }, process.env.JWT_SECRET, { expiresIn: '1h' });
  res.json({ token });
});

// ✅ Login route
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  const user = await User.findOne({ email });
  if (!user) return res.status(401).json("Invalid credentials");

  const validPassword = await bcrypt.compare(password, user.password);
  if (!validPassword) return res.status(401).json("Invalid credentials");

  const token = jwt.sign({ id: user._id }, process.env.JWT_SECRET, { expiresIn: '1d' });

  res.json({
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      isAdmin: user.isAdmin
    }
  });
});

// ✅ Toggle favorite (add/remove)
router.post('/favorite/:foodId', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id);
    const { foodId } = req.params;

    const index = user.favorites.map(fav => fav.toString()).indexOf(foodId);

    if (index === -1) {
      user.favorites.push(foodId);
    } else {
      user.favorites.splice(index, 1);
    }

    await user.save();

    const populatedUser = await User.findById(req.user.id).populate('favorites');
    res.json({ favorites: populatedUser.favorites });
  } catch (err) {
    res.status(500).json({ message: 'Error toggling favorite', error: err.message });
  }
});

// ✅ Get all favorites
router.get('/favorites', verifyToken, async (req, res) => {
  try {
    const user = await User.findById(req.user.id).populate('favorites');
    res.json(user.favorites);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching favorites', error: err.message });
  }
});



module.exports = router;
