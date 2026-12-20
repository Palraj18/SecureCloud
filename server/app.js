const cors = require('cors');
const express = require('express');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');
const session = require('express-session');
const MongoStore = require('connect-mongo').default;

const adminRoutes = require('./routes/admin-routes');
const authRoutes = require('./routes/auth-routes');
const fileRoutes = require('./routes/file-routes');
const { safeErrorDetails } = require('./utils/safe-diagnostics');

const app = express();

app.use(helmet());
app.use(cors({ origin: process.env.CLIENT_ORIGIN || true, credentials: true }));
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(rateLimit({ windowMs: 15 * 60 * 1000, limit: 100 }));
app.use(session({
  name: 'securecloud.sid',
  secret: process.env.SESSION_SECRET,
  resave: false,
  saveUninitialized: false,
  store: MongoStore.create({
    mongoUrl: process.env.MONGODB_URI,
    collectionName: 'sessions'
  }),
  cookie: {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: 1000 * 60 * 60 * 24
  }
}));

app.get('/api/health', (request, response) => {
  response.status(200).json({
    status: 'ok',
    service: 'SecureCloud API'
  });
});

app.use('/api/auth', authRoutes);
app.use('/api/files', fileRoutes);
app.use('/api/admin', adminRoutes);

app.use((error, request, response, next) => {
  console.error('Request diagnostic', error.diagnostic || safeErrorDetails(error, 'request', 'Request failed'));
  response.status(500).json({ error: 'An unexpected server error occurred' });
});

module.exports = app;