const express = require('express');
const User = require('../models/User');
const { generateToken, generateRefreshToken } = '../utils/generateToken.js';
const { registerUser, loginUser, logoutUser, refreshToken } = '../controllers/authController.js';

const router = express.Router();

// POST /api/v1/auth/register
router.post('/register', registerUser);

// POST /api/v1/auth/login
router.post('/login', loginUser);

// POST /api/v1/auth/logout
router.post('/logout', logoutUser);

// POST /api/v1/auth/refresh
router.post('/refresh', refreshToken);

// GET /api/v1/auth/me
router.get('/me', async (req, res) => {
  try {
    if (req.user) {
      res.json({
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        currency: req.user.currency,
        theme: req.user.theme
      });
    } else {
      res.status(401).json({ message: 'Not authenticated' });
    }
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

module.exports = router;