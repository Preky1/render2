const express = require('express');
const cors = require('cors');
require('dotenv').config();

const authRoutes = require('./routes/authRoutes');
const studentRoutes = require('./routes/studentRoutes');
const paymentRoutes = require('./routes/paymentRoutes');
const dashboardRoutes = require('./routes/dashboardRoutes');
const studentPortalRoutes = require('./routes/studentPortalRoutes');
const userRoutes         = require('./routes/userRoutes');
const feeRoutes          = require('./routes/feeRoutes');
const academicRoutes     = require('./routes/academicRoutes');
const reportRoutes       = require('./routes/reportRoutes');
const announcementRoutes = require('./routes/announcementRoutes');
const contentRoutes      = require('./routes/contentRoutes');
const courseRoutes       = require('./routes/courseRoutes');
const enrollmentRoutes   = require('./routes/enrollmentRoutes');
const staffRoutes        = require('./routes/staffRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// CORS: allow the configured frontend(s) plus any *.vercel.app preview
// domain, so the first deploy works before FRONTEND_URL is set.
// Set STRICT_CORS=true to allow only FRONTEND_URL.
const allowedOrigins = (process.env.FRONTEND_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

const strict = process.env.STRICT_CORS === 'true';

function isAllowed(origin) {
  if (!origin) return true; // curl / same-origin tools
  if (allowedOrigins.includes(origin)) return true;
  if (!strict && /^https:\/\/[a-z0-9-]+\.vercel\.app$/i.test(origin)) return true;
  return false;
}

const corsOptions = {
  origin(origin, callback) {
    callback(null, isAllowed(origin));
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE'],
  credentials: true,
};

app.use(cors(corsOptions));
app.use(express.json());

// Health check
app.get('/api/health', (req, res) => res.json({ status: 'ok' }));

app.use('/api/auth', authRoutes);
app.use('/api/students', studentRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/student', studentPortalRoutes); // Student self-service portal
app.use('/api/users',         userRoutes);
app.use('/api/fees',          feeRoutes);
app.use('/api/academic',      academicRoutes);
app.use('/api/reports',       reportRoutes);
app.use('/api/announcements', announcementRoutes);
app.use('/api/content',       contentRoutes);
app.use('/api/courses',       courseRoutes);
app.use('/api/enrollments',   enrollmentRoutes);
app.use('/api/staff',         staffRoutes);

// 404
app.use((req, res) => res.status(404).json({ message: 'Route not found' }));

// Error handler
app.use((err, req, res, next) => {
  console.error('[server] Unhandled error:', err);
  res.status(500).json({ message: 'Server error' });
});

app.listen(PORT, () => {
  console.log(`Student Tax MIS API running on port ${PORT}`);
});
