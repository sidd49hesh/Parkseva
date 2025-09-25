const express = require('express');
const { protect, isAdmin } = require('../middleware/auth');
const Booking = require('../models/Booking');
const ParkingSpot = require('../models/ParkingSpot');
const AdminCommission = require('../models/AdminCommission');
const {
  sendCancellationNotification,
  sendOwnerCancellationNotification,
  createInAppNotification
} = require('../utils/notifications');

const router = express.Router();

// @desc    Check for booking conflicts
// @route   POST /api/bookings/check-availability
// @access  Private
router.post('/check-availability', protect, async (req, res) => {
  try {
    const { parkingSpotId, startDate, endDate } = req.body;

    if (!parkingSpotId || !startDate || !endDate) {
      return res.status(400).json({
        success: false,
        message: 'Required fields: parkingSpotId, startDate, endDate'
      });
    }

    const start = new Date(startDate);
    const end = new Date(endDate);

    // Get parking spot details to check total slots
    const parkingSpot = await ParkingSpot.findById(parkingSpotId);
    if (!parkingSpot) {
      return res.status(404).json({
        success: false,
        message: 'Parking spot not found'
      });
    }

    // Get total available slots from parking spot
    const totalSlots = parkingSpot.spotDetails?.totalSpots || parkingSpot.totalSpots || 1;

    // Check for overlapping bookings in the requested time slot
    const conflictingBookings = await Booking.find({
      parkingSpot: parkingSpotId,
      status: { $in: ['confirmed', 'active', 'pending'] },
      $or: [
        {
          startDate: { $lt: end },
          endDate: { $gt: start }
        }
      ]
    }).select('startDate endDate status bookingId');

    // Calculate availability based on total slots vs occupied slots
    const occupiedSlots = conflictingBookings.length;
    const availableSlots = totalSlots - occupiedSlots;
    const isAvailable = availableSlots > 0;

    console.log('🅿️ Availability Check:', {
      parkingSpotId,
      totalSlots,
      occupiedSlots,
      availableSlots,
      isAvailable,
      timeSlot: `${startDate} to ${endDate}`
    });

    res.json({
      success: true,
      data: {
        isAvailable,
        totalSlots,
        occupiedSlots,
        availableSlots,
        conflictingBookings: conflictingBookings.map(b => ({
          bookingId: b.bookingId,
          startDate: b.startDate,
          endDate: b.endDate,
          status: b.status
        }))
      }
    });

  } catch (error) {
    console.error('Check availability error:', error.message);
    res.status(500).json({
      success: false,
      message: 'Error checking availability'
    });
  }
});

// Test status update without actual update
router.get('/test-status/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    console.log('🧪 Testing booking access for ID:', id);

    const booking = await Booking.findById(id);
    if (!booking) {
      return res.json({
        success: false,
        message: 'Booking not found',
        bookingId: id
      });
    }

    console.log('✅ Booking found:', {
      bookingId: booking.bookingId,
      status: booking.status,
      owner: booking.owner?.toString(),
      user: booking.user?.toString(),
      hasRefundMethod: typeof booking.calculateRefund === 'function'
    });

    res.json({
      success: true,
      message: 'Booking found successfully',
      data: {
        bookingId: booking.bookingId,
        status: booking.status,
        owner: booking.owner?.toString(),
        user: booking.user?.toString(),
        canCalculateRefund: typeof booking.calculateRefund === 'function',
        currentUser: req.user.id,
        isOwner: booking.owner?.toString() === req.user.id
      }
    });

  } catch (error) {
    console.error('Test error:', error);
    res.status(500).json({
      success: false,
      message: error.message,
      stack: error.stack
    });
  }
});

// Test endpoint to debug issues
router.post('/test', protect, async (req, res) => {
  try {
    console.log('Test booking endpoint hit');
    console.log('User authenticated:', req.user ? 'Yes' : 'No');
    console.log('User details:', req.user);
    console.log('Request body:', req.body);

    // Test if we can create a basic booking object
    const testBooking = new Booking({
      user: req.user.id,
      parkingSpot: '507f1f77bcf86cd799439011', // dummy ObjectId
      owner: req.user.id,
      startDate: new Date(),
      endDate: new Date(Date.now() + 3600000), // 1 hour later
      duration: { hours: 1, days: 0 },
      vehicle: {
        type: 'car',
        number: 'TEST123'
      },
      pricing: {
        baseAmount: 100,
        taxes: 18,
        totalAmount: 118,
        pricePerHour: 100
      }
    });

    console.log('Test booking object created successfully');

    res.json({
      success: true,
      message: 'Test endpoint working',
      user: req.user.id,
      bookingModelWorking: true
    });
  } catch (error) {
    console.error('Test endpoint error:', error.message);
    console.error('Error stack:', error.stack);
    res.status(500).json({
      success: false,
      message: 'Test endpoint failed',
      error: error.message
    });
  }
});

// @desc    Create new booking
// @route   POST /api/bookings
// @access  Private

router.post('/', protect, async (req, res) => {
  try {
    console.log('Full booking creation request received');
    console.log('User:', req.user?.id, req.user?.name);
    console.log('Request body:', req.body);

    const {
      parkingSpotId,
      startDate,
      endDate,
      vehicleType,
      vehicleNumber,
      vehicleMake,
      vehicleModel,
      vehicleColor,
      paymentMethod = 'cash',
      specialInstructions
    } = req.body;

    // Enhanced validation
    if (!parkingSpotId || !startDate || !endDate || !vehicleType || !vehicleNumber) {
      return res.status(400).json({
        success: false,
        message: 'Required fields: parkingSpotId, startDate, endDate, vehicleType, vehicleNumber'
      });
    }

    // Parse and validate dates
    const start = new Date(startDate);
    const end = new Date(endDate);
    const now = new Date();

    if (isNaN(start.getTime()) || isNaN(end.getTime())) {
      return res.status(400).json({
        success: false,
        message: 'Invalid date format'
      });
    }

    if (start < now) {
      return res.status(400).json({
        success: false,
        message: 'Start date cannot be in the past'
      });
    }

    if (end <= start) {
      return res.status(400).json({
        success: false,
        message: 'End date must be after start date'
      });
    }

    // Validate booking duration (max 30 days)
    const maxDurationMs = 30 * 24 * 60 * 60 * 1000; // 30 days
    if (end.getTime() - start.getTime() > maxDurationMs) {
      return res.status(400).json({
        success: false,
        message: 'Booking duration cannot exceed 30 days'
      });
    }

    // Find and validate parking spot
    console.log('Finding parking spot:', parkingSpotId);
    const parkingSpot = await ParkingSpot.findById(parkingSpotId).populate('owner', 'name email phone');

    if (!parkingSpot) {
      return res.status(404).json({
        success: false,
        message: 'Parking spot not found'
      });
    }

    if (!parkingSpot.availability.isActive) {
      return res.status(400).json({
        success: false,
        message: 'Parking spot is not currently available'
      });
    }

    // Check if user is not the owner
    if (req.user.id === parkingSpot.owner._id.toString()) {
      return res.status(400).json({
        success: false,
        message: 'You cannot book your own parking spot'
      });
    }

    // Enhanced slot-aware conflict detection
    console.log('Checking slot availability for booking...');
    const slotAvailability = await Booking.checkSlotAvailability(parkingSpotId, start, end);

    console.log('🅿️ Slot Availability Check:', {
      totalSlots: slotAvailability.totalSlots,
      occupiedSlots: slotAvailability.occupiedSlots,
      availableSlots: slotAvailability.availableSlots,
      isAvailable: slotAvailability.isAvailable
    });

    if (!slotAvailability.isAvailable) {
      return res.status(409).json({
        success: false,
        message: `This time slot conflicts with existing booking(s). All ${slotAvailability.totalSlots} slots are occupied.`,
        data: {
          totalSlots: slotAvailability.totalSlots,
          occupiedSlots: slotAvailability.occupiedSlots,
          availableSlots: slotAvailability.availableSlots,
          conflictingBookings: slotAvailability.conflictingBookings.map(b => ({
            bookingId: b.bookingId,
            startDate: b.startDate,
            endDate: b.endDate,
            status: b.status
          }))
        }
      });
    }

    // Enhanced pricing calculation
    const durationMs = end.getTime() - start.getTime();
    const totalHours = Math.ceil(durationMs / (1000 * 60 * 60));
    const totalMinutes = Math.ceil(durationMs / (1000 * 60));
    const days = Math.floor(totalHours / 24);
    const remainingHours = totalHours % 24;

    console.log('Pricing calculation:', {
      totalHours,
      totalMinutes,
      days,
      remainingHours,
      hourlyRate: parkingSpot.pricing.hourly,
      dailyRate: parkingSpot.pricing.daily
    });

    let baseAmount = 0;

    // Smart pricing calculation
    if (days > 0) {
      baseAmount += days * parkingSpot.pricing.daily;
      if (remainingHours > 0) {
        // For remaining hours, use hourly rate
        baseAmount += remainingHours * parkingSpot.pricing.hourly;
      }
    } else {
      // Less than 24 hours - use hourly rate
      baseAmount = totalHours * parkingSpot.pricing.hourly;
    }

    // Apply minimum booking charge (1 hour minimum)
    if (totalHours < 1) {
      baseAmount = parkingSpot.pricing.hourly;
    }

    const taxes = Math.round(baseAmount * 0.18); // 18% GST
    const totalAmount = baseAmount + taxes;

    // Generate unique booking ID with better uniqueness
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 10000).toString().padStart(4, '0');
    const bookingId = `PKS${timestamp.toString().slice(-8)}${random}`;

    // Create comprehensive booking object
    console.log('Creating full booking with complete data...');
    const booking = new Booking({
      bookingId,
      user: req.user.id,
      parkingSpot: parkingSpotId,
      owner: parkingSpot.owner._id,
      startDate: start,
      endDate: end,
      duration: {
        hours: totalHours,
        days: days
      },
      vehicle: {
        type: vehicleType,
        number: vehicleNumber.toUpperCase().trim(),
        make: vehicleMake?.trim() || '',
        model: vehicleModel?.trim() || '',
        color: vehicleColor?.trim() || ''
      },
      pricing: {
        baseAmount,
        taxes,
        totalAmount,
        pricePerHour: parkingSpot.pricing.hourly
      },
      payment: {
        method: paymentMethod,
        status: 'pending',
        transactionId: '',
        paidAt: null,
        razorpayOrderId: '',
        razorpayPaymentId: ''
      },
      specialInstructions: specialInstructions?.trim() || '',
      status: 'pending' // Start with pending status
    });

    console.log('Saving booking to database...');
    const savedBooking = await booking.save();
    console.log('Booking saved successfully with ID:', savedBooking.bookingId);

    // Populate related data for response
    await savedBooking.populate([
      { path: 'user', select: 'name email phone' },
      { path: 'parkingSpot', select: 'title location contact images' },
      { path: 'owner', select: 'name email phone' }
    ]);

    // Log successful booking for monitoring
    console.log(`✅ BOOKING CREATED: ${savedBooking.bookingId} | User: ${req.user.name} | Spot: ${parkingSpot.title} | Amount: ₹${totalAmount}`);

    res.status(201).json({
      success: true,
      message: 'Booking created successfully',
      data: {
        booking: savedBooking,
        summary: {
          bookingId: savedBooking.bookingId,
          spotTitle: parkingSpot.title,
          duration: `${totalHours} hours (${days} days, ${remainingHours} hours)`,
          totalAmount: totalAmount,
          status: 'pending'
        }
      }
    });

  } catch (error) {
    console.error('❌ BOOKING CREATION FAILED:');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);
    if (error.name === 'ValidationError') {
      console.error('Validation errors:', Object.keys(error.errors));
    }

    res.status(500).json({
      success: false,
      message: 'Server error while creating booking',
      error: process.env.NODE_ENV === 'development' ? {
        message: error.message,
        name: error.name,
        stack: error.stack
      } : undefined
    });
  }
});

// @desc    Get owner's bookings (for parking spot owners)
// @route   GET /api/bookings/owner
// @access  Private (Owner only)
router.get('/owner', protect, async (req, res) => {
  try {
    const { page = 1, limit = 20, status, timeRange } = req.query;

    // Verify user is an owner
    if (req.user.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Owner role required.'
      });
    }

    let query = { owner: req.user.id };

    // Status filter
    if (status && status !== 'all') {
      query.status = status;
    }

    // Time range filter
    if (timeRange && timeRange !== 'all') {
      const now = new Date();
      switch (timeRange) {
        case 'today':
          const startOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate());
          const endOfDay = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1);
          query.startDate = { $gte: startOfDay, $lt: endOfDay };
          break;
        case 'upcoming':
          query.startDate = { $gte: now };
          query.status = { $in: ['pending', 'confirmed'] };
          break;
        case 'this-week':
          const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
          query.startDate = { $gte: weekAgo };
          break;
      }
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const bookings = await Booking.find(query)
      .populate('user', 'name email phone')
      .populate('parkingSpot', 'title location')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Booking.countDocuments(query);

    res.status(200).json({
      success: true,
      message: `Found ${bookings.length} bookings`,
      data: {
        bookings,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: Math.ceil(total / parseInt(limit)),
          count: bookings.length,
          totalBookings: total
        }
      }
    });

  } catch (error) {
    console.error('Get owner bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching owner bookings'
    });
  }
});

// @desc    Update booking status (for owners)
// @route   PUT /api/bookings/:id/status
// @access  Private (Owner only)
router.put('/:id/status', protect, async (req, res) => {
  try {
    console.log('🔄 Status update request received');
    console.log('Booking ID:', req.params.id);
    console.log('Request body:', req.body);
    console.log('User:', req.user?.id, req.user?.role);

    const { id } = req.params;
    const { status, reason } = req.body;

    if (!status) {
      console.log('❌ Status validation failed: No status provided');
      return res.status(400).json({
        success: false,
        message: 'Status is required'
      });
    }

    const validStatuses = ['pending', 'confirmed', 'active', 'completed', 'cancelled', 'no-show'];
    if (!validStatuses.includes(status)) {
      console.log('❌ Invalid status:', status, 'Valid statuses:', validStatuses);
      return res.status(400).json({
        success: false,
        message: 'Invalid status'
      });
    }

    console.log('📋 Finding booking with ID:', id);
    const booking = await Booking.findById(id).populate('parkingSpot');

    if (!booking) {
      console.log('❌ Booking not found with ID:', id);
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    console.log('✅ Booking found:', booking.bookingId, 'Current status:', booking.status);
    console.log('Booking owner:', booking.owner?.toString());
    console.log('Request user:', req.user.id);

    // Check if user is the owner of the parking spot
    if (booking.owner.toString() !== req.user.id && req.user.role !== 'admin') {
      console.log('❌ Access denied - User is not owner');
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only manage bookings for your own parking spots.'
      });
    }

    console.log('✅ Access granted - User is owner or admin');

    // Validate status transitions
    const currentStatus = booking.status;
    const allowedTransitions = {
      pending: ['confirmed', 'cancelled'],
      confirmed: ['active', 'cancelled', 'no-show'],
      active: ['completed', 'cancelled'],
      completed: [], // Final state
      cancelled: [], // Final state
      'no-show': [] // Final state
    };

    console.log('🔄 Status transition check:', currentStatus, '→', status);
    console.log('Allowed transitions for', currentStatus, ':', allowedTransitions[currentStatus]);

    if (!allowedTransitions[currentStatus]?.includes(status)) {
      console.log('❌ Invalid status transition');
      return res.status(400).json({
        success: false,
        message: `Cannot change status from ${currentStatus} to ${status}`
      });
    }

    console.log('✅ Status transition is valid');

    // Update booking status
    console.log('💾 Updating booking status to:', status);
    booking.status = status;

    // Handle cancellation
    if (status === 'cancelled' && reason) {
      console.log('📝 Adding cancellation info with reason:', reason);
      try {
        // Determine cancellation category based on reason keywords
        let category = 'owner_unavailable';
        const reasonLower = reason.toLowerCase();
        if (reasonLower.includes('emergency')) category = 'emergency';
        else if (reasonLower.includes('weather')) category = 'weather';
        else if (reasonLower.includes('technical') || reasonLower.includes('system')) category = 'technical';
        else if (reasonLower.includes('policy') || reasonLower.includes('violation')) category = 'policy_violation';

        const refundDetails = booking.calculateRefund(category);
        console.log('💰 Calculated refund details:', refundDetails);

        booking.cancellation = {
          reason: reason,
          category: category,
          cancelledBy: 'owner',
          cancelledAt: new Date(),
          refundAmount: refundDetails.amount,
          refundPolicy: refundDetails.policy,
          refundPercentage: refundDetails.percentage,
          processingFee: refundDetails.processingFee || 0,
          refundStatus: refundDetails.amount > 0 ? 'pending' : 'not_applicable'
        };
      } catch (refundError) {
        console.log('⚠️ Refund calculation error:', refundError.message);
        // Continue without refund calculation
        booking.cancellation = {
          reason: reason,
          category: 'owner_unavailable',
          cancelledBy: 'owner',
          cancelledAt: new Date(),
          refundAmount: 0,
          refundPolicy: 'none',
          refundPercentage: 0,
          processingFee: 0,
          refundStatus: 'not_applicable'
        };
      }
    }

    // Update timestamps based on status
    console.log('⏰ Setting status-specific timestamps for:', status);
    try {
      switch (status) {
        case 'confirmed':
          booking.confirmedAt = new Date();
          break;
        case 'active':
          booking.checkin = {
            time: new Date()
          };
          break;
        case 'completed':
          booking.checkout = {
            time: new Date()
          };
          booking.payment.status = 'paid';
          booking.payment.paidAt = new Date();
          break;
      }

      console.log('💾 Saving booking with new status...');
      await booking.save();
      console.log('✅ Booking saved successfully');
    } catch (saveError) {
      console.error('❌ Error saving booking:', saveError.message);
      console.error('Full error:', saveError);
      throw saveError;
    }

    // Populate for response
    await booking.populate([
      { path: 'user', select: 'name email phone' },
      { path: 'parkingSpot', select: 'title location' }
    ]);

    res.status(200).json({
      success: true,
      message: `Booking status updated to ${status}`,
      data: {
        booking,
        statusChange: {
          from: currentStatus,
          to: status,
          reason: reason || null,
          updatedBy: 'owner',
          updatedAt: new Date()
        }
      }
    });

  } catch (error) {
    console.error('❌ BOOKING STATUS UPDATE FAILED:');
    console.error('Error name:', error.name);
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);

    // Provide more specific error messages based on error type
    let errorMessage = 'Server error while updating booking status';

    if (error.name === 'ValidationError') {
      console.error('Validation errors:', Object.keys(error.errors));
      errorMessage = 'Booking validation failed: ' + Object.keys(error.errors).join(', ');
    } else if (error.name === 'CastError') {
      console.error('Cast error details:', error.path, error.value);
      errorMessage = 'Invalid booking ID format';
    } else if (error.code === 11000) {
      console.error('Duplicate key error:', error.keyPattern);
      errorMessage = 'Duplicate booking data detected';
    }

    res.status(500).json({
      success: false,
      message: errorMessage,
      error: process.env.NODE_ENV === 'development' ? {
        name: error.name,
        message: error.message,
        stack: error.stack
      } : undefined
    });
  }
});

// @desc    Get user's bookings
// @route   GET /api/bookings/my
// @access  Private
router.get('/my', protect, async (req, res) => {
  try {
    const { page = 1, limit = 10, status, upcoming } = req.query;

    let query = { user: req.user.id };

    // Status filter
    if (status) {
      query.status = status;
    }

    // Upcoming bookings filter
    if (upcoming === 'true') {
      query.startDate = { $gte: new Date() };
      query.status = { $in: ['pending', 'confirmed'] };
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);

    const bookings = await Booking.find(query)
      .populate('parkingSpot', 'title location pricing paymentDetails images')
      .populate('owner', 'name phone')
      .sort({ startDate: -1 })
      .skip(skip)
      .limit(parseInt(limit))
      .lean();

    const total = await Booking.countDocuments(query);

    res.status(200).json({
      success: true,
      message: `Found ${bookings.length} bookings`,
      data: {
        bookings,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total: Math.ceil(total / parseInt(limit)),
          count: bookings.length,
          totalBookings: total
        },
        filters: {
          status,
          upcoming: upcoming === 'true',
          userId: req.user.id
        }
      }
    });

  } catch (error) {
    console.error('Get my bookings error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching bookings'
    });
  }
});

// @desc    Get single booking
// @route   GET /api/bookings/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;

    const booking = await Booking.findById(id)
      .populate('user', 'name email phone')
      .populate('parkingSpot', 'title description location contact images paymentDetails')
      .populate('owner', 'name email phone');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user has permission to view this booking
    if (booking.user._id.toString() !== req.user.id && 
        booking.owner._id.toString() !== req.user.id && 
        req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. You can only view your own bookings.'
      });
    }

    res.status(200).json({
      success: true,
      message: 'Booking details retrieved successfully',
      data: {
        booking,
        userContext: {
          isBookingOwner: booking.user._id.toString() === req.user.id,
          isSpotOwner: booking.owner._id.toString() === req.user.id,
          canCancel: booking.canBeCancelled() && booking.user._id.toString() === req.user.id,
          canModify: booking.status === 'pending' && booking.user._id.toString() === req.user.id
        }
      }
    });

  } catch (error) {
    console.error('Get booking error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching booking'
    });
  }
});

// @desc    Cancel booking with enhanced refund calculation
// @route   DELETE /api/bookings/:id
// @access  Private
router.delete('/:id', protect, async (req, res) => {
  try {
    const { id } = req.params;
    const { reason, category = 'user_request', customRefundPercentage } = req.body;

    console.log('🗑️ Cancellation request received:', {
      id,
      reason,
      category,
      customRefundPercentage,
      user: req.user.id
    });

    const booking = await Booking.findById(id).populate('parkingSpot', 'title');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check permissions
    const isUser = booking.user.toString() === req.user.id;
    const isOwner = booking.owner.toString() === req.user.id;
    const isAdmin = req.user.role === 'admin';

    const canCancel = isUser || isOwner || isAdmin;

    if (!canCancel) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this booking'
      });
    }

    // Admin can override time restrictions
    if (!isAdmin && !booking.canBeCancelled()) {
      return res.status(400).json({
        success: false,
        message: 'This booking cannot be cancelled (too close to start time or already started)'
      });
    }

    // Validate category permissions
    const restrictedCategories = ['emergency', 'weather', 'technical', 'owner_unavailable'];
    if (restrictedCategories.includes(category) && !isOwner && !isAdmin) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to use this cancellation category'
      });
    }

    // Admin can set custom refund percentage
    const refundPercentage = (isAdmin && customRefundPercentage !== undefined) ?
                           customRefundPercentage : null;

    // Calculate refund with enhanced logic
    const refundDetails = booking.calculateRefund(category, refundPercentage);

    console.log('💰 Refund calculation:', refundDetails);

    // Determine who cancelled
    let cancelledBy = 'user';
    if (isAdmin) cancelledBy = 'admin';
    else if (isOwner && !isUser) cancelledBy = 'owner';

    // Update booking
    booking.status = 'cancelled';
    booking.cancellation = {
      reason: reason || `Booking cancelled by ${cancelledBy}`,
      category: category,
      cancelledBy: cancelledBy,
      cancelledAt: new Date(),
      refundAmount: refundDetails.amount,
      refundPolicy: refundDetails.policy,
      refundPercentage: refundDetails.percentage,
      processingFee: refundDetails.processingFee || 0,
      refundStatus: refundDetails.amount > 0 ? 'pending' : 'not_applicable'
    };

    await booking.save();

    // Log cancellation for monitoring
    console.log(`🚫 BOOKING CANCELLED: ${booking.bookingId} | By: ${cancelledBy} | Category: ${category} | Refund: ₹${refundDetails.amount}`);

    // Send notifications (simplified for debugging)
    try {
      await sendCancellationNotification(booking, {
        reason: booking.cancellation.reason,
        category: booking.cancellation.category,
        cancelledBy: cancelledBy,
        refundAmount: refundDetails.amount,
        refundStatus: booking.cancellation.refundStatus
      });
      console.log('📧 Notification sent successfully');
    } catch (notificationError) {
      console.log('⚠️ Notification failed:', notificationError.message);
      // Continue without notifications
    }

    res.status(200).json({
      success: true,
      message: 'Booking cancelled successfully',
      data: {
        booking: {
          bookingId: booking.bookingId,
          status: 'cancelled',
          parkingSpot: booking.parkingSpot?.title || 'N/A'
        },
        cancellation: {
          reason: booking.cancellation.reason,
          category: booking.cancellation.category,
          cancelledBy: booking.cancellation.cancelledBy,
          cancelledAt: booking.cancellation.cancelledAt
        },
        refund: {
          amount: refundDetails.amount,
          grossAmount: refundDetails.grossAmount,
          processingFee: refundDetails.processingFee,
          policy: refundDetails.policy,
          percentage: refundDetails.percentage,
          status: refundDetails.amount > 0 ? 'pending' : 'not_applicable',
          timing: refundDetails.timing
        }
      }
    });

  } catch (error) {
    console.error('❌ BOOKING CANCELLATION FAILED:');
    console.error('Error message:', error.message);
    console.error('Error stack:', error.stack);

    res.status(500).json({
      success: false,
      message: 'Server error while cancelling booking',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Bulk update booking status
// @route   PUT /api/bookings/bulk-update
// @access  Private (Owner only)
router.put('/bulk-update', protect, async (req, res) => {
  try {
    const { bookingIds, action, reason = '' } = req.body;

    if (!bookingIds || !Array.isArray(bookingIds) || bookingIds.length === 0) {
      return res.status(400).json({
        success: false,
        message: 'Booking IDs array is required'
      });
    }

    if (!['confirm', 'cancel', 'no-show', 'complete'].includes(action)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid action. Must be: confirm, cancel, no-show, or complete'
      });
    }

    // Verify user is an owner
    if (req.user.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Owner role required.'
      });
    }

    // Get all bookings and verify ownership
    const bookings = await Booking.find({
      _id: { $in: bookingIds },
      owner: req.user.id
    });

    if (bookings.length !== bookingIds.length) {
      return res.status(403).json({
        success: false,
        message: 'Some bookings not found or you do not own them'
      });
    }

    // Map action to status
    const statusMap = {
      'confirm': 'confirmed',
      'cancel': 'cancelled',
      'no-show': 'no-show',
      'complete': 'completed'
    };

    const targetStatus = statusMap[action];
    const results = {
      successful: [],
      failed: []
    };

    // Process each booking
    for (const booking of bookings) {
      try {
        // Validate status transition
        const currentStatus = booking.status;
        const allowedTransitions = {
          pending: ['confirmed', 'cancelled'],
          confirmed: ['active', 'cancelled', 'no-show', 'completed'],
          active: ['completed', 'cancelled'],
          completed: [],
          cancelled: [],
          'no-show': []
        };

        if (!allowedTransitions[currentStatus]?.includes(targetStatus)) {
          results.failed.push({
            bookingId: booking.bookingId,
            reason: `Cannot change status from ${currentStatus} to ${targetStatus}`
          });
          continue;
        }

        // Update booking status
        booking.status = targetStatus;

        // Handle specific status updates
        if (targetStatus === 'confirmed') {
          booking.confirmedAt = new Date();
        } else if (targetStatus === 'completed') {
          booking.checkout = { time: new Date() };
          booking.payment.status = 'paid';
          booking.payment.paidAt = new Date();
        } else if (targetStatus === 'cancelled') {
          const refundDetails = booking.calculateRefund('owner_unavailable');
          booking.cancellation = {
            reason: reason || 'Bulk cancelled by owner',
            category: 'owner_unavailable',
            cancelledBy: 'owner',
            cancelledAt: new Date(),
            refundAmount: refundDetails.amount,
            refundPolicy: refundDetails.policy,
            refundPercentage: refundDetails.percentage,
            processingFee: refundDetails.processingFee || 0,
            refundStatus: refundDetails.amount > 0 ? 'pending' : 'not_applicable'
          };
        }

        await booking.save();
        results.successful.push({
          bookingId: booking.bookingId,
          newStatus: targetStatus
        });

      } catch (error) {
        results.failed.push({
          bookingId: booking.bookingId,
          reason: error.message
        });
      }
    }

    console.log(`📦 Bulk action ${action} completed: ${results.successful.length} successful, ${results.failed.length} failed`);

    res.status(200).json({
      success: true,
      message: `Bulk ${action} completed`,
      data: {
        action,
        totalProcessed: bookingIds.length,
        successful: results.successful.length,
        failed: results.failed.length,
        results
      }
    });

  } catch (error) {
    console.error('Bulk update error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while performing bulk update'
    });
  }
});

// @desc    Get owner dashboard analytics
// @route   GET /api/bookings/owner/analytics
// @access  Private (Owner only)
router.get('/owner/analytics', protect, async (req, res) => {
  try {
    const { timeframe = '30days' } = req.query;

    // Verify user is an owner
    if (req.user.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Owner role required.'
      });
    }

    // Calculate date ranges
    const now = new Date();
    let startDate;

    switch (timeframe) {
      case '7days':
        startDate = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
        break;
      case '30days':
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
        break;
      case '90days':
        startDate = new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
        break;
      case 'year':
        startDate = new Date(now.getTime() - 365 * 24 * 60 * 60 * 1000);
        break;
      default:
        startDate = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    }

    // Get all bookings for this owner
    const bookings = await Booking.find({
      owner: req.user.id,
      createdAt: { $gte: startDate }
    }).populate('parkingSpot', 'title location');

    // Calculate comprehensive analytics
    const analytics = {
      // Basic stats
      totalBookings: bookings.length,
      bookingsByStatus: {
        pending: bookings.filter(b => b.status === 'pending').length,
        confirmed: bookings.filter(b => b.status === 'confirmed').length,
        active: bookings.filter(b => b.status === 'active').length,
        completed: bookings.filter(b => b.status === 'completed').length,
        cancelled: bookings.filter(b => b.status === 'cancelled').length,
        noShow: bookings.filter(b => b.status === 'no-show').length
      },

      // Revenue analytics
      revenue: {
        total: bookings.filter(b => ['completed', 'active'].includes(b.status))
                      .reduce((sum, b) => sum + b.pricing.totalAmount, 0),
        pending: bookings.filter(b => b.status === 'pending')
                        .reduce((sum, b) => sum + b.pricing.totalAmount, 0),
        lost: bookings.filter(b => ['cancelled', 'no-show'].includes(b.status))
                     .reduce((sum, b) => sum + b.pricing.totalAmount, 0),
        averageBookingValue: 0
      },

      // Time-based analytics
      timeAnalytics: {
        today: {
          bookings: bookings.filter(b => {
            const today = new Date().toDateString();
            return new Date(b.createdAt).toDateString() === today;
          }).length,
          revenue: bookings.filter(b => {
            const today = new Date().toDateString();
            return new Date(b.createdAt).toDateString() === today &&
                   ['completed', 'active'].includes(b.status);
          }).reduce((sum, b) => sum + b.pricing.totalAmount, 0)
        },
        thisWeek: {
          bookings: bookings.filter(b => {
            const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
            return new Date(b.createdAt) >= weekAgo;
          }).length
        },
        peakHours: calculatePeakHours(bookings),
        peakDays: calculatePeakDays(bookings)
      },

      // Customer analytics
      customerAnalytics: {
        uniqueCustomers: [...new Set(bookings.map(b => b.user.toString()))].length,
        repeatCustomers: calculateRepeatCustomers(bookings),
        customerSatisfaction: calculateAverageRating(bookings)
      },

      // Operational metrics
      operational: {
        averageResponseTime: calculateAverageResponseTime(bookings),
        cancellationRate: (bookings.filter(b => b.status === 'cancelled').length / bookings.length * 100) || 0,
        noShowRate: (bookings.filter(b => b.status === 'no-show').length / bookings.length * 100) || 0,
        utilizationRate: calculateUtilizationRate(bookings)
      },

      // Growth metrics
      growth: {
        bookingGrowth: calculateGrowthRate(bookings, 'bookings'),
        revenueGrowth: calculateGrowthRate(bookings, 'revenue'),
        dailyTrends: generateDailyTrends(bookings, startDate, now)
      }
    };

    // Calculate average booking value
    const revenueBookings = bookings.filter(b => ['completed', 'active'].includes(b.status));
    analytics.revenue.averageBookingValue = revenueBookings.length > 0
      ? analytics.revenue.total / revenueBookings.length
      : 0;

    res.status(200).json({
      success: true,
      message: 'Owner analytics retrieved successfully',
      data: {
        analytics,
        timeframe,
        period: {
          start: startDate,
          end: now
        }
      }
    });

  } catch (error) {
    console.error('Get owner analytics error:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while fetching analytics'
    });
  }
});

// Helper functions for analytics calculations
function calculatePeakHours(bookings) {
  const hourCounts = {};
  bookings.forEach(booking => {
    const hour = new Date(booking.startDate).getHours();
    hourCounts[hour] = (hourCounts[hour] || 0) + 1;
  });

  return Object.entries(hourCounts)
    .sort(([,a], [,b]) => b - a)
    .slice(0, 3)
    .map(([hour, count]) => ({ hour: parseInt(hour), bookings: count }));
}

function calculatePeakDays(bookings) {
  const dayCounts = {};
  const dayNames = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];

  bookings.forEach(booking => {
    const day = new Date(booking.startDate).getDay();
    const dayName = dayNames[day];
    dayCounts[dayName] = (dayCounts[dayName] || 0) + 1;
  });

  return Object.entries(dayCounts)
    .sort(([,a], [,b]) => b - a)
    .map(([day, count]) => ({ day, bookings: count }));
}

function calculateRepeatCustomers(bookings) {
  const customerBookings = {};
  bookings.forEach(booking => {
    const userId = booking.user.toString();
    customerBookings[userId] = (customerBookings[userId] || 0) + 1;
  });

  return Object.values(customerBookings).filter(count => count > 1).length;
}

function calculateAverageRating(bookings) {
  const ratingsBookings = bookings.filter(b => b.rating && b.rating.ownerRating);
  if (ratingsBookings.length === 0) return 0;

  const totalRating = ratingsBookings.reduce((sum, b) => sum + b.rating.ownerRating, 0);
  return Math.round((totalRating / ratingsBookings.length) * 10) / 10;
}

function calculateAverageResponseTime(bookings) {
  const respondedBookings = bookings.filter(b => b.confirmedAt && b.status !== 'pending');
  if (respondedBookings.length === 0) return 0;

  const totalResponseTime = respondedBookings.reduce((sum, booking) => {
    const responseTime = new Date(booking.confirmedAt) - new Date(booking.createdAt);
    return sum + responseTime;
  }, 0);

  return Math.round(totalResponseTime / respondedBookings.length / (1000 * 60)); // in minutes
}

function calculateUtilizationRate(bookings) {
  // Simple calculation - can be enhanced with actual parking spot availability data
  const totalBookingHours = bookings.reduce((sum, b) => sum + b.duration.hours, 0);
  const totalPossibleHours = bookings.length * 24; // Simplified calculation

  return totalPossibleHours > 0 ? (totalBookingHours / totalPossibleHours * 100) : 0;
}

function calculateGrowthRate(bookings, type) {
  const now = new Date();
  const lastPeriodStart = new Date(now.getTime() - 60 * 24 * 60 * 60 * 1000); // 60 days ago
  const currentPeriodStart = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000); // 30 days ago

  const lastPeriodBookings = bookings.filter(b =>
    new Date(b.createdAt) >= lastPeriodStart && new Date(b.createdAt) < currentPeriodStart
  );

  const currentPeriodBookings = bookings.filter(b =>
    new Date(b.createdAt) >= currentPeriodStart
  );

  let lastValue, currentValue;

  if (type === 'bookings') {
    lastValue = lastPeriodBookings.length;
    currentValue = currentPeriodBookings.length;
  } else if (type === 'revenue') {
    lastValue = lastPeriodBookings.filter(b => ['completed', 'active'].includes(b.status))
                                 .reduce((sum, b) => sum + b.pricing.totalAmount, 0);
    currentValue = currentPeriodBookings.filter(b => ['completed', 'active'].includes(b.status))
                                       .reduce((sum, b) => sum + b.pricing.totalAmount, 0);
  }

  if (lastValue === 0) return currentValue > 0 ? 100 : 0;
  return Math.round(((currentValue - lastValue) / lastValue) * 100);
}

function generateDailyTrends(bookings, startDate, endDate) {
  const trends = [];
  const dayMs = 24 * 60 * 60 * 1000;

  for (let date = new Date(startDate); date <= endDate; date.setTime(date.getTime() + dayMs)) {
    const dayStart = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    const dayEnd = new Date(dayStart.getTime() + dayMs);

    const dayBookings = bookings.filter(b => {
      const bookingDate = new Date(b.createdAt);
      return bookingDate >= dayStart && bookingDate < dayEnd;
    });

    const dayRevenue = dayBookings.filter(b => ['completed', 'active'].includes(b.status))
                                 .reduce((sum, b) => sum + b.pricing.totalAmount, 0);

    trends.push({
      date: dayStart.toISOString().split('T')[0],
      bookings: dayBookings.length,
      revenue: dayRevenue
    });
  }

  return trends;
}

// @desc    Confirm payment for booking
// @route   PUT /api/bookings/:id/confirm-payment
// @access  Private
router.put('/:id/confirm-payment', protect, async (req, res) => {
  try {
    const { transactionId, paymentMethod = 'phonepe', paymentProof } = req.body;

    const booking = await Booking.findById(req.params.id)
      .populate('parkingSpot', 'owner title');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Check if user owns this booking
    if (booking.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Not authorized to update this booking'
      });
    }

    // Check if payment is already confirmed
    if (booking.payment.status === 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Payment already confirmed for this booking'
      });
    }

    // Update payment details
    booking.payment.status = 'paid';
    booking.payment.method = paymentMethod;
    booking.payment.transactionId = transactionId;
    booking.payment.paidAt = new Date();

    if (paymentProof) {
      booking.payment.paymentProof = paymentProof;
    }

    // Confirm the booking
    booking.status = 'confirmed';
    booking.confirmedAt = new Date();

    await booking.save();

    // Create admin commission record
    try {
      const existingCommission = await AdminCommission.findOne({ booking: booking._id });

      if (!existingCommission) {
        const commissionData = {
          booking: booking._id,
          parkingSpot: booking.parkingSpot._id,
          owner: booking.parkingSpot.owner,
          bookingAmount: booking.pricing.totalAmount,
          commissionRate: 0.15
        };

        const commission = new AdminCommission(commissionData);
        await commission.save();
        console.log('✅ Commission record created for booking:', booking.bookingId);
      }
    } catch (commissionError) {
      console.error('⚠️ Error creating commission record:', commissionError);
      // Don't fail the payment confirmation if commission creation fails
    }

    // Send notifications
    try {
      await createInAppNotification(
        booking.parkingSpot.owner,
        'New Booking Confirmed',
        `Payment received for booking ${booking.bookingId} at ${booking.parkingSpot.title}`,
        'booking',
        booking._id
      );
    } catch (notificationError) {
      console.error('⚠️ Error sending notification:', notificationError);
    }

    res.json({
      success: true,
      message: 'Payment confirmed successfully',
      booking: {
        id: booking._id,
        bookingId: booking.bookingId,
        status: booking.status,
        payment: booking.payment
      }
    });

  } catch (error) {
    console.error('❌ Error confirming payment:', error);
    res.status(500).json({
      success: false,
      message: 'Server error while confirming payment',
      error: error.message
    });
  }
});

module.exports = router;