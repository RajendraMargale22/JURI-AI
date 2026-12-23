import 'dotenv/config';
import mongoose from 'mongoose';
import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import compression from 'compression';
import cookieParser from 'cookie-parser';
import rateLimit from 'express-rate-limit';
import connectDB from './config/database';
import authRoutes from './routes/auth';
import adminRoutes from './routes/admin';
import chatRoutes from './routes/chat';
import templateRoutes from './routes/templates';
// import userRoutes from './routes/users';
import lawyerRoutes from './routes/lawyers';
import contractReviewRoutes from './routes/contractReview';
import consultationRoutes from './routes/consultations';
// import documentRoutes from './routes/documents';
// import analyticsRoutes from './routes/analytics';
import { errorHandler } from './middleware/errorHandler';
import { attachRequestContext } from './middleware/requestContext';
import { responseEnvelope } from './middleware/responseEnvelope';

const app = express();
if (process.env.NODE_ENV === 'production' && !process.env.MONGODB_URI) {
  throw new Error('Configure MONGODB_URI');
}
if (process.env.NODE_ENV === 'production' && (process.env.JWT_SECRET?.length ?? 0) < 32) {
  throw new Error('Configure JWT_SECRET with at least 32 characters');
}

const normalizeOrigin = (value: string) => {
  try {
    const url = new URL(value);
    return ['https:', 'http:'].includes(url.protocol) ? url.origin : undefined;
  } catch {
    return undefined;
  }
};

const envOrigins = (process.env.CORS_ORIGINS || '')
  .split(',')
  .map((origin) => origin.trim())
  .filter(Boolean);

const primaryClientOrigin =
  process.env.CLIENT_URL ||
  process.env.FRONTEND_URL ||
  (process.env.NODE_ENV === 'production' ? '' : 'http://localhost:3000');

const allowedOrigins = Array.from(
  new Set(
    [
      ...(process.env.NODE_ENV === 'production' ? [] : [
        'http://localhost:3000', 'http://localhost:3001', 'http://127.0.0.1:3000'
      ]),
      primaryClientOrigin,
      process.env.FRONTEND_URL || '',
      ...envOrigins,
    ].map(normalizeOrigin).filter(Boolean)
  )
);

const isAllowedOrigin = (originToTest: string) => {
  return allowedOrigins.includes(normalizeOrigin(originToTest));
};

const isUnsafeMethod = (method: string) => ['POST', 'PUT', 'PATCH', 'DELETE'].includes(method.toUpperCase());

const csrfOriginGuard: express.RequestHandler = (req, res, next) => {
  if (!isUnsafeMethod(req.method)) {
    return next();
  }

  const origin = req.headers.origin;
  const referer = req.headers.referer;

  const browserOrigin = origin ?? referer;
  const validOrigin = browserOrigin && isAllowedOrigin(browserOrigin);
  const bearerOnly = !browserOrigin && !req.cookies?.token &&
    /^Bearer \S+$/i.test(req.header('Authorization') || '');

  if (!validOrigin && !bearerOnly) {
    return res.status(403).json({ 
      success: false,
      message: 'CSRF validation failed: Origin or Referer not allowed'
    });
  }

  return next();
};

// Rate limiting (more lenient for development)
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  skip: req => req.method === 'OPTIONS' || req.path === '/api/health',
  max: process.env.NODE_ENV === 'production' ? 100 : 1000, // 1000 for dev, 100 for production
  message: { success: false, message: 'Too many requests. Please try again later.' },
  standardHeaders: true,
  legacyHeaders: false,
});

// Middleware
app.use(helmet({
  crossOriginResourcePolicy: { policy: "cross-origin" },
  crossOriginOpenerPolicy: false
}));
app.use(compression());
app.use(limiter);
app.use(morgan(':method :status :response-time ms :res[x-request-id]'));
app.use(attachRequestContext);
app.use(responseEnvelope);

// CORS configuration - must be before routes
app.use(cors({
  origin: (origin, callback) => {
    // Allow server-to-server calls and health checks with no Origin header
    if (!origin) {
      return callback(null, true);
    }

    const normalized = normalizeOrigin(origin);
    if (normalized && isAllowedOrigin(normalized)) {
      return callback(null, true);
    }

    return callback(Object.assign(new Error('Origin not allowed'), { code: 'CORS_DENIED' }));
  },
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH', 'OPTIONS'],
  allowedHeaders: ['Content-Type', 'Authorization', 'X-Requested-With'],
  exposedHeaders: ['Content-Disposition']
}));
app.use(cookieParser());
app.use(csrfOriginGuard);
app.use('/api', (req, res, next) => {
  if (mongoose.connection.readyState !== 1) {
    if (req.path === '/auth/logout') res.clearCookie('token');
    res.set('Retry-After', '5');
    return res.status(503).json({ message: 'Database is not ready. Please try again in a few seconds.' });
  }
  next();
});
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Routes mapped for regular access
app.use('/api/auth', (_req, res, next) => {
  res.set('Cache-Control', 'no-store');
  next();
}, authRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/chat', chatRoutes);
app.use('/api/templates', templateRoutes);
app.use('/api/lawyers', lawyerRoutes);
app.use('/api/contract-review', contractReviewRoutes);
app.use('/api/consultations', consultationRoutes);

// All routes are served under /api/ prefix

// Health check
app.get('/api/health', (req, res) => {
  return res.status(200).json({
    status: 'OK', 
    timestamp: new Date().toISOString(),
    environment: process.env.NODE_ENV || 'development'
  });
});

// 404 handler - must come before error handler
app.use((req, res, _next) => {
  res.status(404).json({ message: 'Route not found' });
});

// Error handling
app.use(errorHandler);

if (require.main === module) {
  const port = Number(process.env.PORT || 5000);
  const connect = async () => {
    try {
      await connectDB();
      console.log('MongoDB connected');
    } catch {
      // Mongoose only reconnects automatically after the first successful connection.
      console.error('Database unavailable. Retrying in 5 seconds.');
      setTimeout(connect, 5000).unref();
    }
  };
  mongoose.connection.on('error', () => console.error('Database connection error'));
  app.listen(port, process.env.HOST || '0.0.0.0', () => {
    console.log(`Server listening on port ${port}`);
    void connect();
  });
}


export default app;
