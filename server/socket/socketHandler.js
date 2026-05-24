import { Server } from 'socket.io';
import logger from '../utils/logger.js';

/**
 * Socket.io Handler
 *
 * Provides real-time data updates to dashboard clients via WebSocket.
 *
 * Architecture:
 *  - Every connected client joins the 'dashboard' room
 *  - A background interval emits simulated metric changes every 10 seconds
 *  - The frontend subscribes to these events for live-updating charts
 *
 * Events emitted:
 *  - 'dashboard:update': partial metric deltas + a new transaction
 *
 * In a production system, these events would be triggered by actual
 * database changes (e.g. via MongoDB Change Streams). Here we simulate
 * them for demo purposes.
 */

/**
 * Initialize Socket.io on the HTTP server.
 *
 * @param {import('http').Server} server - Node HTTP server
 * @returns {Server} Socket.io server instance
 */
export const initializeSocket = (server) => {
  const io = new Server(server, {
    cors: {
      origin: process.env.CLIENT_URL || 'http://localhost:5173',
      methods: ['GET', 'POST'],
      credentials: true,
    },
    // Ping every 25s to keep connections alive through load balancers
    pingInterval: 25000,
    pingTimeout: 10000,
  });

  // Track connected clients for logging
  let connectedClients = 0;

  io.on('connection', (socket) => {
    connectedClients++;
    logger.info(`Socket connected: ${socket.id} (${connectedClients} clients)`);

    // Every client auto-joins the dashboard room
    socket.join('dashboard');

    // Handle client-side filter changes (future use)
    socket.on('dashboard:subscribe', (filters) => {
      logger.debug(`Client ${socket.id} subscribed with filters: ${JSON.stringify(filters)}`);
    });

    socket.on('disconnect', (reason) => {
      connectedClients--;
      logger.info(`Socket disconnected: ${socket.id} - ${reason} (${connectedClients} clients)`);
    });

    socket.on('error', (error) => {
      logger.error(`Socket error for ${socket.id}: ${error.message}`);
    });
  });

  // ─── Simulated Real-Time Updates ────────────────────────
  // Emit mock dashboard updates every 10 seconds
  const categories = ['Electronics', 'Clothing', 'Food', 'Software', 'Services', 'Other'];
  const regions = ['North America', 'Europe', 'Asia Pacific', 'Latin America', 'Middle East', 'Africa'];
  const statuses = ['completed', 'completed', 'completed', 'completed', 'pending']; // 80% completed
  const paymentMethods = ['credit_card', 'debit_card', 'paypal', 'bank_transfer', 'crypto'];

  const firstNames = ['James', 'Sarah', 'Michael', 'Emma', 'David', 'Lisa', 'Robert', 'Anna', 'Carlos', 'Yuki'];
  const lastNames = ['Smith', 'Johnson', 'Williams', 'Brown', 'Jones', 'Garcia', 'Miller', 'Davis', 'Chen', 'Tanaka'];

  const updateInterval = setInterval(() => {
    // Only emit if there are connected clients
    if (connectedClients === 0) return;

    const randomAmount = Number((Math.random() * 500 + 10).toFixed(2));
    const randomCategory = categories[Math.floor(Math.random() * categories.length)];
    const randomRegion = regions[Math.floor(Math.random() * regions.length)];
    const firstName = firstNames[Math.floor(Math.random() * firstNames.length)];
    const lastName = lastNames[Math.floor(Math.random() * lastNames.length)];

    const update = {
      // Small random metric changes (deltas)
      metrics: {
        revenueChange: Number((Math.random() * 200 - 50).toFixed(2)),
        ordersChange: Math.floor(Math.random() * 3),
        activeUsersChange: Math.floor(Math.random() * 2) - Math.floor(Math.random() * 1),
      },
      // Simulated new transaction
      newTransaction: {
        id: `txn_${Date.now()}`,
        type: 'sale',
        amount: randomAmount,
        currency: 'USD',
        customer: {
          name: `${firstName} ${lastName}`,
          email: `${firstName.toLowerCase()}.${lastName.toLowerCase()}@example.com`,
          region: randomRegion,
        },
        product: `Product ${Math.floor(Math.random() * 30) + 1}`,
        category: randomCategory,
        region: randomRegion,
        status: statuses[Math.floor(Math.random() * statuses.length)],
        paymentMethod: paymentMethods[Math.floor(Math.random() * paymentMethods.length)],
        timestamp: new Date().toISOString(),
      },
      timestamp: new Date().toISOString(),
    };

    io.to('dashboard').emit('dashboard:update', update);
  }, 10000);

  // Cleanup on server shutdown
  io.on('close', () => {
    clearInterval(updateInterval);
    logger.info('Socket.io server closed');
  });

  logger.info('Socket.io initialized');
  return io;
};
