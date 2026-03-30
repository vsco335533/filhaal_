import express from 'express';
import { body } from 'express-validator';
import {
  register,
  login,
  getProfile,
  getMe,
  changePassword,
  forgotPassword,
  verifyOTP,
  resetPassword,
  getCaptchaChallenge,
  verifyCaptcha,
  sendRegisterOTP,
  verifyRegisterOTP,
  checkCaptchaStatus
} from '../controllers/authController.js';
import { authenticate } from '../middleware/auth.js';
import { validate } from '../middleware/validation.js';

const router = express.Router();

router.post(
  '/register',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('full_name').trim().notEmpty(),
    body('phone_number').matches(/^[6-9][0-9]{9}$/).withMessage('Valid Indian phone number required'),
    validate,
  ],
  register
);

router.post(
  '/login',
  [
    body('email').notEmpty().withMessage('Email or Phone Number is required'),
    body('password').notEmpty(),
    validate,
  ],
  login
);

// used by frontend on reload to keep session
router.post('/captcha-check', checkCaptchaStatus);
router.get('/me', authenticate, getMe);

// optional, richer profile
router.get('/profile', authenticate, getProfile);

// Change password
router.post('/change-password', authenticate, changePassword);

// Forgot Password Flow
router.post('/forgot-password', forgotPassword);
router.post('/verify-otp', verifyOTP);
router.post('/reset-password', resetPassword);

// Registration with Email OTP Verification
router.post(
  '/register/send-otp',
  [
    body('email').isEmail().normalizeEmail(),
    body('password').isLength({ min: 6 }),
    body('full_name').trim().notEmpty(),
    body('phone_number').matches(/^[6-9][0-9]{9}$/).withMessage('Valid Indian phone number required'),
    validate,
  ],
  sendRegisterOTP
);
router.post(
  '/register/verify-otp',
  [
    body('email').isEmail().normalizeEmail(),
    body('otp').isLength({ min: 6, max: 6 }),
    validate,
  ],
  verifyRegisterOTP
);

// CAPTCHA Routes
router.get('/captcha/challenge', getCaptchaChallenge);
router.post('/captcha/verify', verifyCaptcha);

export default router;
