require('dotenv').config();

const createApp = require('./app');
const { connectDB, disconnectDB } = require('./config/db');

const PORT = Number.parseInt(process.env.PORT, 10) || 5000;

async function startServer() {
  try {
    await connectDB();
    console.log('Connected to MongoDB successfully.');

    const app = createApp();
    const server = app.listen(PORT, () => {
      console.log(`IIEST Federation Task API listening on port ${PORT}`);
    });

    const shutdown = async (signal) => {
      console.log(`Received ${signal}. Closing server and database connection...`);
      server.close(async () => {
        await disconnectDB();
        process.exit(0);
      });
    };

    process.on('SIGINT', () => shutdown('SIGINT'));
    process.on('SIGTERM', () => shutdown('SIGTERM'));
  } catch (error) {
    console.error('Failed to start server:', error.message);
    process.exit(1);
  }
}

startServer();
