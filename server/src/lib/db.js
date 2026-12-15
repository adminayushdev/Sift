import mongoose from 'mongoose';
import { getEnv } from './env.js';

// Cache the connection across serverless calls so connections are not exhausted.
let cached = globalThis.__siftMongoose;
if (!cached) {
  cached = globalThis.__siftMongoose = { promise: null };
}

export async function connectDb() {
  if (mongoose.connection.readyState === 1) {
    return mongoose.connection;
  }
  if (!cached.promise) {
    cached.promise = mongoose
      .connect(getEnv('MONGODB_URI'), { bufferCommands: false })
      .catch((err) => {
        cached.promise = null;
        throw err;
      });
  }
  return cached.promise;
}
