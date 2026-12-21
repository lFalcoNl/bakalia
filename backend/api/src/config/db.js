const mongoose = require('mongoose');

// One connection per process. On Vercel a warm function reuses it between
// requests. Resolves to true when connected, false when the attempt failed.
let connecting = null;

const connectDB = () => {
  if (mongoose.connection.readyState === 1) return Promise.resolve(true);
  if (!connecting) {
    console.log('Connecting to MongoDB...');
    connecting = mongoose
      .connect(process.env.MONGO_URI, { serverSelectionTimeoutMS: 8000 })
      .then(() => { console.log('MongoDB connected'); return true; })
      .catch(err => {
        console.error('MongoDB connection error:', err.message);
        connecting = null;
        // A long-running server stops so the host restarts it; a serverless
        // function must stay up and try again on the next request.
        if (!process.env.VERCEL) process.exit(1);
        return false;
      });
  }
  return connecting;
};

module.exports = connectDB;
