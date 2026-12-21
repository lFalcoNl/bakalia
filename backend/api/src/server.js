// api/server.js
require('dotenv').config();
const express = require('express');
const mongoose = require('mongoose');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const connectDB = require('./config/db');

// Strip $-operators (e.g. {"$regex": ...}) from every query filter, so request
// data can never turn into a MongoDB query operator.
mongoose.set('sanitizeFilter', true);

const app = express();
app.disable('x-powered-by');
// Standard security headers. The API is called from the Vercel site, so its
// responses must stay readable cross-origin.
app.use(helmet({ crossOriginResourcePolicy: { policy: 'cross-origin' } }));
// Render puts one proxy in front of the app; needed so rate limits see the real client IP.
app.set('trust proxy', 1);

// Whitelist of allowed origins
const allowed = new Set([
  process.env.FRONTEND_URL,     // e.g. "https://bakalia.vercel.app"
  'http://localhost:5173'
]);

// Manual CORS middleware
app.use((req, res, next) => {
  const origin = req.headers.origin;
  // Allow if no origin (curl, Postman) or origin is whitelisted
  if (!origin || allowed.has(origin)) {
    // echo the origin back (or ‘*’ if you prefer)
    res.header('Access-Control-Allow-Origin', origin || '*');
    res.header('Access-Control-Allow-Credentials', 'true');
  }
  // Always set these
  res.header(
    'Access-Control-Allow-Methods',
    'GET,HEAD,PUT,PATCH,POST,DELETE,OPTIONS'
  );
  res.header(
    'Access-Control-Allow-Headers',
    'Content-Type, Authorization'
  );

  // Preflight
  if (req.method === 'OPTIONS') {
    return res.sendStatus(204);
  }
  next();
});

// Body parsing & DB. Product images are multipart and bypass these parsers
// (handled by Busboy with its own size limit), so JSON/form bodies stay small.
app.use(express.json({ limit: '100kb' }));
app.use(express.urlencoded({ limit: '100kb', extended: false }));
connectDB();
// Requests wait for the database; if it cannot be reached, answer at once with
// a clear message instead of letting every query time out. The health checks
// (/ and /api) do not need the database.
app.use((req, res, next) => {
  if (req.path === '/' || req.path === '/api') return next();
  connectDB()
    .then(ok => ok ? next() : res.status(503).json({ msg: 'База даних тимчасово недоступна. Спробуйте за хвилину.' }))
    .catch(next);
});

// Rate limits against password guessing and mass sign-ups / reset spam.
const limitMsg = { message: 'Забагато спроб. Спробуйте пізніше.' };
const limiter = (windowMin, limit, extra = {}) => rateLimit({
  windowMs: windowMin * 60 * 1000, limit, standardHeaders: 'draft-7', legacyHeaders: false, message: limitMsg, ...extra
});
// Login: 10 failed attempts per 15 min per IP (successful logins don't count).
app.post('/api/auth/login', limiter(15, 10, { skipSuccessfulRequests: true }));
app.post('/api/auth/forgot-password', limiter(60, 5));
app.post('/api/auth/register', limiter(60, 5));


// Health‐check
app.get('/', (_req, res) => res.send('works'))
app.get('/api', (_req, res) => res.send('API listening'))

app.use('/api/auth', require('./routes/auth'))
app.use('/api/products', require('./routes/products'))
app.use('/api/orders', require('./routes/orders'))
app.use('/api/users', require('./routes/users'))
//create backup
app.use('/api/backup', require('./routes/backup'))

// Error handler
app.use((err, _req, res, _next) => {
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ msg: 'Запит завеликий' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ msg: 'Невірний формат запиту' });
  }
  if (err.code === 11000) {
    const field = Object.keys(err.keyPattern)[0];
    return res.status(400).json({ msg: `"${field}" must be unique` });
  }
  console.error(err);
  res.status(500).json({ msg: 'Internal server error' });
});

// Safety net: log instead of letting one failed promise take the whole server down.
process.on('unhandledRejection', err => {
  console.error('Unhandled promise rejection:', err);
});

module.exports = app;

