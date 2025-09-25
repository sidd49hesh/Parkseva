// app.js (Add this to your existing app.js)

// Import the new parking routes (add this with your other imports)
const parkingRoutes = require('./routes/parking');

// Add this line with your other route middlewares
app.use('/api/parking', parkingRoutes);

/* 
Your complete app.js should look like this:
*/

const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');
const dotenv = require('dotenv');

// Load environment variables
dotenv.config();

const app = express();

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// Import routes
const authRoutes = require('./routes/auth');
const parkingRoutes = require('./routes/parking'); // New parking routes
const adminCommissionRoutes = require('./routes/adminCommissions');
const ownerPaymentRoutes = require('./routes/ownerPayments');

// Connect to MongoDB
mongoose.connect(process.env.MONGODB_URI)
  .then(() => console.log('✅ MongoDB Connected'))
  .catch(err => console.error('❌ MongoDB Connection Error:', err));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/parking', parkingRoutes); // New parking routes
app.use('/api/admin/commissions', adminCommissionRoutes);
app.use('/api/owner/payments', ownerPaymentRoutes);

// Basic route
app.get('/', (req, res) => {
  res.json({ 
    message: 'ParkSeva API is running!',
    version: '1.0.0',
    endpoints: {
      auth: '/api/auth',
      parking: '/api/parking'
    }
  });
});

// Error handling middleware
app.use((err, req, res, next) => {
  console.error(err.stack);
  res.status(500).json({
    success: false,
    message: 'Something went wrong!'
  });
});

// 404 handler
app.use('*', (req, res) => {
  res.status(404).json({
    success: false,
    message: 'Route not found'
  });
});

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => {
  console.log(`🚀 Server running on port ${PORT}`);
  console.log(`📋 API Documentation:`);
  console.log(`   Auth: http://localhost:${PORT}/api/auth`);
  console.log(`   Parking: http://localhost:${PORT}/api/parking`);
});