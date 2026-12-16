import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import path from 'path';
import fs from 'fs';
import dotenv from 'dotenv';
import { DurableStore } from './config/durableStore.js';
import logRoutes from './routes/logRoutes.js';
import clientRoutes from './routes/clientRoutes.js';
import authRoutes from './routes/authRoutes.js';
import zumbaRoutes from './routes/zumbaRoutes.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5000;

// Enable Trust Proxy for Cloudflare / Reverse Proxies / Tunnels
app.set('trust proxy', 1);

// Initialize Durable JSON Database
DurableStore.init();

// Security Middleware: Helmet HTTP Headers Hardening
app.use(
  helmet({
    contentSecurityPolicy: false,
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginEmbedderPolicy: false,
  })
);

// Rate Limiting Middleware: General API Limiter
const apiLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 600,
  standardHeaders: true,
  legacyHeaders: false,
  validate: { xForwardedForHeader: false },
  message: {
    success: false,
    message: 'Too many requests from this IP, please try again in 15 minutes.',
  },
});

// Auth Rate Limiter
const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 120,
  validate: { xForwardedForHeader: false },
  message: {
    success: false,
    message: 'Too many authentication attempts. Please try again in 15 minutes.',
  },
});

// Enable CORS and JSON parsing
app.use(cors());
app.use(express.json({ limit: '25mb' }));
app.use(express.urlencoded({ extended: true, limit: '25mb' }));

// 📝 HTTP Request Logger for Render Dashboard Visibility
app.use((req, res, next) => {
  // Don't log static assets to avoid spam, but log all API calls
  if (req.path.startsWith('/api')) {
    console.log(`[${new Date().toISOString()}] ${req.method} ${req.originalUrl}`);
  }
  next();
});

// Apply Rate Limiters
app.use('/api/', apiLimiter);
app.use('/api/auth/login', authLimiter);
app.use('/api/auth/register', authLimiter);

// Serve uploaded static files
const uploadBaseDir = process.env.UPLOADS_DIR || path.join(process.cwd(), 'uploads');
app.use('/uploads', express.static(uploadBaseDir, {
  maxAge: '7d',
  etag: true,
}));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/logs', logRoutes);
app.use('/api/clients', clientRoutes);
app.use('/api/zumba', zumbaRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'ok',
    app: 'Aura Fitness OS',
    usersCount: DurableStore.getUsers().length,
    logsCount: DurableStore.getLogs().length,
    timestamp: new Date().toISOString(),
  });
});

// Serve frontend build if available
let clientDistPath = path.join(process.cwd(), 'client', 'dist');
if (!fs.existsSync(clientDistPath)) {
  clientDistPath = path.join(process.cwd(), '..', 'client', 'dist');
}
if (!fs.existsSync(clientDistPath)) {
  clientDistPath = path.resolve(__dirname, '../../client/dist');
}

console.log(`📦 Serving client PWA bundle from: ${clientDistPath} (exists: ${fs.existsSync(clientDistPath)})`);

app.use(express.static(clientDistPath, {
  setHeaders: (res, filePath) => {
    // Never cache the service worker or the HTML shell — critical for new device installs
    if (
      filePath.endsWith('index.html') ||
      filePath.endsWith('sw.js') ||
      filePath.endsWith('sw.js.map') ||
      filePath.endsWith('.webmanifest')
    ) {
      res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
      res.setHeader('Pragma', 'no-cache');
      res.setHeader('Expires', '0');
    }
    // Browsers are strict about the manifest MIME type for install eligibility
    if (filePath.endsWith('.webmanifest')) {
      res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
    }
    // Ensure JS modules are served with the correct MIME type
    if (filePath.endsWith('.js')) {
      res.setHeader('Content-Type', 'application/javascript; charset=utf-8');
    }
  }
}));

app.get('*', (req, res, next) => {
  if (req.path.startsWith('/api') || req.path.startsWith('/uploads')) {
    return next();
  }
  const indexPath = path.join(clientDistPath, 'index.html');
  if (fs.existsSync(indexPath)) {
    res.setHeader('Cache-Control', 'no-cache, no-store, must-revalidate');
    return res.sendFile(indexPath);
  }
  next();
});

// Secure Global Error Handler
app.use((err: any, req: express.Request, res: express.Response, next: express.NextFunction) => {
  console.error('Unhandled Server Error:', err.stack || err.message);
  return res.status(err.status || 500).json({
    success: false,
    message: err.message || 'An internal server error occurred.',
  });
});

app.listen(PORT, () => {
  console.log(`🚀 Aura Fitness Server running on port ${PORT}`);
});

export default app;
