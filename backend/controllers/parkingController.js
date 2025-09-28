// controllers/parkingController.js - Enhanced with image upload support
const ParkingSpot = require('../models/ParkingSpot');
const User = require('../models/User');
const { validationResult } = require('express-validator');
const { deleteImage, deleteMultipleImages } = require('../config/cloudinary');

// @desc    Create new parking spot with images
// @route   POST /api/parking/create
// @access  Private (Owner only)
const createParkingSpot = async (req, res) => {
  try {
    console.log('Creating parking spot - req.body:', req.body);
    console.log('Creating parking spot - req.files:', req.files);

    // Parse JSON fields that come as strings from FormData
    let location, spotDetails, pricing, availability, amenities, contact, instructions;

    try {
      location = typeof req.body.location === 'string' ? JSON.parse(req.body.location) : req.body.location;
      spotDetails = typeof req.body.spotDetails === 'string' ? JSON.parse(req.body.spotDetails) : req.body.spotDetails;
      pricing = typeof req.body.pricing === 'string' ? JSON.parse(req.body.pricing) : req.body.pricing;
      availability = typeof req.body.availability === 'string' ? JSON.parse(req.body.availability) : req.body.availability;
      amenities = typeof req.body.amenities === 'string' ? JSON.parse(req.body.amenities) : req.body.amenities;
      contact = typeof req.body.contact === 'string' ? JSON.parse(req.body.contact) : req.body.contact;
      instructions = typeof req.body.instructions === 'string' ? JSON.parse(req.body.instructions) : req.body.instructions;
    } catch (parseError) {
      console.error('JSON parsing error:', parseError);
      return res.status(400).json({
        success: false,
        message: 'Invalid JSON data in request',
        error: parseError.message
      });
    }

    const {
      title,
      description
    } = req.body;

    // Process uploaded images
    const images = [];
    if (req.files && req.files.length > 0) {
      req.files.forEach((file, index) => {
        images.push({
          url: file.path,
          publicId: file.filename,
          isMain: index === 0, // First image is main image
          uploadedAt: new Date()
        });
      });
    }

    // Create parking spot with enhanced data structure
    // Validate required fields before processing
    if (!title || !description) {
      return res.status(400).json({
        success: false,
        message: 'Title and description are required'
      });
    }

    if (!location?.address || !location?.city || !location?.pincode) {
      return res.status(400).json({
        success: false,
        message: 'Complete location details (address, city, pincode) are required'
      });
    }

    // Validate pincode format (6 digits)
    if (!/^\d{6}$/.test(location.pincode)) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a valid 6-digit pincode'
      });
    }

    // Validate coordinates
    if (!location?.coordinates?.latitude || !location?.coordinates?.longitude) {
      return res.status(400).json({
        success: false,
        message: 'Location coordinates are required'
      });
    }

    const lat = parseFloat(location.coordinates.latitude);
    const lng = parseFloat(location.coordinates.longitude);

    if (isNaN(lat) || isNaN(lng) || lat < -90 || lat > 90 || lng < -180 || lng > 180) {
      return res.status(400).json({
        success: false,
        message: 'Please provide valid latitude and longitude coordinates'
      });
    }

    // Create simplified parking spot data
    const parkingSpotData = {
      title,
      description,
      owner: req.user.id,
      location: {
        address: location.address,
        city: location.city,
        state: location.state || 'Maharashtra',
        pincode: location.pincode,
        coordinates: {
          latitude: lat,
          longitude: lng
        }
      },
      spotDetails: {
        type: spotDetails?.type || 'car',
        totalSpots: spotDetails?.totalSpots ? parseInt(spotDetails.totalSpots) : 1,
        spotSize: spotDetails?.spotSize || 'standard',
        surfaceType: spotDetails?.surfaceType || 'paved',
        accessType: spotDetails?.accessType || 'ground-level'
      },
      pricing: {
        hourly: pricing?.hourly ? parseFloat(pricing.hourly) : 10,
        daily: pricing?.daily ? parseFloat(pricing.daily) : pricing?.hourly ? parseFloat(pricing.hourly) * 8 : 100,
        weekly: pricing?.weekly ? parseFloat(pricing.weekly) : undefined,
        monthly: pricing?.monthly ? parseFloat(pricing.monthly) : undefined
      },
      availability: {
        isActive: true,
        schedule: availability?.schedule || {
          monday: { start: '00:00', end: '23:59', available: true },
          tuesday: { start: '00:00', end: '23:59', available: true },
          wednesday: { start: '00:00', end: '23:59', available: true },
          thursday: { start: '00:00', end: '23:59', available: true },
          friday: { start: '00:00', end: '23:59', available: true },
          saturday: { start: '00:00', end: '23:59', available: true },
          sunday: { start: '00:00', end: '23:59', available: true }
        }
      },
      amenities: amenities || {
        security: {},
        convenience: {},
        additional: {}
      },
      images,
      contact: {
        phone: contact?.phone || req.user.phone || '',
        email: contact?.email || req.user.email || ''
      },
      instructions: instructions || {},
      verification: {
        status: 'approved' // Auto-approve for now
      }
    };

    console.log('Creating parking spot with data:', parkingSpotData);

    const parkingSpot = new ParkingSpot(parkingSpotData);

    const savedSpot = await parkingSpot.save();
    await savedSpot.populate('owner', 'name email phone');

    res.status(201).json({
      success: true,
      message: 'Parking spot created successfully',
      data: {
        spot: savedSpot
      }
    });

  } catch (error) {
    console.error('Create parking spot error:', error);

    // If there was an error and images were uploaded, delete them
    if (req.files && req.files.length > 0) {
      const publicIds = req.files.map(file => file.filename);
      try {
        await deleteMultipleImages(publicIds);
      } catch (deleteError) {
        console.error('Error deleting uploaded images:', deleteError);
      }
    }

    // Handle different types of errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors
      });
    }

    if (error.name === 'MongoServerError' && error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: 'A parking spot with this information already exists'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while creating parking spot',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
};

// @desc    Get all parking spots with enhanced filtering
// @route   GET /api/parking/spots
// @access  Public
const getAllParkingSpots = async (req, res) => {
  try {
    const {
      city,
      spotType,
      minPrice,
      maxPrice,
      amenities,
      lat,
      lng,
      radius,
      minRating,
      sortBy,
      page = 1,
      limit = 10
    } = req.query;

    // Build query with enhanced filters
    let query = { 
      'availability.isActive': true,
      'verification.status': 'approved'
    };

    // Location filter
    if (city) {
      query['location.city'] = new RegExp(city, 'i');
    }

    // Spot type filter
    if (spotType && spotType !== 'all') {
      query['spotDetails.type'] = spotType;
    }

    // Price range filter
    if (minPrice || maxPrice) {
      query['pricing.hourly'] = {};
      if (minPrice) query['pricing.hourly'].$gte = parseFloat(minPrice);
      if (maxPrice) query['pricing.hourly'].$lte = parseFloat(maxPrice);
    }

    // Rating filter
    if (minRating) {
      query['rating.average'] = { $gte: parseFloat(minRating) };
    }

    // Amenities filter (enhanced)
    let amenityArray = [];
    if (amenities) {
      amenityArray = Array.isArray(amenities) ? amenities : [amenities];
      const amenityQuery = [];
      
      amenityArray.forEach(amenity => {
        switch (amenity) {
          case 'CCTV Surveillance':
            amenityQuery.push({ 'amenities.security.cctv': true });
            break;
          case 'Security Guard':
            amenityQuery.push({ 'amenities.security.securityGuard': true });
            break;
          case 'Covered Parking':
            amenityQuery.push({ 'amenities.convenience.covered': true });
            break;
          case 'EV Charging':
            amenityQuery.push({ 'amenities.convenience.evCharging': true });
            break;
          case 'Car Washing':
            amenityQuery.push({ 'amenities.convenience.carWash': true });
            break;
          case 'Valet Service':
            amenityQuery.push({ 'amenities.convenience.valetService': true });
            break;
        }
      });
      
      if (amenityQuery.length > 0) {
        query.$and = amenityQuery;
      }
    }

    // Geo-location filter with enhanced radius
    if (lat && lng) {
      const radiusInMeters = radius ? parseFloat(radius) * 1000 : 5000;
      query['location.coordinates'] = {
        $near: {
          $geometry: {
            type: 'Point',
            coordinates: [parseFloat(lng), parseFloat(lat)]
          },
          $maxDistance: radiusInMeters
        }
      };
    }

    // Pagination
    const skip = (parseInt(page) - 1) * parseInt(limit);
    
    // Enhanced sorting options
    let sort = {};
    switch (sortBy) {
      case 'price-low':
        sort = { 'pricing.hourly': 1 };
        break;
      case 'price-high':
        sort = { 'pricing.hourly': -1 };
        break;
      case 'rating':
        sort = { 'rating.average': -1, 'rating.count': -1 };
        break;
      case 'popular':
        sort = { 'stats.totalBookings': -1 };
        break;
      case 'newest':
        sort = { createdAt: -1 };
        break;
      default:
        sort = { 'rating.average': -1, 'stats.totalBookings': -1 };
    }

    // Execute query with enhanced population
    const parkingSpots = await ParkingSpot.find(query)
      .populate('owner', 'name phone rating')
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    // Get total count for pagination
    const total = await ParkingSpot.countDocuments(query);

    // Increment view counts for returned spots
    const spotIds = parkingSpots.map(spot => spot._id);
    await ParkingSpot.updateMany(
      { _id: { $in: spotIds } },
      { $inc: { 'stats.views': 1 } }
    );

    res.json({
      success: true,
      data: {
        spots: parkingSpots,
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / parseInt(limit)),
          count: parkingSpots.length,
          totalSpots: total
        },
        filters: {
          city,
          spotType,
          priceRange: { min: minPrice, max: maxPrice },
          minRating,
          amenities: amenityArray || [],
          location: lat && lng ? { lat: parseFloat(lat), lng: parseFloat(lng), radius } : null
        }
      }
    });

  } catch (error) {
    console.error('Get parking spots error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching parking spots'
    });
  }
};

// @desc    Get single parking spot with enhanced details
// @route   GET /api/parking/spots/:id
// @access  Public
const getParkingSpot = async (req, res) => {
  try {
    const parkingSpot = await ParkingSpot.findById(req.params.id)
      .populate('owner', 'name phone email rating createdAt')
      .populate({
        path: 'reviews',
        populate: {
          path: 'user',
          select: 'name avatar'
        }
      });

    if (!parkingSpot) {
      return res.status(404).json({
        success: false,
        message: 'Parking spot not found'
      });
    }

    // Check if spot is accessible (approved and active)
    if (parkingSpot.verification.status !== 'approved' || !parkingSpot.availability.isActive) {
      return res.status(404).json({
        success: false,
        message: 'Parking spot not available'
      });
    }

    // Increment view count
    await ParkingSpot.findByIdAndUpdate(req.params.id, { $inc: { 'stats.views': 1 } });

    // Get similar spots
    const similarSpots = await ParkingSpot.find({
      _id: { $ne: req.params.id },
      'location.city': parkingSpot.location.city,
      'spotDetails.type': parkingSpot.spotDetails.type,
      'verification.status': 'approved',
      'availability.isActive': true
    })
    .limit(3)
    .populate('owner', 'name rating')
    .select('title location pricing rating images mainImage')
    .lean();

    res.json({
      success: true,
      data: {
        spot: parkingSpot,
        similarSpots
      }
    });

  } catch (error) {
    console.error('Get parking spot error:', error);
    
    if (error.name === 'CastError') {
      return res.status(400).json({
        success: false,
        message: 'Invalid parking spot ID'
      });
    }

    res.status(500).json({
      success: false,
      message: 'Server error while fetching parking spot'
    });
  }
};

// @desc    Add images to existing parking spot
// @route   POST /api/parking/spots/:id/images
// @access  Private (Owner only)
const addImages = async (req, res) => {
  try {
    const parkingSpot = await ParkingSpot.findById(req.params.id);

    if (!parkingSpot) {
      return res.status(404).json({
        success: false,
        message: 'Parking spot not found'
      });
    }

    // Check ownership
    if (parkingSpot.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to add images to this parking spot'
      });
    }

    // Check if we have uploaded files
    if (!req.files || req.files.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'No images provided'
      });
    }

    // Check total image limit (8 images max)
    if (parkingSpot.images.length + req.files.length > 8) {
      return res.status(400).json({
        success: false,
        message: `Cannot add images. Maximum 8 images allowed. Current: ${parkingSpot.images.length}`
      });
    }

    // Process new images
    const newImages = req.files.map(file => ({
      url: file.path,
      publicId: file.filename,
      isMain: parkingSpot.images.length === 0, // First image becomes main if no images exist
      uploadedAt: new Date()
    }));

    // Add images to parking spot
    parkingSpot.images.push(...newImages);
    await parkingSpot.save();

    res.json({
      success: true,
      message: `${newImages.length} images added successfully`,
      data: {
        images: newImages,
        totalImages: parkingSpot.images.length
      }
    });

  } catch (error) {
    console.error('Add images error:', error);
    
    // Delete uploaded images if there was an error
    if (req.files && req.files.length > 0) {
      const publicIds = req.files.map(file => file.filename);
      await deleteMultipleImages(publicIds);
    }
    
    res.status(500).json({
      success: false,
      message: 'Server error while adding images'
    });
  }
};

// @desc    Delete image from parking spot
// @route   DELETE /api/parking/spots/:id/images/:imageId
// @access  Private (Owner only)
const deleteImageFromSpot = async (req, res) => {
  try {
    const { id, imageId } = req.params;
    
    const parkingSpot = await ParkingSpot.findById(id);

    if (!parkingSpot) {
      return res.status(404).json({
        success: false,
        message: 'Parking spot not found'
      });
    }

    // Check ownership
    if (parkingSpot.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to delete images from this parking spot'
      });
    }

    // Find the image
    const imageToDelete = parkingSpot.images.find(img => img._id.toString() === imageId);
    
    if (!imageToDelete) {
      return res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    }

    // Delete from Cloudinary
    await deleteImage(imageToDelete.publicId);

    // Remove from database
    await parkingSpot.removeImage(imageId);

    res.json({
      success: true,
      message: 'Image deleted successfully',
      data: {
        remainingImages: parkingSpot.images.length
      }
    });

  } catch (error) {
    console.error('Delete image error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while deleting image'
    });
  }
};

// @desc    Set main image for parking spot
// @route   PUT /api/parking/spots/:id/images/:imageId/main
// @access  Private (Owner only)
const setMainImage = async (req, res) => {
  try {
    const { id, imageId } = req.params;
    
    const parkingSpot = await ParkingSpot.findById(id);

    if (!parkingSpot) {
      return res.status(404).json({
        success: false,
        message: 'Parking spot not found'
      });
    }

    // Check ownership
    if (parkingSpot.owner.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to modify this parking spot'
      });
    }

    // Find the image
    const targetImage = parkingSpot.images.find(img => img._id.toString() === imageId);
    
    if (!targetImage) {
      return res.status(404).json({
        success: false,
        message: 'Image not found'
      });
    }

    // Remove main flag from all images and set it for target image
    parkingSpot.images.forEach(img => {
      img.isMain = img._id.toString() === imageId;
    });

    await parkingSpot.save();

    res.json({
      success: true,
      message: 'Main image updated successfully',
      data: {
        mainImage: targetImage
      }
    });

  } catch (error) {
    console.error('Set main image error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while setting main image'
    });
  }
};

// @desc    Get owner's parking spots with enhanced details
// @route   GET /api/parking/my-spots
// @access  Private (Owner only)
const getMyParkingSpots = async (req, res) => {
  try {
    const {
      status,
      page = 1,
      limit = 10,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = req.query;

    let query = { owner: req.user.id };

    // Enhanced status filter
    if (status) {
      switch (status) {
        case 'active':
          query['availability.isActive'] = true;
          query['verification.status'] = 'approved';
          break;
        case 'inactive':
          query['availability.isActive'] = false;
          break;
        case 'pending':
          query['verification.status'] = 'pending';
          break;
        case 'under-review':
          query['verification.status'] = 'under-review';
          break;
        case 'approved':
          query['verification.status'] = 'approved';
          break;
        case 'rejected':
          query['verification.status'] = 'rejected';
          break;
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const sort = {};
    sort[sortBy] = sortOrder === 'desc' ? -1 : 1;

    const spots = await ParkingSpot.find(query)
      .sort(sort)
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await ParkingSpot.countDocuments(query);

    // Calculate enhanced owner statistics
    const ownerStats = await ParkingSpot.aggregate([
      { $match: { owner: req.user._id } },
      {
        $group: {
          _id: null,
          totalSpots: { $sum: 1 },
          activeSpots: { 
            $sum: { 
              $cond: [{ 
                $and: [
                  { $eq: ['$availability.isActive', true] },
                  { $eq: ['$verification.status', 'approved'] }
                ]
              }, 1, 0] 
            }
          },
          totalEarnings: { $sum: '$stats.totalEarnings' },
          totalBookings: { $sum: '$stats.totalBookings' },
          totalViews: { $sum: '$stats.views' },
          averageRating: { $avg: '$rating.average' }
        }
      }
    ]);

    const stats = ownerStats[0] || {
      totalSpots: 0,
      activeSpots: 0,
      totalEarnings: 0,
      totalBookings: 0,
      totalViews: 0,
      averageRating: 0
    };

    res.json({
      success: true,
      data: {
        spots,
        pagination: {
          current: parseInt(page),
          total: Math.ceil(total / parseInt(limit)),
          count: spots.length,
          totalSpots: total
        },
        ownerStats: {
          ...stats,
          averageRating: Math.round(stats.averageRating * 10) / 10
        },
        filters: {
          status,
          ownerId: req.user.id
        }
      }
    });

  } catch (error) {
    console.error('Get my parking spots error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching your parking spots'
    });
  }
};

module.exports = {
  createParkingSpot,
  getAllParkingSpots,
  getParkingSpot,
  addImages,
  deleteImageFromSpot,
  setMainImage,
  getMyParkingSpots,
  // ... other existing methods
};