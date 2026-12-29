const mongoose = require('mongoose');

const connectDB = async (mongoUri) => {
  mongoose.set('strictQuery', true);
  const conn = await mongoose.connect(mongoUri);
  return conn;
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
};

module.exports = { connectDB, disconnectDB };
