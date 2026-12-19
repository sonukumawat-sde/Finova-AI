import express from 'express';
import { registerUser, loginUser, logoutUser, refreshToken } from '../controllers/authController.js';
import { protect } from '../middlewares/authMiddleware.js';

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
router.get('/me', protect, async (req, res) => {
  try {
    res.json({
      success: true,
      data: {
        _id: req.user._id,
        name: req.user.name,
        email: req.user.email,
        phone: req.user.phone,
        currency: req.user.currency,
        theme: req.user.theme,
        notificationPreferences: req.user.notificationPreferences,
      }
    });
  } catch (err) {
    res.status(500).json({ error: 'Server error' });
  }
});

export default router;