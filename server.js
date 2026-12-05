require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');

const app = express();
app.use(express.json());

let dbError = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return; // already connected
  try {
    await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 8000,
    });
    dbError = null;
    console.log('MongoDB connected');
  } catch (err) {
    dbError = err.message;
    console.error('MongoDB error:', err.message);
    throw err;
  }
}

// These two routes work even if the database is down
app.get('/', (req, res) => res.json({ message: 'Blog API is running' }));

app.get('/health', (req, res) => {
  res.json({
    dbState: mongoose.connection.readyState, // 1 = connected
    hasMongoUri: !!process.env.MONGO_URI,
    hasJwtSecret: !!process.env.JWT_SECRET,
    dbError,
  });
});

// Make sure the database is connected before any other route runs
app.use(async (req, res, next) => {
  try {
    await connectDB();
    next();
  } catch (err) {
    res.status(500).json({ message: 'Database connection failed', error: err.message });
  }
});

app.use('/auth', require('./routes/auth'));
app.use('/posts', require('./routes/posts'));

// Only listen when running locally (Vercel handles this itself)
if (require.main === module) {
  const PORT = process.env.PORT || 3000;
  app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
}

module.exports = app;