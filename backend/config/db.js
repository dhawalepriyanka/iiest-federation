const mongoose = require('mongoose');

/**
 * Establishes a connection to MongoDB using the configured URI.
 * Throws an error if the URI is missing or connection fails so callers can handle startup cleanly.
 */
async function connectDB(uri = process.env.MONGODB_URI) {
  if (!uri) {
    throw new Error('MONGODB_URI environment variable is not defined.');
  }

  mongoose.set('strictQuery', true);

  const connection = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 5000,
  });

  return connection;
}

/**
 * Closes the active Mongoose connection gracefully.
 */
async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

/**
 * Returns true when Mongoose has an active MongoDB connection.
 */
function isDatabaseConnected() {
  return mongoose.connection.readyState === 1;
}

module.exports = {
  connectDB,
  disconnectDB,
  isDatabaseConnected,
};
