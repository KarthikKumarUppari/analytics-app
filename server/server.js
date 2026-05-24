import 'dotenv/config';
import express from 'express';
import { createServer } from 'http';
import helmet from 'helmet';
import cors from 'cors';

import connectDB from './config/db.js';
import logger from './utils/logger.js';
import { generalLimiter } from './middleware/rateLimiter.js';
import errorHandler from './middleware/errorHandler.js';
import { initializeSocket } from './socket/socketHandler.js';

// Route imports
import authRoutes from './routes/auth.js';
import analyticsRoutes from './routes/analytics.js';
import usersRoutes from './routes/users.js';
import reportsRoutes from './routes/reports.js';

/**
 * Server Entry Point
 *
 * Bootstraps the Express application with:
 *  1. Security middleware (Helmet, CORS, rate limiting)
 *  2. MongoDB connection
 *  3. API routes
 *  4. Socket.io for real-time updates
 *  5. Global error handling
 *  6. Graceful shutdown
 *
 * The HTTP server is shared between Express and Socket.io
 * so both HTTP and WebSocket traffic go through the same port.
 */

const app = express();
const PORT = process.env.PORT || 4000;

// ─── Security Middleware ──────────────────────────────────────

// Helmet sets various HTTP headers to protect against well-known attacks
app.use(helmet());

// CORS: allow the frontend origin with credentials (cookies, auth headers)
app.use(cors({
  origin: process.env.CLIENT_URL || 'http://localhost:5173',
  credentials: true,
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'PATCH'],
  allowedHeaders: ['Content-Type', 'Authorization'],
}));

// ─── Body Parsing ─────────────────────────────────────────────

app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// ─── Rate Limiting ────────────────────────────────────────────

app.use(generalLimiter);

// ─── Health Check ─────────────────────────────────────────────
// Simple endpoint for load balancers and uptime monitors

app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'Analytics API is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime(),
  });
});

// ─── API Routes ───────────────────────────────────────────────

app.use('/api/auth', authRoutes);
app.use('/api/analytics', analyticsRoutes);
app.use('/api/users', usersRoutes);
app.use('/api/reports', reportsRoutes);

// ─── 404 Handler ──────────────────────────────────────────────

app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: `Route not found: ${req.method} ${req.originalUrl}`,
  });
});

// ─── Global Error Handler ─────────────────────────────────────
// Must be registered AFTER all routes

app.use(errorHandler);

// ─── Server Startup ───────────────────────────────────────────

const startServer = async () => {
  try {
    // Connect to MongoDB before accepting requests
    await connectDB();

    // Create HTTP server (shared with Socket.io)
    const server = createServer(app);

    // Initialize Socket.io
    const io = initializeSocket(server);

    // Make io accessible to routes/controllers if needed
    app.set('io', io);

    server.listen(PORT, () => {
      logger.info('═══════════════════════════════════════════════');
      logger.info(`  Analytics API Server`);
      logger.info(`  Port:    ${PORT}`);
      logger.info(`  Mode:    ${process.env.NODE_ENV || 'development'}`);
      logger.info(`  Client:  ${process.env.CLIENT_URL || 'http://localhost:5173'}`);
      logger.info('═══════════════════════════════════════════════');
    });

    // ─── Graceful Shutdown ────────────────────────────────────

    const gracefulShutdown = async (signal) => {
      logger.info(`\n${signal} received. Starting graceful shutdown...`);

      // Stop accepting new connections
      server.close(() => {
        logger.info('HTTP server closed');
      });

      // Close Socket.io connections
      io.close(() => {
        logger.info('Socket.io connections closed');
      });

      // Close MongoDB connection
      try {
        await import('mongoose').then((m) => m.default.connection.close());
        logger.info('MongoDB connection closed');
      } catch (err) {
        logger.error(`Error closing MongoDB: ${err.message}`);
      }

      logger.info('Graceful shutdown complete. Goodbye!');
      process.exit(0);
    };

    // Listen for termination signals
    process.on('SIGTERM', () => gracefulShutdown('SIGTERM'));
    process.on('SIGINT', () => gracefulShutdown('SIGINT'));

    // Handle unhandled promise rejections
    process.on('unhandledRejection', (reason, promise) => {
      logger.error('Unhandled Rejection:', reason);
    });

    // Handle uncaught exceptions
    process.on('uncaughtException', (error) => {
      logger.error('Uncaught Exception:', error);
      process.exit(1);
    });

  } catch (error) {
    logger.error(`Failed to start server: ${error.message}`);
    process.exit(1);
  }
};

startServer();
