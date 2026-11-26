import mongoose from "mongoose";

const globalCache = globalThis;

if (!globalCache.mongooseCache) {
  globalCache.mongooseCache = { conn: null, promise: null };
}

export default async function connectDB() {
  const cache = globalCache.mongooseCache;
  if (cache.conn) return cache.conn;
  if (!cache.promise) {
    const uri = process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/finance";
    cache.promise = mongoose.connect(uri, { bufferCommands: false }).then((connection) => connection);
  }
  try {
    cache.conn = await cache.promise;
    return cache.conn;
  } catch (error) {
    cache.promise = null;
    throw error;
  }
}
