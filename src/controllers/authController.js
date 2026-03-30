// src/controllers/authController.js
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import { query } from '../config/database.js';
import { sendResetOTP, sendRegistrationOTP } from '../utils/emailService.js';
import crypto from 'crypto';
import {
  generateSignedChallenge,
  verifySolution,
  signSuccessToken,
  verifySuccessToken
} from '../utils/captchaUtils.js';

// --- CAPTCHA Data (Moved from frontend for security) ---
const CATEGORIES = [
  {
    instruction: 'Click on all Vehicles 🚗',
    answer: 'vehicle',
    targets: ['🚗', '🚌', '🚲', '🚛', '✈️', '🚕', '🚑', '🏍️', '🚜', '🚤', '🚇', '🚀'],
    decoys: ['🌲', '🏠', '📱', '☁️', '🌸', '🍎', '📚', '🌙', '⭐', '🎸', '🎵', '🧁', '🍦', '🍕', '🐱', '🐶'],
  },
  {
    instruction: 'Click on all Animals 🐾',
    answer: 'animal',
    targets: ['🐱', '🐶', '🐦', '🐟', '🦁', '🐘', '🐰', '🐊', '🐢', '🐼', '🦊', '🐸'],
    decoys: ['🏠', '📚', '📱', '🔑', '💡', '🪑', '✏️', '👜', '🎸', '🍕', '🌲', '☁️', '🍎', '🚗', '⌚', '🌂'],
  },
  {
    instruction: 'Click on all Fruits 🍎',
    answer: 'fruit',
    targets: ['🍎', '🍌', '🍇', '🍓', '🍊', '🍋', '🫐', ' watermelon', '🍈', '🍒', '🍑', '🍍'],
    decoys: ['🪑', '💡', '✏️', '👜', '👟', '🔑', '📱', '🌲', '🎵', '🚗', '📚', '☁️', '🐱', '🍕', '⚽', '🎸'],
  },
  {
    instruction: 'Click on all Food 🍕',
    answer: 'food',
    targets: ['🍕', '🍔', '🍜', '🍣', '🍩', '🌮', '🧁', '🍱', '🥪', '🥨', '🍟', '🧀'],
    decoys: ['🚗', '📱', '🌲', '🔑', '💡', '✏️', '📚', '🪑', '🐱', '⭐', '🎵', '☁️', '🌸', '🚲', '👟', '⌚'],
  },
  {
    instruction: 'Click on all Sports ⚽',
    answer: 'sports',
    targets: ['⚽', '🏀', '🎾', '🏏', '🥊', '🏑', '🎱', '🏐', '⛳', '🎯', '🎳', '⛸️'],
    decoys: ['🌲', '🏠', '📱', '🌸', '🍎', '📚', '🎸', '🧁', '🚗', '🐱', '🔑', '☁️', '🍔', '🍦', '⌚', '🌂'],
  },
  {
    instruction: 'Click on all Nature 🌲',
    answer: 'nature',
    targets: ['🌲', '🌳', '🌴', '🌵', '🌾', '🌿', '🍀', '🍁', '🍂', '🍃', '🍄', '🌱'],
    decoys: ['🚗', '📱', '🏠', '📚', '🍕', '🍔', '⚽', '🎾', '🎸', '🎵', '🔑', '💡', '⌚', '🎒', '🚲', '🚌'],
  },
  {
    instruction: 'Click on all Weather ☁️',
    answer: 'weather',
    targets: ['☁️', '☀️', '🌧️', '❄️', '⚡', '🌪️', '🌈', '🌊', '🌙', '⭐', '🌬️', '🌨️'],
    decoys: ['🍎', '🍌', '🚗', '🏠', '🐱', '🐶', '🎸', '📚', '🍕', '🍔', '⚽', '🏀', '⌚', '📱', '🪑', '💡'],
  },
  {
    instruction: 'Click on all Electronics 📱',
    answer: 'electronics',
    targets: ['📱', '💻', '🖥️', '⌨️', '🖱️', '📷', '🎧', '🎮', '📺', '⌚', '📠', '💾'],
    decoys: ['🍎', '🍕', '🍔', '🌲', '🌸', '🐱', '🐶', '🚗', '🚲', '🏠', '📚', '👟', '⚽', '🏀', '🎾', '🎸'],
  },
  {
    instruction: 'Click on all Music 🎸',
    answer: 'music',
    targets: ['🎸', '🎹', '🎷', '🎺', '🎻', '🥁', '🎵', '🎶', '📻', '🎙️', '🎧', '🎤'],
    decoys: ['🚗', '🏠', '📱', '🌲', '🌸', '🍎', '🍕', '🍔', '⚽', '🏀', '👟', '📚', '☁️', '🐱', '🐶', '⌚'],
  },
  {
    instruction: 'Click on all Household 🏠',
    answer: 'household',
    targets: ['🏠', '🕯️', '🖼️', '🛋️', '🪑', '🛀', '🚽', '🚪', '🛏️', '🔑', '🔦', '🕰️'],
    decoys: ['🚗', '🚌', '✈️', '🐱', '🐶', '🦁', '🍎', '🍌', '🍇', '🍕', '🍔', '⚽', '🏀', '🌲', '☁️', '📱'],
  },
  {
    instruction: 'Click on all Clothing 👕',
    answer: 'clothing',
    targets: ['👕', '👖', '👗', '🧥', '👚', '👔', '👠', '👟', '👞', '👒', '🧣', '🧤'],
    decoys: ['🍎', '🍌', '🍕', '🍔', '🚗', '🚲', '📱', '💻', '🏠', '🌲', '🌸', '🎸', '📚', '☁️', '🐱', '🐶'],
  },
  {
    instruction: 'Click on all School/Study 📚',
    answer: 'study',
    targets: ['📚', '📖', '📝', '✏️', '✒️', '📐', '📏', '📎', '🎒', '🎓', '🎨', '🔬'],
    decoys: ['🍕', '🍔', '🚗', '✈️', '🐶', '🐱', '🌲', '🌸', '🎸', '📱', '💡', '⌚', '⚽', '🏀', '🏠', '☁️'],
  },
  {
    instruction: 'Click on all Buildings 🏛️',
    answer: 'buildings',
    targets: ['🏛️', '🏰', '🏢', '🏦', '🏨', '💒', '⛪', '🏗️', '🏘️', '🏙️', '🎪', '🏟️'],
    decoys: ['🍎', '🍌', '🍕', '🍔', '🚗', '✈️', '🐱', '🐶', '🌲', '🌸', '🎸', '📱', '⌚', '👟', '👕', '👖'],
  },
  {
    instruction: 'Click on all Sea Creatures 🐙',
    answer: 'sea',
    targets: ['🐙', '🦑', '🦐', '🦀', '🐡', '🐠', '🐟', '🐬', '🐳', '🐋', '🦈', '🐚'],
    decoys: ['🚗', '✈️', '🏠', '🌲', '🌸', '🍎', '🍌', '🍕', '🍔', '⚽', '🎸', '📱', '💻', '📚', '☁️', '🐱'],
  },
  {
    instruction: 'Click on all Tools 🔧',
    answer: 'tools',
    targets: ['🔧', '🔨', '⚒️', '⛏️', '🔩', '⚗️', '🗜️', '🪜', '🪚', '🪛', '🪓', '🛡️'],
    decoys: ['🍎', '🍌', '🍕', '🍔', '🚗', '✈️', '🐱', '🐶', '🌲', '🌸', '🎸', '📱', '⌚', '👟', '📚', '🏠'],
  },
  {
    instruction: 'Click on all Space 🌙',
    answer: 'space',
    targets: ['🌙', '⭐', '☀️', '🌍', '🪐', '☄️', '🌌', '🚀', '🛸', '🛰️', '🔭', '👽'],
    decoys: ['🚗', '🏠', '🌲', '🌸', '🍎', '🍌', '🍕', '🍔', '⚽', '🎸', '📱', '⌚', '👟', '📚', '🐱', '🐶'],
  },
  {
    instruction: 'Click on all Birds 🦉',
    answer: 'birds',
    targets: ['🦉', '🦅', '🦆', '🦢', '🦃', '🐧', '🕊️', '🦅', '🐦', '🦜', '🦚', '🦩'],
    decoys: ['🚗', '✈️', '🏠', '🌲', '🌸', '🍎', '🍌', '🍕', '🍔', '⚽', '🎸', '📱', '💻', '📚', '☁️', '⌚'],
  },
  {
    instruction: 'Click on all Insects 🦋',
    answer: 'insects',
    targets: ['🦋', '🐞', '🐝', '🐜', '🕷️', '🦗', '🦂', '🦟', '🪰', '🪳', '🐛', '🐌'],
    decoys: ['🚗', '✈️', '🏠', '🌲', '🌸', '🍎', '🍌', '🍕', '🍔', '⚽', '🎸', '📱', '💻', '📚', '☁️', '⌚'],
  },
  {
    instruction: 'Click on all Desserts 🍦',
    answer: 'desserts',
    targets: ['🍦', '🍨', '🍧', '🍩', '🍪', '🎂', '🍰', '🧁', '🥧', '🍫', '🍬', '🍭'],
    decoys: ['🚗', '✈️', '🏠', '🌲', '🌸', '🍎', '🍌', '🍕', '🍔', '⚽', '🎸', '📱', '📚', '☁️', '🐱', '🐶'],
  },
  {
    instruction: 'Click on all Drinks ☕',
    answer: 'drinks',
    targets: ['☕', '🍵', '🍶', '🍼', '🥤', '🧃', '🧉', '🍺', '🍻', '🥂', '🍷', '🥃'],
    decoys: ['🍎', '🍌', '🍕', '🍔', '🚗', '✈️', '🐱', '🐶', '🌲', '🌸', '🎸', '📱', '⌚', '👟', '📚', '🏠'],
  },
  {
    instruction: 'Click on all Flowers 🌸',
    answer: 'flowers',
    targets: ['🌸', '💮', '🏵️', '🌹', '🥀', '🌺', '🌻', '🌼', '🌷', '🌱', '🌿', '🪴'],
    decoys: ['🚗', '🚲', '🏠', '📱', '💻', '🍕', '🍔', '⚽', '🏀', '🎸', '📚', '☁️', '🐱', '🐶', '⌚', '👟'],
  },
  {
    instruction: 'Click on all Gems/Wealth 💎',
    answer: 'wealth',
    targets: ['💎', '💍', '👑', '💰', '💵', '💳', '🏮', '🏆', '🥇', '🥈', '🥉', '🔔'],
    decoys: ['🍎', '🍌', '🍕', '🍔', '🚗', '✈️', '🐱', '🐶', '🌲', '🌸', '🎸', '📱', '⌚', '👟', '📚', '🏠'],
  },
  {
    instruction: 'Click on all Office/Work 💼',
    answer: 'office',
    targets: ['💼', '📁', '📂', '📅', '📆', '📊', '📈', '📉', '📋', '📌', '📎', '📍'],
    decoys: ['🍎', '🍌', '🍕', '🍔', '🚗', '✈️', '🐱', '🐶', '🌲', '🌸', '🎸', '📱', '⌚', '👟', '📚', '🏠'],
  },
  {
    instruction: 'Click on all Body Parts 💪',
    answer: 'body',
    targets: ['💪', '👃', '👂', '👀', '👁️', '👅', '👄', '🫦', '🧠', '🫀', '🫁', '🦴'],
    decoys: ['🚗', '✈️', '🏠', '🌲', '🌸', '🍎', '🍌', '🍕', '🍔', '⚽', '🎸', '📱', '💻', '📚', '☁️', '⌚'],
  },
  {
    instruction: 'Click on all Furniture 🪑',
    answer: 'furniture',
    targets: ['🪑', '🛋️', '🛏️', '🧱', '🚪', '🏮', '🪟', '🪞', '🧸', '🖼️', '🧺', '🧻'],
    decoys: ['🚗', '✈️', '🏠', '🌲', '🌸', '🍎', '🍌', '🍕', '🍔', '⚽', '🎸', '📱', '💻', '📚', '☁️', '⌚'],
  },
  {
    instruction: 'Click on all Travel/Hotel 🧳',
    answer: 'travel',
    targets: ['🧳', '🎒', '🗺️', '🧭', '🏨', '🏩', '🏫', '🏪', '🏭', '🏛️', '⛪', '🕌'],
    decoys: ['🍎', '🍌', '🍕', '🍔', '🚗', '✈️', '🐱', '🐶', '🌲', '🌸', '🎸', '📱', '⌚', '👟', '📚', '🏠'],
  },
  {
    instruction: 'Click on all Medical 💊',
    answer: 'medical',
    targets: ['💊', '🩹', '🩺', '💉', '🧪', '🌡️', '🧬', '🔬', '🚑', '🏥', '⚕️', '🧴'],
    decoys: ['🍎', '🍌', '🍕', '🍔', '🚗', '✈️', '🐱', '🐶', '🌲', '🌸', '🎸', '📱', '⌚', '👟', '📚', '🏠'],
  },
  {
    instruction: 'Click on all Symbols/Shapes 🔴',
    answer: 'symbols',
    targets: ['🔴', '🔵', '🟢', '🟡', '🟠', '🟣', '⚫', '⚪', '🟥', '🟦', '🟩', '🟨'],
    decoys: ['🍎', '🍌', '🍕', '🍔', '🚗', '✈️', '🐱', '🐶', '🌲', '🌸', '🎸', '📱', '⌚', '👟', '📚', '🏠'],
  },
  {
    instruction: 'Click on all Time 🕰️',
    answer: 'time',
    targets: ['🕰️', '⌛', '⏳', '⌚', '⏰', '⏱️', '⏲️', '⏳', '🗓️', '📅', '📆', '🕦'],
    decoys: ['🍎', '🍌', '🍕', '🍔', '🚗', '✈️', '🐱', '🐶', '🌲', '🌸', '🎸', '📱', '👟', '📚', '🏠', '☁️'],
  },
  {
    instruction: 'Click on all Faces/Emojis 😀',
    answer: 'emojis',
    targets: ['😀', '😂', '🤣', '😍', '😎', '🤔', '🥳', '😴', '😇', '🥺', '😡', '😱'],
    decoys: ['🚗', '✈️', '🏠', '🌲', '🌸', '🍎', '🍌', '🍕', '🍔', '⚽', '🎸', '📱', '⌚', '👟', '📚', '☁️'],
  },
];

// --- Security State (In-Memory for Demo, use Redis for Production) ---
const usedChallenges = new Set();
const usedTokens = new Set();
const rateLimits = new Map(); // key (IP or Email) -> { count, lastAttempt }

// Periodically clear caches to prevent memory leaks
setInterval(() => {
  usedChallenges.clear();
  usedTokens.clear();
  const now = Date.now();
  for (const [key, data] of rateLimits.entries()) {
    // If no activity for 60 mins, clear the entry
    if (now - data.lastAttempt > 60 * 60 * 1000) rateLimits.delete(key);
  }
}, 15 * 60 * 1000);

/**
 * Resolves the current rate limit status for a key (IP or Email)
 */
const resolveRateLimit = async (key, type = 'IP') => {
  const data = rateLimits.get(key);
  if (!data || data.count === 0) return { allowed: true };

  const now = Date.now();
  const elapsed = now - data.lastAttempt;

  // Layer 3: Hard Lock (>10 failures) -> 15 min lock
  if (data.count > 10) {
    const lockTime = 15 * 60 * 1000;
    if (elapsed < lockTime) {
      const remaining = Math.ceil((lockTime - elapsed) / 60000);
      return {
        allowed: false,
        message: `Too many attempts from this ${type}. Locked for ${remaining} more minutes for security.`
      };
    }
    // Lock expired? Reset partially to Layer 2
    data.count = 6;
  }

  // Layer 2: Soft Cooldown (6-10 failures) -> 2 min wait
  if (data.count >= 6) {
    const cooldown = 2 * 60 * 1000;
    if (elapsed < cooldown) {
      const remaining = Math.ceil((cooldown - elapsed) / 60000);
      return {
        allowed: false,
        message: `Please wait ${remaining} minute(s) before trying again.`
      };
    }
  }

  // Layer 1: Progressive Delay (1-5 failures) -> 0.5s to 5s delay
  const delay = Math.min(data.count * 1000, 5000);
  if (delay > 0) {
    await new Promise(resolve => setTimeout(resolve, delay));
  }

  return { allowed: true };
};

const recordFailure = (key) => {
  const data = rateLimits.get(key) || { count: 0, lastAttempt: 0 };
  data.count++;
  data.lastAttempt = Date.now();
  rateLimits.set(key, data);
};

const clearRateLimit = (key) => {
  rateLimits.delete(key);
};

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * POST /api/auth/register
 */
export const register = async (req, res) => {
  try {
    const { email, password, full_name, phone_number, captchaToken } = req.body;

    // 0) Rate Limiting (IP + Email)
    const ipCheck = await resolveRateLimit(req.ip, 'IP');
    if (!ipCheck.allowed) return res.status(429).json({ error: ipCheck.message });

    const emailCheck = await resolveRateLimit(email, 'Email');
    if (!emailCheck.allowed) return res.status(429).json({ error: emailCheck.message });

    // 0) Verify CAPTCHA (One-Time Use)
    if (usedTokens.has(captchaToken)) {
      console.warn(`[SECURITY] Token reuse attempt: ${email} from ${req.ip}`);
      recordFailure(req.ip);
      recordFailure(email);
      return res.status(403).json({ error: 'Security token already used.' });
    }

    if (!verifySuccessToken(captchaToken)) {
      console.warn(`[SECURITY] Invalid/Expired token: ${email} from ${req.ip}`);
      recordFailure(req.ip);
      recordFailure(email);
      return res.status(400).json({ error: 'Security verification failed or expired.' });
    }

    // Mark token as used immediately
    usedTokens.add(captchaToken);

    const role = 'user'; // Force user role for registration

    // 1) email must be unique
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length) {
      recordFailure(req.ip);
      recordFailure(email);
      return res.status(400).json({ error: 'Email already registered' });
    }

    // 2) create user
    const hashed = await bcrypt.hash(password, 10);
    const userIns = await query(
      `INSERT INTO users (email, encrypted_password, email_confirmed_at, raw_user_meta_data)
       VALUES ($1, $2, NOW(), $3)
       RETURNING id`,
      [email, hashed, JSON.stringify({ full_name, role })]
    );
    const userId = userIns.rows[0].id;

    // Success -> Clear limits
    clearRateLimit(req.ip);
    clearRateLimit(email);

    // 4) issue JWT
    const token = jwt.sign({ userId, email, role }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN,
    });

    return res.status(201).json({
      message: 'User registered successfully',
      token,
      user: { id: userId, email, full_name, role },
    });
  } catch (err) {
    console.error('Registration error:', err);
    return res.status(500).json({ error: 'Registration failed' });
  }
};

export const login = async (req, res) => {
  try {
    const { email, password, captchaToken } = req.body;

    // 0) Rate Limiting (IP + Email)
    const ipCheck = await resolveRateLimit(req.ip, 'IP');
    if (!ipCheck.allowed) return res.status(429).json({ error: ipCheck.message });

    const emailCheck = await resolveRateLimit(email, 'Identifier');
    if (!emailCheck.allowed) return res.status(429).json({ error: emailCheck.message });

    // 0) Verify CAPTCHA (if required)
    if (captchaToken) {
      if (usedTokens.has(captchaToken)) {
        return res.status(403).json({ error: 'Security token already used.' });
      }
      if (!verifySuccessToken(captchaToken)) {
        return res.status(400).json({ error: 'Security verification failed or expired.' });
      }
      usedTokens.add(captchaToken);
    }

    // users ←→ profiles join (email or phone_number)
    const rs = await query(
      `SELECT u.id, u.email, u.phone_number, u.encrypted_password, u.login_count, u.last_login_at, u.last_login_ip, u.failed_login_attempts, p.full_name, p.role
       FROM users u
       JOIN profiles p ON u.id = p.id
       WHERE u.email = $1 OR u.phone_number = $1`,
      [email]
    );

    if (!rs.rows.length) {
      recordFailure(req.ip);
      recordFailure(email);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    const user = rs.rows[0];

    // Check if CAPTCHA was REQUIRESD but not provided
    const mustHaveCaptcha = (
      user.login_count === 0 ||
      user.failed_login_attempts >= 3 ||
      (user.last_login_at && (Date.now() - new Date(user.last_login_at).getTime() > 12 * 60 * 60 * 1000)) ||
      (user.last_login_ip && user.last_login_ip !== req.ip)
    );

    if (mustHaveCaptcha && !captchaToken) {
      return res.status(403).json({ error: 'Security verification required', captchaRequired: true });
    }

    const ok = await bcrypt.compare(password, user.encrypted_password);
    if (!ok) {
      // Increment failed attempts
      await query('UPDATE users SET failed_login_attempts = COALESCE(failed_login_attempts, 0) + 1 WHERE id = $1', [user.id]);

      recordFailure(req.ip);
      recordFailure(email);
      return res.status(401).json({ error: 'Invalid credentials' });
    }

    // Success -> Clear limits and reset failures
    clearRateLimit(req.ip);
    clearRateLimit(email);

    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    // Update login count, session token, last login data, and reset failures
    await query(
      `UPDATE users 
       SET login_count = COALESCE(login_count, 0) + 1, 
           current_session_token = $1,
           last_login_at = NOW(),
           last_login_ip = $2,
           failed_login_attempts = 0
       WHERE id = $3`,
      [token, req.ip, user.id]
    );

    return res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        email: user.email,
        full_name: user.full_name,
        role: user.role,
      },
    });
  } catch (err) {
    console.error('Login error:', err);
    return res.status(500).json({ error: 'Login failed' });
  }
};

/**
 * Check if CAPTCHA is required for a given email
 */
export const checkCaptchaStatus = async (req, res) => {
  try {
    const { email } = req.body;
    const ip = req.ip;

    const rs = await query(
      'SELECT login_count, last_login_at, last_login_ip, failed_login_attempts FROM users WHERE email = $1 OR phone_number = $1',
      [email]
    );

    if (!rs.rows.length) {
      // For security, if user doesn't exist, we can either always require or never require.
      // Usually, requiring it prevents brute force enumeration.
      return res.json({ captchaRequired: true });
    }

    const user = rs.rows[0];
    const now = Date.now();
    const twelveHours = 12 * 60 * 60 * 1000;

    // Rule 1: First login
    if (!user.login_count || user.login_count === 0) {
      return res.json({ captchaRequired: true, reason: 'first_login' });
    }

    // Rule 3: 3 failed attempts
    if (user.failed_login_attempts >= 3) {
      return res.json({ captchaRequired: true, reason: 'failed_attempts' });
    }

    // Rule 4: Suspicious activity (New IP)
    if (user.last_login_ip && user.last_login_ip !== ip) {
      return res.json({ captchaRequired: true, reason: 'new_ip' });
    }

    // Rule 2: Corollaries - After 12 hours
    if (user.last_login_at && (now - new Date(user.last_login_at).getTime() > twelveHours)) {
      return res.json({ captchaRequired: true, reason: 'time_expired' });
    }

    return res.json({ captchaRequired: false });
  } catch (err) {
    console.error('Check captcha status error:', err);
    return res.status(500).json({ error: 'Failed' });
  }
};

/**
 * GET /api/auth/me
 * Use this for re-hydration on refresh. Requires authenticate middleware.
 */
export const getMe = async (req, res) => {
  // authenticate middleware sets req.user = { id, email, full_name, role }
  return res.json({
    id: req.user.id,
    email: req.user.email,
    full_name: req.user.full_name,
    role: req.user.role,
  });
};

/**
 * GET /api/auth/profile  (optional, richer profile)
 */
export const getProfile = async (req, res) => {
  try {
    const rs = await query(
      `SELECT u.id,
              u.email,
              p.full_name,
              p.role,
              p.bio,
              p.avatar_url,
              p.created_at
       FROM users u
       JOIN profiles p ON u.id = p.id
       WHERE u.id = $1`,
      [req.user.id]
    );

    if (!rs.rows.length) {
      return res.status(404).json({ error: 'Profile not found' });
    }
    return res.json(rs.rows[0]);
  } catch (err) {
    console.error('Get profile error:', err);
    return res.status(500).json({ error: 'Failed to fetch profile' });
  }
};

/**
 * POST /api/auth/change-password
 */
export const changePassword = async (req, res) => {
  try {
    const { oldPassword, newPassword } = req.body;
    const userId = req.user.id;

    // 1) Get current password
    const rs = await query(
      'SELECT encrypted_password FROM users WHERE id = $1',
      [userId]
    );

    if (!rs.rows.length) {
      return res.status(404).json({ error: 'User not found' });
    }

    const { encrypted_password } = rs.rows[0];

    // 2) Verify old password
    const ok = await bcrypt.compare(oldPassword, encrypted_password);
    if (!ok) {
      return res.status(401).json({ error: 'Incorrect old password' });
    }

    // 3) Hash and update
    const hashed = await bcrypt.hash(newPassword, 10);
    await query(
      'UPDATE users SET encrypted_password = $1, updated_at = NOW() WHERE id = $2',
      [hashed, userId]
    );

    return res.json({ message: 'Password changed successfully' });
  } catch (err) {
    console.error('Change password error:', err);
    return res.status(500).json({ error: 'Password change failed' });
  }
};

/**
 * Request OTP for password reset
 */
export const forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    const rs = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (!rs.rows.length) {
      // For security, don't reveal if user exists
      return res.json({ message: 'If an account exists with that email, an OTP has been sent.' });
    }

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutes

    await query(
      'UPDATE users SET reset_otp = $1, reset_otp_expires_at = $2 WHERE email = $3',
      [otp, expiresAt, email]
    );

    const sent = await sendResetOTP(email, otp);
    if (!sent) {
      return res.status(500).json({ error: 'Failed to send email. Please try again later.' });
    }

    return res.json({ message: 'OTP sent to your email.' });
  } catch (err) {
    console.error('Forgot password error:', err);
    return res.status(500).json({ error: 'Request failed' });
  }
};

/**
 * Verify OTP
 */
export const verifyOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    const rs = await query(
      'SELECT id FROM users WHERE email = $1 AND reset_otp = $2 AND reset_otp_expires_at > NOW()',
      [email, otp]
    );

    if (!rs.rows.length) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    return res.json({ message: 'OTP verified successfully' });
  } catch (err) {
    console.error('Verify OTP error:', err);
    return res.status(500).json({ error: 'Verification failed' });
  }
};

/**
 * Reset Password
 */
export const resetPassword = async (req, res) => {
  try {
    const { email, otp, newPassword } = req.body;

    const rs = await query(
      'SELECT id FROM users WHERE email = $1 AND reset_otp = $2 AND reset_otp_expires_at > NOW()',
      [email, otp]
    );

    if (!rs.rows.length) {
      return res.status(400).json({ error: 'Invalid or expired OTP' });
    }

    const userId = rs.rows[0].id;
    const hashed = await bcrypt.hash(newPassword, 10);

    await query(
      'UPDATE users SET encrypted_password = $1, reset_otp = NULL, reset_otp_expires_at = NULL, updated_at = NOW() WHERE id = $2',
      [hashed, userId]
    );

    return res.json({ message: 'Password reset successful' });
  } catch (err) {
    console.error('Reset password error:', err);
    return res.status(500).json({ error: 'Reset failed' });
  }
};

/**
 * Step 1: POST /api/auth/register/send-otp
 * Verifies CAPTCHA, hashes password, saves data to pending table, sends OTP.
 */
export const sendRegisterOTP = async (req, res) => {
  try {
    const { email, password, full_name, phone_number, captchaToken } = req.body;

    // 0) Rate Limiting
    const ipCheck = await resolveRateLimit(req.ip, 'IP');
    if (!ipCheck.allowed) return res.status(429).json({ error: ipCheck.message });
    const emailCheck = await resolveRateLimit(email, 'Email');
    if (!emailCheck.allowed) return res.status(429).json({ error: emailCheck.message });

    // 0) Verify CAPTCHA (One-Time Use)
    if (usedTokens.has(captchaToken)) {
      return res.status(403).json({ error: 'Security token already used.' });
    }
    if (!verifySuccessToken(captchaToken)) {
      recordFailure(req.ip);
      recordFailure(email);
      return res.status(400).json({ error: 'Security verification failed or expired.' });
    }
    usedTokens.add(captchaToken);

    // 1) email must be unique in main users table
    const existing = await query('SELECT id FROM users WHERE email = $1', [email]);
    if (existing.rows.length) {
      return res.status(400).json({ error: 'Email already registered' });
    }

    // 2) Hash password and prep OTP
    const hashed = await bcrypt.hash(password, 10);
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000); // 5 minutes

    // 3) Save to pending_registrations (upsert)
    await query(
      `INSERT INTO pending_registrations (email, encrypted_password, full_name, phone_number, otp, otp_expires_at)
       VALUES ($1, $2, $3, $4, $5, $6)
       ON CONFLICT (email) DO UPDATE
       SET encrypted_password = $2, full_name = $3, phone_number = $4, otp = $5, otp_expires_at = $6, created_at = NOW()`,
      [email, hashed, full_name, phone_number, otp, expiresAt]
    );

    // 4) Send OTP email
    const sent = await sendRegistrationOTP(email, otp, full_name);
    if (!sent) {
      return res.status(500).json({ error: 'Failed to send OTP email. Please try again.' });
    }

    return res.json({ message: 'OTP sent to your email. Please verify to complete registration.' });
  } catch (err) {
    console.error('Send registration OTP error:', err);
    return res.status(500).json({ error: 'Failed to initiate registration' });
  }
};

/**
 * Step 2: POST /api/auth/register/verify-otp
 * Verifies OTP, creates actual user account, issues JWT.
 */
export const verifyRegisterOTP = async (req, res) => {
  try {
    const { email, otp } = req.body;

    // 1) Find pending registration
    const rs = await query(
      `SELECT * FROM pending_registrations
       WHERE email = $1 AND otp = $2 AND otp_expires_at > NOW()`,
      [email, otp]
    );

    if (!rs.rows.length) {
      return res.status(400).json({ error: 'Invalid or expired OTP. Please try again.' });
    }

    const pending = rs.rows[0];
    const role = 'user';

    // 2) Create the actual user in users table
    const userIns = await query(
      `INSERT INTO users (email, phone_number, encrypted_password, email_confirmed_at, raw_user_meta_data)
       VALUES ($1, $2, $3, NOW(), $4)
       RETURNING id`,
      [pending.email, pending.phone_number, pending.encrypted_password, JSON.stringify({ full_name: pending.full_name, role })]
    );
    const userId = userIns.rows[0].id;

    // 3) Delete the pending record
    await query('DELETE FROM pending_registrations WHERE email = $1', [email]);

    // 4) Clear rate limits
    clearRateLimit(req.ip);
    clearRateLimit(email);

    // 5) Issue JWT
    const token = jwt.sign({ userId, email, role }, process.env.JWT_SECRET, {
      expiresIn: process.env.JWT_EXPIRES_IN,
    });

    return res.status(201).json({
      message: 'Account created successfully!',
      token,
      user: { id: userId, email, full_name: pending.full_name, role },
    });
  } catch (err) {
    console.error('Verify registration OTP error:', err);
    return res.status(500).json({ error: 'Registration failed' });
  }
};

/**
 * GET /api/auth/captcha/challenge
 */
export const getCaptchaChallenge = async (req, res) => {
  try {
    // For image-select, generate the grid here
    const cat = CATEGORIES[Math.floor(Math.random() * CATEGORIES.length)];
    const n = 4 + Math.floor(Math.random() * 3); // 4, 5, or 6 targets
    const selectedTargets = shuffle(cat.targets).slice(0, n);
    const selectedDecoys = shuffle(cat.decoys).slice(0, 12 - n);

    const grid = shuffle([
      ...selectedTargets.map(emoji => ({ emoji, isTarget: true })),
      ...selectedDecoys.map(emoji => ({ emoji, isTarget: false })),
    ]);

    // The "answer" for image-select will be the set of indices that are targets
    const targetIndices = grid
      .map((item, idx) => (item.isTarget ? idx : null))
      .filter(idx => idx !== null)
      .sort((a, b) => a - b);

    const signedChallenge = generateSignedChallenge(JSON.stringify(targetIndices));

    return res.json({
      type: 'image-select',
      instruction: cat.instruction,
      grid: grid.map(i => i.emoji), // Send only emojis to client
      targetCount: n,
      signedChallenge
    });
  } catch (err) {
    console.error('Captcha challenge error:', err);
    return res.status(500).json({ error: 'Failed to generate security challenge' });
  }
};

/**
 * POST /api/auth/captcha/verify
 */
export const verifyCaptcha = async (req, res) => {
  try {
    let { solution, signedChallenge } = req.body;

    // 0) Rate Limiting (IP only for captcha)
    const ipCheck = await resolveRateLimit(req.ip, 'IP');
    if (!ipCheck.allowed) return res.status(429).json({ error: ipCheck.message });

    // For image-select, solution is an array of indices. Sort it to match signed state.
    if (Array.isArray(solution)) {
      solution = JSON.stringify([...solution].sort((a, b) => a - b));
    }

    const result = verifySolution(solution, signedChallenge);

    if (!result.success) {
      recordFailure(req.ip);
      return res.status(400).json({ error: result.error });
    }

    // Replay protection
    if (usedChallenges.has(result.challengeId)) {
      console.warn(`[SECURITY] Challenge reuse attempt from ${req.ip}`);
      recordFailure(req.ip);
      return res.status(400).json({ error: 'Challenge already used.' });
    }
    usedChallenges.add(result.challengeId);

    const captchaToken = signSuccessToken();

    // Clear some IP failures on successful solve (Soft reset)
    const data = rateLimits.get(req.ip);
    if (data && data.count > 0) {
      data.count = Math.max(0, data.count - 1);
      rateLimits.set(req.ip, data);
    }

    return res.json({ success: true, captchaToken });
  } catch (err) {
    console.error('Captcha verify error:', err);
    return res.status(500).json({ error: 'Verification failed' });
  }
};
