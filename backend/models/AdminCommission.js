// src/models/AdminCommission.js
const mongoose = require('mongoose');

const adminCommissionSchema = new mongoose.Schema({
  // Reference to booking
  booking: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Booking',
    required: true,
    unique: true // One commission record per booking
  },

  // Reference to parking spot and owner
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

  // Commission Details
  bookingAmount: {
    type: Number,
    required: true
  },
  commissionRate: {
    type: Number,
    default: 0.15, // 15%
    min: 0,
    max: 1
  },
  commissionAmount: {
    type: Number,
    required: true
  },
  ownerAmount: {
    type: Number,
    required: true
  },

  // Payment Tracking
  status: {
    type: String,
    enum: ['pending', 'collected', 'waived', 'disputed'],
    default: 'pending'
  },
  collectedAt: Date,
  collectionMethod: {
    type: String,
    enum: ['automatic', 'manual', 'invoice', 'adjustment'],
    default: 'manual'
  },

  // Collection Details
  paymentReference: String,
  notes: String,

  // Dispute Information
  dispute: {
    reason: String,
    status: {
      type: String,
      enum: ['open', 'resolved', 'closed']
    },
    raisedAt: Date,
    resolvedAt: Date
  },

  // Financial Period
  financialMonth: {
    type: String,
    required: true // Format: "2025-01"
  },
  financialYear: {
    type: Number,
    required: true
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for efficient queries
adminCommissionSchema.index({ booking: 1 });
adminCommissionSchema.index({ owner: 1, createdAt: -1 });
adminCommissionSchema.index({ status: 1, createdAt: -1 });
adminCommissionSchema.index({ financialMonth: 1, financialYear: 1 });
adminCommissionSchema.index({ collectedAt: -1 });

// Virtual for collection status
adminCommissionSchema.virtual('isCollected').get(function() {
  return this.status === 'collected';
});

// Virtual for overdue status (pending for more than 30 days)
adminCommissionSchema.virtual('isOverdue').get(function() {
  if (this.status !== 'pending') return false;
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
  return this.createdAt < thirtyDaysAgo;
});

// Pre-save middleware
adminCommissionSchema.pre('save', function(next) {
  if (this.isNew) {
    // Set financial period
    const date = new Date();
    this.financialYear = date.getFullYear();
    this.financialMonth = `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}`;

    // Calculate commission if not set
    if (!this.commissionAmount) {
      this.commissionAmount = Math.round(this.bookingAmount * this.commissionRate);
    }
    if (!this.ownerAmount) {
      this.ownerAmount = this.bookingAmount - this.commissionAmount;
    }
  }

  // Set collection timestamp
  if (this.isModified('status') && this.status === 'collected' && !this.collectedAt) {
    this.collectedAt = new Date();
  }

  next();
});

// Methods
adminCommissionSchema.methods.markAsCollected = function(collectionMethod = 'manual', paymentReference = '', notes = '') {
  this.status = 'collected';
  this.collectedAt = new Date();
  this.collectionMethod = collectionMethod;
  this.paymentReference = paymentReference;
  if (notes) this.notes = notes;
  return this.save();
};

adminCommissionSchema.methods.raiseDispute = function(reason) {
  this.dispute = {
    reason: reason,
    status: 'open',
    raisedAt: new Date()
  };
  this.status = 'disputed';
  return this.save();
};

// Statics
adminCommissionSchema.statics.getMonthlyReport = function(year, month) {
  const monthKey = `${year}-${String(month).padStart(2, '0')}`;

  return this.aggregate([
    { $match: { financialMonth: monthKey } },
    {
      $group: {
        _id: '$status',
        count: { $sum: 1 },
        totalCommission: { $sum: '$commissionAmount' },
        totalBookingAmount: { $sum: '$bookingAmount' }
      }
    }
  ]);
};

adminCommissionSchema.statics.getOwnerCommissions = function(ownerId, startDate, endDate) {
  const match = { owner: mongoose.Types.ObjectId(ownerId) };

  if (startDate) {
    match.createdAt = { $gte: new Date(startDate) };
  }
  if (endDate) {
    match.createdAt = { ...match.createdAt, $lte: new Date(endDate) };
  }

  return this.find(match)
    .populate('booking', 'bookingId startDate endDate')
    .populate('parkingSpot', 'title')
    .sort({ createdAt: -1 });
};

adminCommissionSchema.statics.getTotalPendingCommission = function() {
  return this.aggregate([
    { $match: { status: 'pending' } },
    {
      $group: {
        _id: null,
        totalPending: { $sum: '$commissionAmount' },
        count: { $sum: 1 }
      }
    }
  ]);
};

module.exports = mongoose.model('AdminCommission', adminCommissionSchema);