const express = require('express');
const { registerUser, resendOTP, loginUser, verifyOTP, getMe, getUsers } = require('../controllers/authController');
const { protect } = require('../middleware/authMiddleware');
const { admin } = require('../middleware/adminMiddleware');
const { createRateLimiter } = require('../middleware/rateLimitMiddleware');

const router = express.Router();

const authLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 20,
  message: 'Too many authentication attempts. Please try again later.',
});

const verifyOtpLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 15,
  message: 'Too many OTP verification requests. Please try again later.',
});

const resendOtpLimiter = createRateLimiter({
  windowMs: 15 * 60 * 1000,
  max: 5,
  message: 'Too many OTP resend requests. Please try again later.',
});

router.post('/register', authLimiter, registerUser);
router.post('/resend-otp', resendOtpLimiter, resendOTP);
router.post('/verify-otp', verifyOtpLimiter, verifyOTP);
router.post('/login', authLimiter, loginUser);
router.get('/me', protect, getMe);
router.get('/users', protect, admin, getUsers);

module.exports = router;
