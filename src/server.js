import dns from 'dns';
dns.setDefaultResultOrder('ipv4first');
import dotenv from 'dotenv';
dotenv.config();
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';

import rateLimit from 'express-rate-limit';

import { runMigrations } from './utils/migrationRunner.js';

import authRoutes from './routes/authRoutes.js';
import postRoutes from './routes/postRoutes.js';
import categoryRoutes from './routes/categoryRoutes.js';
import imageCategoryRoutes from './routes/imageCategoryRoutes.js';
import mediaRoutes from './routes/mediaRoutes.js';
import userRoutes from './routes/userRoutes.js';
import contactRoutes from './routes/contactRoutes.js';
import debatesRoutes from './routes/debates.js';
import issueRoutes from './routes/issueRoutes.js';
import bookRoutes from './routes/bookRoutes.js';
import savedArticleRoutes from './routes/savedArticleRoutes.js';
import typeRoutes from './routes/typeRoutes.js';
import freeBookRoutes from './routes/freeBookRoutes.js';
import pradhanMemorialRoutes from './routes/pradhanMemorialRoutes.js';
import addressRoutes from './routes/addressRoutes.js';


import path from "path";


// dotenv.config();


const app = express();
const PORT = process.env.PORT || 5000;
// allow overriding the advertised backend URL in logs and configs
// useful when the app is deployed behind a proxy or uses a custom domain
const BACKEND_URL = process.env.BACKEND_URL || null;

app.set('trust proxy', 1);

const limiter = rateLimit({
  windowMs: 15 * 60 * 1000,  // 15 minutes
  max: 1000,
  message: 'Too many requests from this IP, please try again later',
  skip: (req) => {
    return req.path.includes('/api/debates/proxy') || req.path.includes('/api/media');
  }
});

// Strict limiter for security-sensitive endpoints (Login, Register, CAPTCHA Verify)
const securityLimiter = rateLimit({
  windowMs: 1 * 60 * 1000, // 1 minute
  max: 5,                  // 5 requests per minute
  message: 'Too many security requests. Please wait a minute.'
});

// Slightly more relaxed limiter for fetching challenges
const challengeLimiter = rateLimit({
  windowMs: 1 * 60 * 1000,
  max: 10,
  message: 'Too many challenge requests. Please wait a minute.'
});

// build CSP based on environment variables where applicable
const frontendOrigin = (() => {
  try {
    const u = new URL(process.env.FRONTEND_URL || '');
    return u.origin;
  } catch {
    return null;
  }
})();

const defaultFrameSrc = ["'self'", 'https://res.cloudinary.com'];
if (frontendOrigin) defaultFrameSrc.push(frontendOrigin);

const defaultFrameAncestors = ["'self'"];
if (frontendOrigin) defaultFrameAncestors.push(frontendOrigin);

app.use(helmet({
  contentSecurityPolicy: {
    directives: {
      defaultSrc: ["'self'"],
      frameSrc: defaultFrameSrc,
      frameAncestors: defaultFrameAncestors
    }
  }
}));


// ✅ CORS CONFIGURATION (VERY IMPORTANT)


app.use(cors({
  origin: function (origin, callback) {
    // allow requests without origin (Postman, server-to-server)
    if (!origin) return callback(null, true);

    // allow localhost
    if (origin.startsWith("")) {
      return callback(null, true);
    }

    // allow all Vercel deployments
    if (origin.endsWith(".vercel.app")) {
      return callback(null, true);
    }

    return callback(null, true);
  },
  credentials: true
}));


app.options("*", cors());





app.use(morgan('dev'));
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ extended: true, limit: '50mb' }));
app.use('/api/', limiter);

app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    message: 'Research Platform API is running',
    timestamp: new Date().toISOString()
  });
});

// Routes
app.use('/api/auth/login', securityLimiter);
app.use('/api/auth/register', securityLimiter);
app.use('/api/auth/captcha/verify', securityLimiter);
app.use('/api/auth/captcha/challenge', challengeLimiter);

app.use('/api/auth', authRoutes);
app.use('/api/posts', postRoutes);
app.use('/api', categoryRoutes);
app.use('/api', imageCategoryRoutes);
app.use('/api/media', mediaRoutes);
app.use('/api/users', userRoutes);
app.use('/api/contact', contactRoutes);
app.use('/api', debatesRoutes);

app.use('/api/issues', issueRoutes);
app.use('/api/books', bookRoutes);
app.use('/api/saved-articles', savedArticleRoutes);
app.use('/api', typeRoutes);
app.use('/api/free-books', freeBookRoutes);
app.use('/api/pradhan-memorial', pradhanMemorialRoutes);
app.use('/api/addresses', addressRoutes);

app.use((req, res) => {
  res.status(404).json({ error: 'Route not found' });
});

app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(err.status || 500).json({
    error: err.message || 'Internal server error',
    ...(process.env.NODE_ENV === 'development' && { stack: err.stack })
  });
});

const HOST = "0.0.0.0";

app.listen(PORT, HOST, async () => {
  const protocol = process.env.NODE_ENV === 'production' ? 'https' : 'http';
  const advertisedUrl = BACKEND_URL || `${protocol}://YOUR_IP:${PORT}`;

  console.log(`
╔═══════════════════════════════════════════════════════╗
║   Research Platform API Server                        ║
║   Environment: ${process.env.NODE_ENV || 'development'}
║   URL: ${advertisedUrl}
║   Health check: ${advertisedUrl.replace(/\/+$/, '')}/api/health                           ║
╚═══════════════════════════════════════════════════════╝
  `);

  if (process.env.NODE_ENV !== 'production') {
    try {
      await runMigrations();
      console.log('✓ Migrations complete\n');
    } catch (error) {
      console.error('✗ Migration failed:', error.message);
    }
  } else {
    console.log('ℹ️  Skipping migrations in production');
  }
});


export default app;
