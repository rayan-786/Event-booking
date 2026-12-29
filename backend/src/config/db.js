const mongoose = require('mongoose');

let cached = global.__mongooseCache;
if (!cached) {
  cached = { conn: null, promise: null };
  global.__mongooseCache = cached;
}

const connectDB = async (mongoUri) => {
  mongoose.set('strictQuery', true);

  if (cached.conn && mongoose.connection.readyState === 1) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose
      .connect(mongoUri, {
        bufferCommands: false,
        serverSelectionTimeoutMS: 8000,
      })
      .then((conn) => conn)
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }

  cached.conn = await cached.promise;
  return cached.conn;
};

const disconnectDB = async () => {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.disconnect();
  }
  cached.conn = null;
  cached.promise = null;
};

module.exports = { connectDB, disconnectDB };
