require('dotenv').config();
const http = require('http');
const app = require('./src/app');
const { initSocket } = require('./src/socket');
const connectDB = require('./src/config/db');
const logger = require('./src/utils/logger');
const cron = require('node-cron');
const { autoReleasePayments } = require('./src/services/payment.service');

const PORT = process.env.PORT || 5000;

const server = http.createServer(app);
initSocket(server);

// Auto-release escrow payments daily at midnight
cron.schedule('0 0 * * *', async () => {
  logger.info('Running auto-release payment cron job');
  await autoReleasePayments();
});

const start = async () => {
  await connectDB();
  server.listen(PORT, () => {
    logger.info(`🚀 Server running on port ${PORT} [${process.env.NODE_ENV}]`);
  });
};

start();

// Graceful shutdown
process.on('SIGTERM', () => {
  logger.info('SIGTERM received. Shutting down gracefully...');
  server.close(() => {
    logger.info('Process terminated.');
    process.exit(0);
  });
});
