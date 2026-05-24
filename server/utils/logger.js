import winston from 'winston';

/**
 * Application Logger (Winston)
 *
 * Centralized logging with structured output format:
 *   [2024-01-15 10:30:45] INFO: Server started on port 4000
 *
 * In development: colorized output for quick visual scanning.
 * In production: plain text for log aggregation tools.
 *
 * The logger is a singleton — import it anywhere to get
 * the same configured instance.
 */

const { combine, timestamp, printf, colorize, errors } = winston.format;

// Custom format: [timestamp] LEVEL: message
const logFormat = printf(({ level, message, timestamp, stack }) => {
  return `[${timestamp}] ${level}: ${stack || message}`;
});

const logger = winston.createLogger({
  level: process.env.NODE_ENV === 'production' ? 'info' : 'debug',
  format: combine(
    errors({ stack: true }), // Capture stack traces from Error objects
    timestamp({ format: 'YYYY-MM-DD HH:mm:ss' })
  ),
  transports: [
    new winston.transports.Console({
      format: combine(
        // Colorize only in development for readability
        ...(process.env.NODE_ENV !== 'production' ? [colorize()] : []),
        logFormat
      ),
    }),
  ],
});

export default logger;
