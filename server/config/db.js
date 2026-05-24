import mongoose from 'mongoose';
import logger from '../utils/logger.js';

/**
 * MongoDB Connection Manager
 *
 * Establishes a connection to MongoDB using Mongoose.
 * Registers event listeners for connection lifecycle events
 * (connected, error, disconnected) so we have visibility into
 * database health throughout the application's lifetime.
 *
 * Mongoose 8 uses the new MongoDB driver connection string parser
 * by default, so no legacy options are needed.
 */
const connectDB = async () => {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);

    logger.info(`MongoDB connected: ${conn.connection.host}/${conn.connection.name}`);

    // Connection lifecycle event listeners
    mongoose.connection.on('error', (err) => {
      logger.error(`MongoDB connection error: ${err.message}`);
    });

    mongoose.connection.on('disconnected', () => {
      logger.warn('MongoDB disconnected. Attempting to reconnect...');
    });

    mongoose.connection.on('reconnected', () => {
      logger.info('MongoDB reconnected successfully');
    });

    return conn;
  } catch (error) {
    logger.error(`MongoDB connection failed: ${error.message}`);
    // Exit with failure code — the app cannot function without a database
    process.exit(1);
  }
};

export default connectDB;
