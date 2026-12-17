const mongoose = require('mongoose');
const config = require('./env');

/**
 * Connect to MongoDB using Mongoose with clean connection logging.
 * Supports passing an override URI (used in tests or custom scripts).
 */
async function connectDB(uri = config.mongodbUri) {
  if (!uri) {
    throw new Error('MONGODB_URI is not configured. Set MONGODB_URI in backend/.env.');
  }

  mongoose.set('strictQuery', true);

  const conn = await mongoose.connect(uri, {
    serverSelectionTimeoutMS: 8000
  });

  return conn;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
}

module.exports = { connectDB, disconnectDB };
