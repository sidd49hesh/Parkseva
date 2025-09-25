const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');
const rateLimit = require('express-rate-limit');
const helmet = require('helmet');

// Load environment variables
dotenv.config();

const app = express();

// Security middleware
app.use(helmet());

// Rate limiting
const limiter = rateLimit({
  windowMs: 15 * 60 * 1000, // 15 minutes
  max: 100, // limit each IP to 100 requests per windowMs
  message: 'Too many requests from this IP, please try again later.'
});
app.use(limiter);

// CORS configuration
app.use(cors({
  origin: process.env.NODE_ENV === 'production' 
    ? ['https://your-domain.com'] 
    : ['http://localhost:3000', 'http://localhost:3001'],
  credentials: true
}));

// Body parser middleware
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Static files
app.use('/uploads', express.static('uploads'));

// Basic test route
app.get('/', (req, res) => {
  res.json({ 
    message: 'ParkSeva Backend is Running!',
    version: '1.0.0',
    timestamp: new Date().toISOString(),
    availableRoutes: [
      'GET /',
      'GET /api/health',
      'GET /test',
      'Authentication: /api/auth/*',
      'Users: /api/users/*',
      'Parking: /api/parking/*',
      'Bookings: /api/bookings/*'
    ]
  });
});

// Health check endpoint
app.get('/api/health', (req, res) => {
  console.log('Health check endpoint hit!'); // Debug log
  res.status(200).json({
    status: 'OK',
    message: 'ParkSeva API is running',
    timestamp: new Date().toISOString(),
    database: mongoose.connection.readyState === 1 ? 'Connected' : 'Disconnected',
    port: process.env.PORT || 3001,
    environment: process.env.NODE_ENV,
    services: {
      authentication: 'Active',
      userManagement: 'Active',
      parkingManagement: 'Active',
      bookingSystem: 'Active'
    }
  });
});

// Simple test route
app.get('/test', (req, res) => {
  res.json({ 
    message: 'Test route working!',
    method: req.method,
    url: req.url,
    allSystems: 'Operational'
  });
});

// Import routes
const authRoutes = require('./routes/auth');
const userRoutes = require('./routes/users');
const parkingRoutes = require('./routes/parking');
const bookingRoutes = require('./routes/bookings');
const ownerPaymentRoutes = require('./routes/ownerPayments');

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/users', userRoutes);
app.use('/api/parking', parkingRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', require('./routes/payments'));
app.use('/api/webhooks', require('./routes/webhooks'));
app.use('/api/owner/payments', ownerPaymentRoutes);

// 404 handler - place this AFTER all other routes
app.use((req, res) => {
  console.log(`404 - Route not found: ${req.method} ${req.url}`); // Debug log
  res.status(404).json({
    success: false,
    message: 'Route not found',
    requestedUrl: req.url,
    method: req.method,
    availableEndpoints: {
      auth: [
        'POST /api/auth/register',
        'POST /api/auth/login',
        'GET /api/auth/me (requires token)',
        'PUT /api/auth/profile (requires token)',
        'PUT /api/auth/change-password (requires token)',
        'POST /api/auth/logout (requires token)',
        'DELETE /api/auth/delete-account (requires token)'
      ],
      users: [
        'GET /api/users (admin)',
        'GET /api/users/:id (admin)',
        'PUT /api/users/:id (admin)',
        'DELETE /api/users/:id (admin)',
        'GET /api/users/stats/overview (admin)'
      ],
      parking: [
        'GET /api/parking',
        'GET /api/parking/:id',
        'POST /api/parking (owner)',
        'PUT /api/parking/:id (owner)',
        'DELETE /api/parking/:id (owner)',
        'GET /api/parking/my/spots (owner)',
        'GET /api/parking/search'
      ],
      bookings: [
        'POST /api/bookings',
        'GET /api/bookings/my',
        'GET /api/bookings/:id',
        'PUT /api/bookings/:id',
        'DELETE /api/bookings/:id',
        'GET /api/bookings (admin)',
        'GET /api/bookings/stats/overview (admin)'
      ],
      general: [
        'GET /',
        'GET /api/health',
        'GET /test'
      ]
    }
  });
});

// Global error handler
app.use((err, req, res, next) => {
  console.error('Global error handler:', err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!',
    error: process.env.NODE_ENV === 'development' ? err.message : 'Internal server error'
  });
});

// Database connection
const connectDB = require('./config/database');
connectDB();

const PORT = process.env.PORT || 3001;

const server = app.listen(PORT, '0.0.0.0', () => {
  console.log(`🚀 ParkSeva Server running on port ${PORT}`);
  console.log(`📍 Environment: ${process.env.NODE_ENV}`);
  console.log(`🔗 Health check: http://localhost:${PORT}/api/health`);
  console.log(`🔗 Test routes: http://localhost:${PORT}/test`);
  console.log(`🔗 Root: http://localhost:${PORT}/`);
  
  console.log('\n🎯 All API Endpoints Ready:');
  console.log('🔐 Authentication: /api/auth/*');
  console.log('👥 Users: /api/users/*');
  console.log('🚗 Parking: /api/parking/*');
  console.log('📅 Bookings: /api/bookings/*');
  
  console.log('\n📋 ParkSeva Backend Fully Operational! 🚀\n');
});

// Handle server errors
server.on('error', (err) => {
  if (err.code === 'EADDRINUSE') {
    console.error(`❌ Port ${PORT} is already in use`);
    process.exit(1);
  } else {
    console.error('❌ Server error:', err);
  }
});

// Graceful shutdown
process.on('SIGTERM', () => {
  console.log('SIGTERM received');
  server.close(() => {
    console.log('Process terminated');
  });
});

process.on('SIGINT', () => {
  console.log('\nSIGINT received');
  server.close(() => {
    console.log('Process terminated');
  });
});

console.log('✅ ParkSeva Complete Backend System Ready!');