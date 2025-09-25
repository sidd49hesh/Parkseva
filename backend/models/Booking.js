// Create this new file: models/Booking.js
const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema({
  // References
  user: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  parkingSpot: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'ParkingSpot',
    required: true
  },
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },

  // Booking Details
  bookingId: {
    type: String,
    unique: true
  },
  
  // Time Details
  startDate: {
    type: Date,
    required: true
  },
  endDate: {
    type: Date,
    required: true
  },
  duration: {
    hours: {
      type: Number,
      required: true
    },
    days: {
      type: Number,
      default: 0
    }
  },

  // Vehicle Details
  vehicle: {
    type: {
      type: String,
      enum: ['car', 'bike', 'truck'],
      required: true
    },
    number: {
      type: String,
      required: true,
      uppercase: true
    },
    make: String,
    model: String,
    color: String
  },

  // Pricing
  pricing: {
    baseAmount: {
      type: Number,
      required: true
    },
    adminCommission: {
      type: Number,
      default: 0
    },
    ownerAmount: {
      type: Number,
      default: 0
    },
    taxes: {
      type: Number,
      default: 0
    },
    totalAmount: {
      type: Number,
      required: true
    },
    pricePerHour: {
      type: Number,
      required: true
    }
  },

  // Status
  status: {
    type: String,
    enum: ['pending', 'confirmed', 'active', 'completed', 'cancelled', 'no-show'],
    default: 'pending'
  },

  // Payment
  payment: {
    method: {
      type: String,
      enum: ['cash', 'upi', 'card', 'wallet', 'netbanking', 'phonepe'],
      default: 'cash'
    },
    status: {
      type: String,
      enum: ['pending', 'paid', 'failed', 'refunded'],
      default: 'pending'
    },
    transactionId: String,
    paidAt: Date,
    razorpayOrderId: String,
    razorpayPaymentId: String
  },

  // Check-in/Check-out
  checkin: {
    time: Date,
    photo: String,
    notes: String
  },
  checkout: {
    time: Date,
    photo: String,
    notes: String
  },

  // Additional Info
  specialInstructions: String,
  customerNotes: String,
  ownerNotes: String,

  // Status timestamps
  confirmedAt: Date,

  // Cancellation
  cancellation: {
    reason: String,
    category: {
      type: String,
      enum: ['user_request', 'owner_unavailable', 'emergency', 'weather', 'technical', 'policy_violation', 'other'],
      default: 'user_request'
    },
    cancelledBy: {
      type: String,
      enum: ['user', 'owner', 'admin']
    },
    cancelledAt: Date,
    refundAmount: {
      type: Number,
      default: 0
    },
    refundPolicy: {
      type: String,
      enum: ['full', 'partial', 'none', 'custom'],
      default: 'partial'
    },
    refundPercentage: {
      type: Number,
      min: 0,
      max: 100,
      default: 0
    },
    processingFee: {
      type: Number,
      default: 0
    },
    refundProcessedAt: Date,
    refundStatus: {
      type: String,
      enum: ['pending', 'processed', 'failed', 'not_applicable'],
      default: 'pending'
    }
  },

  // Rating & Review
  rating: {
    userRating: {
      type: Number,
      min: 1,
      max: 5
    },
    ownerRating: {
      type: Number,
      min: 1,
      max: 5
    },
    userReview: String,
    ownerReview: String
  }

}, {
  timestamps: true
});

// Indexes
bookingSchema.index({ user: 1, startDate: -1 });
bookingSchema.index({ parkingSpot: 1, startDate: 1 });
bookingSchema.index({ owner: 1, startDate: -1 });
bookingSchema.index({ status: 1 });
bookingSchema.index({ bookingId: 1 });
bookingSchema.index({ startDate: 1, endDate: 1 });

// Pre-save middleware to generate booking ID and calculate commissions
bookingSchema.pre('save', function(next) {
  if (this.isNew && !this.bookingId) {
    // Generate unique booking ID
    const timestamp = Date.now().toString();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    this.bookingId = `PKS${timestamp.slice(-6)}${random}`;
  }

  // Calculate admin commission and owner amount
  if (this.pricing && this.pricing.baseAmount) {
    if (!this.pricing.adminCommission) {
      this.pricing.adminCommission = Math.round(this.pricing.baseAmount * 0.15); // 15% admin commission
    }
    if (!this.pricing.ownerAmount) {
      this.pricing.ownerAmount = this.pricing.baseAmount - this.pricing.adminCommission;
    }
  }

  next();
});

// Methods
bookingSchema.methods.canBeCancelled = function() {
  const now = new Date();
  const timeDiff = this.startDate.getTime() - now.getTime();
  const hoursDiff = timeDiff / (1000 * 3600);
  
  return ['pending', 'confirmed'].includes(this.status) && hoursDiff > 1;
};

bookingSchema.methods.calculateRefund = function(category = 'user_request', customPercentage = null) {
  if (!this.canBeCancelled()) return { amount: 0, policy: 'none', percentage: 0 };

  const now = new Date();
  const timeDiff = this.startDate.getTime() - now.getTime();
  const hoursDiff = timeDiff / (1000 * 3600);
  const daysDiff = hoursDiff / 24;

  let refundPercentage = 0;
  let policy = 'none';
  let processingFee = 0;

  // Emergency/Owner unavailable - full refund
  if (['emergency', 'owner_unavailable', 'weather', 'technical'].includes(category)) {
    refundPercentage = 100;
    policy = 'full';
  }
  // Policy violation - no refund
  else if (category === 'policy_violation') {
    refundPercentage = 0;
    policy = 'none';
  }
  // Custom percentage (admin override)
  else if (customPercentage !== null && customPercentage >= 0 && customPercentage <= 100) {
    refundPercentage = customPercentage;
    policy = 'custom';
  }
  // Standard user cancellation policy based on timing
  else {
    if (daysDiff >= 7) {
      refundPercentage = 100; // Full refund 7+ days ahead
      policy = 'full';
    } else if (daysDiff >= 3) {
      refundPercentage = 75; // 75% refund 3-7 days ahead
      policy = 'partial';
    } else if (daysDiff >= 1) {
      refundPercentage = 50; // 50% refund 1-3 days ahead
      policy = 'partial';
    } else if (hoursDiff >= 4) {
      refundPercentage = 25; // 25% refund 4-24 hours ahead
      policy = 'partial';
    } else if (hoursDiff >= 1) {
      refundPercentage = 10; // 10% refund 1-4 hours ahead (processing fee coverage)
      policy = 'partial';
    } else {
      refundPercentage = 0; // No refund less than 1 hour
      policy = 'none';
    }
  }

  // Calculate processing fee (₹20 for partial refunds, waived for full refunds)
  if (policy === 'partial' && refundPercentage > 0) {
    processingFee = Math.min(20, this.pricing.totalAmount * 0.05); // ₹20 or 5% whichever is lower
  }

  const grossRefund = Math.round(this.pricing.totalAmount * (refundPercentage / 100));
  const netRefund = Math.max(0, grossRefund - processingFee);

  return {
    amount: netRefund,
    grossAmount: grossRefund,
    processingFee: processingFee,
    policy: policy,
    percentage: refundPercentage,
    timing: {
      hoursDiff: Math.round(hoursDiff * 10) / 10,
      daysDiff: Math.round(daysDiff * 10) / 10
    }
  };
};

// Statics
bookingSchema.statics.findConflictingBookings = function(parkingSpotId, startDate, endDate, excludeBookingId = null) {
  const query = {
    parkingSpot: parkingSpotId,
    status: { $in: ['confirmed', 'active', 'pending'] },
    $or: [
      {
        startDate: { $lt: endDate },
        endDate: { $gt: startDate }
      }
    ]
  };

  if (excludeBookingId) {
    query._id = { $ne: excludeBookingId };
  }

  return this.find(query);
};

// Check if parking spot has available slots for the given time
bookingSchema.statics.checkSlotAvailability = async function(parkingSpotId, startDate, endDate, excludeBookingId = null) {
  const ParkingSpot = require('./ParkingSpot');

  // Get parking spot details
  const parkingSpot = await ParkingSpot.findById(parkingSpotId);
  if (!parkingSpot) {
    throw new Error('Parking spot not found');
  }

  // Get total available slots
  const totalSlots = parkingSpot.spotDetails?.totalSpots || parkingSpot.totalSpots || 1;

  // Find overlapping bookings
  const conflictingBookings = await this.findConflictingBookings(parkingSpotId, startDate, endDate, excludeBookingId);

  // Calculate availability
  const occupiedSlots = conflictingBookings.length;
  const availableSlots = totalSlots - occupiedSlots;

  return {
    isAvailable: availableSlots > 0,
    totalSlots,
    occupiedSlots,
    availableSlots,
    conflictingBookings
  };
};

module.exports = mongoose.model('Booking', bookingSchema);