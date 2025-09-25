// routes/parking.js - Enhanced with image upload routes
const express = require('express');
const { protect, isOwner, optionalAuth } = require('../middleware/auth');
const { upload } = require('../config/cloudinary');
const {
  createParkingSpot,
  getAllParkingSpots,
  getParkingSpot,
  addImages,
  deleteImageFromSpot,
  setMainImage,
  getMyParkingSpots
} = require('../controllers/parkingController');

const router = express.Router();

// Public routes
router.get('/', optionalAuth, getAllParkingSpots);
router.get('/search', optionalAuth, getAllParkingSpots); // Alias for search
router.get('/spots/:id', optionalAuth, getParkingSpot);

// Test route without authentication (for debugging)
router.post('/test-create', (req, res) => {
  console.log('Test create route hit');
  console.log('Headers:', req.headers);
  console.log('Body:', req.body);
  console.log('Files:', req.files);
  res.json({
    success: true,
    message: 'Test route working',
    receivedData: {
      body: req.body,
      files: req.files ? req.files.length : 0
    }
  });
});

// Protected routes - require authentication
router.use(protect);

// Test authenticated route
router.post('/test-auth', (req, res) => {
  console.log('Test auth route hit');
  console.log('User:', req.user);
  res.json({
    success: true,
    message: 'Authentication working',
    user: {
      id: req.user.id,
      name: req.user.name,
      role: req.user.role
    }
  });
});

// Owner routes - require owner role
router.post('/', isOwner, upload.array('images', 8), createParkingSpot);
router.get('/my/spots', isOwner, getMyParkingSpots);

// Image management routes
router.post('/spots/:id/images', isOwner, upload.array('images', 8), addImages);
router.delete('/spots/:id/images/:imageId', isOwner, deleteImageFromSpot);
router.put('/spots/:id/images/:imageId/main', isOwner, setMainImage);

// Additional owner management routes
router.put('/spots/:id', isOwner, (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Update parking spot endpoint - Coming soon!'
  });
});

router.delete('/spots/:id', isOwner, (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Delete parking spot endpoint - Coming soon!'
  });
});

// Analytics routes for owners
router.get('/spots/:id/analytics', isOwner, (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Parking spot analytics endpoint - Coming soon!'
  });
});

router.get('/my/analytics', isOwner, (req, res) => {
  res.status(501).json({
    success: false,
    message: 'Owner analytics dashboard - Coming soon!'
  });
});
// Add this test route to your routes/parking.js file (temporary for testing)

// Test image upload route
router.post('/test-upload', protect, upload.single('image'), (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({
        success: false,
        message: 'No image uploaded'
      });
    }

    res.json({
      success: true,
      message: 'Image uploaded successfully to Cloudinary!',
      data: {
        url: req.file.path,
        publicId: req.file.filename,
        originalName: req.file.originalname
      }
    });
  } catch (error) {
    console.error('Upload test error:', error);
    res.status(500).json({
      success: false,
      message: 'Upload test failed',
      error: error.message
    });
  }
});
module.exports = router;