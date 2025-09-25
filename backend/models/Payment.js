const mongoose = require('mongoose');

const paymentSchema = new mongoose.Schema({
  booking: {
    type: mongoose.Schema.ObjectId,
    ref: 'Booking',
    required: true
  },
  user: {
    type: mongoose.Schema.ObjectId,
    ref: 'User',
    required: true
  },
  parkingSpot: {
    type: mongoose.Schema.ObjectId,
    ref: 'ParkingSpot',
    required: true
  },

  // Payment Gateway Details
  gateway: {
    type: String,
    enum: ['razorpay', 'stripe', 'cash'],
    default: 'razorpay',
    required: true
  },

  // Razorpay/Stripe IDs
  gatewayOrderId: {
    type: String, // Razorpay order_id or Stripe payment_intent_id
    required: function() { return this.gateway !== 'cash'; }
  },
  gatewayPaymentId: {
    type: String, // Razorpay payment_id or Stripe payment_id
    sparse: true
  },
  gatewaySignature: {
    type: String, // Razorpay signature for verification
    sparse: true
  },

  // Payment Details
  amount: {
    baseAmount: {
      type: Number,
      required: true
    },
    platformFee: {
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
    currency: {
      type: String,
      default: 'INR'
    }
  },

  // Payment Status
  status: {
    type: String,
    enum: ['pending', 'processing', 'completed', 'failed', 'cancelled', 'refunded', 'partially_refunded'],
    default: 'pending'
  },

  // Payment Method (for gateway payments)
  method: {
    type: String,
    enum: ['card', 'netbanking', 'wallet', 'upi', 'cash'],
    required: true
  },

  // Timestamps
  initiatedAt: {
    type: Date,
    default: Date.now
  },
  completedAt: {
    type: Date
  },
  failedAt: {
    type: Date
  },

  // Failure Details
  failureReason: {
    code: String,
    description: String,
    source: String // 'gateway', 'internal', 'user'
  },

  // Refund Information
  refunds: [{
    amount: {
      type: Number,
      required: true
    },
    reason: {
      type: String,
      required: true
    },
    status: {
      type: String,
      enum: ['pending', 'processed', 'failed'],
      default: 'pending'
    },
    gatewayRefundId: String,
    processedAt: Date,
    createdAt: {
      type: Date,
      default: Date.now
    }
  }],

  // Receipt and Invoice
  receipt: {
    number: {
      type: String,
      unique: true,
      sparse: true
    },
    url: String,
    generatedAt: Date
  },

  // Additional Gateway Response Data
  gatewayResponse: {
    type: mongoose.Schema.Types.Mixed
  },

  // Notes and Description
  description: {
    type: String,
    default: function() {
      return `Payment for parking booking`;
    }
  },
  notes: [{
    text: String,
    addedBy: {
      type: mongoose.Schema.ObjectId,
      ref: 'User'
    },
    addedAt: {
      type: Date,
      default: Date.now
    }
  }]
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
paymentSchema.index({ booking: 1 });
paymentSchema.index({ user: 1 });
paymentSchema.index({ status: 1 });
paymentSchema.index({ gateway: 1, gatewayOrderId: 1 });
paymentSchema.index({ gateway: 1, gatewayPaymentId: 1 });
paymentSchema.index({ createdAt: -1 });

// Virtual for total refunded amount
paymentSchema.virtual('totalRefunded').get(function() {
  return this.refunds
    .filter(refund => refund.status === 'processed')
    .reduce((total, refund) => total + refund.amount, 0);
});

// Virtual for net amount (total - refunded)
paymentSchema.virtual('netAmount').get(function() {
  return this.amount.totalAmount - this.totalRefunded;
});

// Generate receipt number
paymentSchema.methods.generateReceiptNumber = function() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const timestamp = Date.now().toString().slice(-6);
  this.receipt.number = `PKS-${year}${month}-${timestamp}`;
  return this.receipt.number;
};

// Check if payment can be refunded
paymentSchema.methods.canBeRefunded = function() {
  return this.status === 'completed' && this.netAmount > 0;
};

// Process refund
paymentSchema.methods.processRefund = function(amount, reason) {
  if (!this.canBeRefunded()) {
    throw new Error('Payment cannot be refunded');
  }

  if (amount > this.netAmount) {
    throw new Error('Refund amount cannot exceed net payment amount');
  }

  this.refunds.push({
    amount,
    reason,
    status: 'pending'
  });

  return this.save();
};

// Update payment status with timestamp
paymentSchema.methods.updateStatus = function(status, additionalData = {}) {
  this.status = status;

  switch (status) {
    case 'completed':
      this.completedAt = new Date();
      if (!this.receipt.number) {
        this.generateReceiptNumber();
        this.receipt.generatedAt = new Date();
      }
      break;
    case 'failed':
      this.failedAt = new Date();
      if (additionalData.failureReason) {
        this.failureReason = additionalData.failureReason;
      }
      break;
  }

  if (additionalData.gatewayResponse) {
    this.gatewayResponse = additionalData.gatewayResponse;
  }

  return this.save();
};

// Pre-save middleware
paymentSchema.pre('save', function(next) {
  // Ensure receipt number is generated for completed payments
  if (this.status === 'completed' && !this.receipt.number) {
    this.generateReceiptNumber();
    this.receipt.generatedAt = new Date();
  }

  // Update completion timestamp
  if (this.isModified('status') && this.status === 'completed' && !this.completedAt) {
    this.completedAt = new Date();
  }

  next();
});

// Static methods
paymentSchema.statics.findByBooking = function(bookingId) {
  return this.findOne({ booking: bookingId });
};

paymentSchema.statics.findByGatewayOrderId = function(gateway, orderId) {
  return this.findOne({ gateway, gatewayOrderId: orderId });
};

paymentSchema.statics.getPaymentStats = function(userId, dateRange = {}) {
  const match = { user: mongoose.Types.ObjectId(userId) };

  if (dateRange.start) {
    match.createdAt = { $gte: new Date(dateRange.start) };
  }
  if (dateRange.end) {
    match.createdAt = { ...match.createdAt, $lte: new Date(dateRange.end) };
  }

  return this.aggregate([
    { $match: match },
    {
      $group: {
        _id: null,
        totalPayments: { $sum: 1 },
        totalAmount: { $sum: '$amount.totalAmount' },
        completedPayments: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, 1, 0] }
        },
        completedAmount: {
          $sum: { $cond: [{ $eq: ['$status', 'completed'] }, '$amount.totalAmount', 0] }
        },
        failedPayments: {
          $sum: { $cond: [{ $eq: ['$status', 'failed'] }, 1, 0] }
        }
      }
    }
  ]);
};

module.exports = mongoose.model('Payment', paymentSchema);