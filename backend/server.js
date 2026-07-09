require('express-async-errors');
const express = require('express');
const cors = require('cors');
const helmet = require('helmet');
const morgan = require('morgan');

const connectDB = require('./src/config/db');
const { PORT } = require('./src/config/env');
const errorHandler = require('./src/middleware/errorHandler');
const logger = require('./src/utils/logger');

// Routes
const authRoutes = require('./src/routes/auth');
const callRoutes = require('./src/routes/calls');
const uploadRoutes = require('./src/routes/upload');
const dashboardRoutes = require('./src/routes/dashboard');
const contestRoutes = require('./src/routes/contest');
const advisorRoutes = require('./src/routes/advisors');
const teamRoutes = require('./src/routes/teams');

const app = express();

// Security & logging
app.use(helmet());
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(morgan('dev'));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true }));

// Health check
app.get('/health', (req, res) => res.json({ status: 'ok', timestamp: new Date().toISOString() }));

// API Routes
app.use('/api/auth', authRoutes);
app.use('/api/calls', callRoutes);
app.use('/api/upload', uploadRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api/contest', contestRoutes);
app.use('/api/advisors', advisorRoutes);
app.use('/api/teams', teamRoutes);

// Error handler (must be last)
app.use(errorHandler);

const start = async () => {
  await connectDB();
  app.listen(PORT, () => {
    logger.info(`🚀 FitNova API running on port ${PORT}`);
  });
};

start();
