// models/ParkingSpot.js - Enhanced version with image support
const mongoose = require('mongoose');

const parkingSpotSchema = new mongoose.Schema({
  // Basic Information
  title: {
    type: String,
    required: [true, 'Title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [1000, 'Description cannot exceed 1000 characters']
  },
  
  // Owner Information
  owner: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  
  // Location Details (Enhanced)
  location: {
    address: {
      type: String,
      required: [true, 'Address is required']
    },
    city: {
      type: String,
      required: [true, 'City is required']
    },
    state: {
      type: String,
      required: [true, 'State is required']
    },
    pincode: {
      type: String,
      required: [true, 'Pincode is required'],
      match: [/^\d{6}$/, 'Please provide a valid 6-digit pincode']
    },
    coordinates: {
      latitude: {
        type: Number,
        required: [true, 'Latitude is required'],
        min: -90,
        max: 90
      },
      longitude: {
        type: Number,
        required: [true, 'Longitude is required'],
        min: -180,
        max: 180
      }
    },
    // Additional location details
    landmark: String,
    instructions: String // Special directions to find the spot
  },
  
  // Parking Details (Enhanced)
  spotDetails: {
    type: {
      type: String,
      enum: ['car', 'bike', 'both', 'truck', 'rv'],
      default: 'car'
    },
    totalSpots: {
      type: Number,
      required: [true, 'Total spots is required'],
      min: [1, 'At least 1 spot is required'],
      max: [50, 'Cannot exceed 50 spots']
    },
    spotSize: {
      type: String,
      enum: ['compact', 'standard', 'large', 'oversized'],
      default: 'standard'
    },
    surfaceType: {
      type: String,
      enum: ['paved', 'gravel', 'grass', 'dirt'],
      default: 'paved'
    },
    accessType: {
      type: String,
      enum: ['ground-level', 'basement', 'multi-level', 'rooftop'],
      default: 'ground-level'
    }
  },
  
  // Pricing (Enhanced)
  pricing: {
    hourly: {
      type: Number,
      required: [true, 'Hourly rate is required'],
      min: [1, 'Hourly rate must be at least ₹1']
    },
    daily: {
      type: Number,
      required: [true, 'Daily rate is required'],
      min: [1, 'Daily rate must be at least ₹1']
    },
    weekly: {
      type: Number,
      min: 0
    },
    monthly: {
      type: Number,
      min: 0
    },
    // Dynamic pricing
    peakHourMultiplier: {
      type: Number,
      default: 1.0,
      min: 1.0,
      max: 3.0
    },
    eventDayMultiplier: {
      type: Number,
      default: 1.0,
      min: 1.0,
      max: 5.0
    }
  },
  
  // Availability (Enhanced)
  availability: {
    isActive: {
      type: Boolean,
      default: true
    },
    schedule: {
      monday: { start: String, end: String, available: { type: Boolean, default: true } },
      tuesday: { start: String, end: String, available: { type: Boolean, default: true } },
      wednesday: { start: String, end: String, available: { type: Boolean, default: true } },
      thursday: { start: String, end: String, available: { type: Boolean, default: true } },
      friday: { start: String, end: String, available: { type: Boolean, default: true } },
      saturday: { start: String, end: String, available: { type: Boolean, default: true } },
      sunday: { start: String, end: String, available: { type: Boolean, default: true } }
    },
    blackoutDates: [{
      start: Date,
      end: Date,
      reason: String
    }],
    instantBooking: {
      type: Boolean,
      default: true
    },
    advanceBookingDays: {
      type: Number,
      default: 30,
      min: 1,
      max: 365
    }
  },
  
  // Enhanced Features and Amenities
  amenities: {
    security: {
      cctv: { type: Boolean, default: false },
      securityGuard: { type: Boolean, default: false },
      gatedAccess: { type: Boolean, default: false },
      wellLit: { type: Boolean, default: false }
    },
    convenience: {
      covered: { type: Boolean, default: false },
      sheltered: { type: Boolean, default: false },
      evCharging: { type: Boolean, default: false },
      carWash: { type: Boolean, default: false },
      valetService: { type: Boolean, default: false },
      restrooms: { type: Boolean, default: false },
      wheelchairAccessible: { type: Boolean, default: false }
    },
    additional: {
      airportShuttle: { type: Boolean, default: false },
      luggageAssistance: { type: Boolean, default: false },
      keyHandover: { type: Boolean, default: false },
      oversizeVehicles: { type: Boolean, default: false }
    }
  },
  
  // Images (Enhanced) - Multiple images with metadata
  images: [{
    url: {
      type: String,
      required: true
    },
    publicId: {
      type: String,
      required: true
    },
    caption: String,
    isMain: {
      type: Boolean,
      default: false
    },
    uploadedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Verification and Approval
  verification: {
    status: {
      type: String,
      enum: ['pending', 'under-review', 'approved', 'rejected', 'suspended'],
      default: 'pending'
    },
    submittedAt: {
      type: Date,
      default: Date.now
    },
    reviewedAt: Date,
    reviewedBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User'
    },
    rejectionReason: String,
    documents: [{
      type: String,
      url: String,
      verificationStatus: {
        type: String,
        enum: ['pending', 'verified', 'rejected'],
        default: 'pending'
      }
    }]
  },
  
  // Enhanced Rating and Reviews
  rating: {
    average: {
      type: Number,
      default: 0,
      min: 0,
      max: 5
    },
    count: {
      type: Number,
      default: 0
    },
    breakdown: {
      cleanliness: { type: Number, default: 0 },
      security: { type: Number, default: 0 },
      accessibility: { type: Number, default: 0 },
      value: { type: Number, default: 0 },
      location: { type: Number, default: 0 }
    }
  },
  
  // Enhanced Statistics
  stats: {
    totalBookings: {
      type: Number,
      default: 0
    },
    totalEarnings: {
      type: Number,
      default: 0
    },
    averageBookingDuration: {
      type: Number,
      default: 0
    },
    occupancyRate: {
      type: Number,
      default: 0
    },
    repeatCustomers: {
      type: Number,
      default: 0
    },
    views: {
      type: Number,
      default: 0
    },
    lastBookingAt: Date
  },
  
  // Contact and Instructions
  contact: {
    phone: String,
    email: String,
    whatsapp: String,
    preferredContactMethod: {
      type: String,
      enum: ['phone', 'email', 'whatsapp', 'app'],
      default: 'app'
    }
  },

  // PhonePe Payment Details
  paymentDetails: {
    phonepeNumber: {
      type: String,
      match: [/^[6-9]\d{9}$/, 'Please provide a valid PhonePe mobile number']
    },
    upiId: {
      type: String,
      match: [/^[a-zA-Z0-9.\-_]{2,256}@[a-zA-Z]{2,64}$/, 'Please provide a valid UPI ID']
    },
    qrCodeImage: {
      url: String,
      publicId: String
    },
    preferredMethod: {
      type: String,
      enum: ['phonepe', 'upi', 'qr_code'],
      default: 'phonepe'
    },
    merchantName: {
      type: String,
      default: function() {
        return this.owner?.name || 'Parking Owner';
      }
    }
  },
  
  instructions: {
    checkIn: String,
    checkOut: String,
    special: String,
    restrictions: String
  },
  
  // SEO and Marketing
  seo: {
    slug: {
      type: String,
      unique: true
    },
    metaDescription: String,
    keywords: [String]
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better query performance
parkingSpotSchema.index({ 'location.coordinates': '2dsphere' });
parkingSpotSchema.index({ owner: 1 });
parkingSpotSchema.index({ 'availability.isActive': 1 });
parkingSpotSchema.index({ 'spotDetails.type': 1 });
parkingSpotSchema.index({ 'location.city': 1 });
parkingSpotSchema.index({ 'pricing.hourly': 1 });
parkingSpotSchema.index({ 'rating.average': -1 });
parkingSpotSchema.index({ 'stats.totalBookings': -1 });
parkingSpotSchema.index({ createdAt: -1 });
parkingSpotSchema.index({ 'verification.status': 1 });

// Virtual for main image
parkingSpotSchema.virtual('mainImage').get(function() {
  if (!this.images || !Array.isArray(this.images) || this.images.length === 0) {
    return null;
  }
  const mainImg = this.images.find(img => img.isMain);
  return mainImg || this.images[0] || null;
});

// Virtual for amenity list (for backward compatibility)
parkingSpotSchema.virtual('features').get(function() {
  const features = [];

  if (!this.amenities) return features;

  if (this.amenities.security?.cctv) features.push('CCTV Surveillance');
  if (this.amenities.security?.securityGuard) features.push('Security Guard');
  if (this.amenities.security?.wellLit) features.push('Well Lit Area');
  if (this.amenities.convenience?.covered) features.push('Covered Parking');
  if (this.amenities.convenience?.evCharging) features.push('EV Charging');
  if (this.amenities.convenience?.carWash) features.push('Car Washing');
  if (this.amenities.convenience?.valetService) features.push('Valet Service');

  return features;
});

// Virtual for compatibility with existing frontend
parkingSpotSchema.virtual('spotType').get(function() {
  return this.spotDetails?.type || 'standard';
});

parkingSpotSchema.virtual('totalSpots').get(function() {
  return this.spotDetails?.totalSpots || 1;
});

// Pre-save middleware to generate slug
parkingSpotSchema.pre('save', function(next) {
  if (this.isModified('title') && !this.seo.slug) {
    this.seo.slug = this.title.toLowerCase().replace(/[^a-z0-9]/g, '-').replace(/-+/g, '-');
  }
  next();
});

// Methods
parkingSpotSchema.methods.updateRating = function(ratings) {
  const { cleanliness, security, accessibility, value, location } = ratings;
  
  // Calculate new averages
  const count = this.rating.count;
  this.rating.breakdown.cleanliness = ((this.rating.breakdown.cleanliness * count) + cleanliness) / (count + 1);
  this.rating.breakdown.security = ((this.rating.breakdown.security * count) + security) / (count + 1);
  this.rating.breakdown.accessibility = ((this.rating.breakdown.accessibility * count) + accessibility) / (count + 1);
  this.rating.breakdown.value = ((this.rating.breakdown.value * count) + value) / (count + 1);
  this.rating.breakdown.location = ((this.rating.breakdown.location * count) + location) / (count + 1);
  
  // Calculate overall average
  const overallRating = (cleanliness + security + accessibility + value + location) / 5;
  this.rating.average = ((this.rating.average * count) + overallRating) / (count + 1);
  this.rating.count += 1;
  
  return this.save();
};

parkingSpotSchema.methods.isAvailableAt = function(startDate, endDate) {
  // Check if spot is active
  if (!this.availability.isActive || this.verification.status !== 'approved') {
    return false;
  }
  
  // Check blackout dates
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  for (const blackout of this.availability.blackoutDates) {
    if (start <= blackout.end && end >= blackout.start) {
      return false;
    }
  }
  
  // Check weekly schedule
  const days = ['sunday', 'monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday'];
  const dayName = days[start.getDay()];
  const schedule = this.availability.schedule[dayName];
  
  if (!schedule.available) {
    return false;
  }
  
  return true;
};

parkingSpotSchema.methods.addImage = function(imageData) {
  // If this is the first image, make it the main image
  if (this.images.length === 0) {
    imageData.isMain = true;
  }
  
  this.images.push(imageData);
  return this.save();
};

parkingSpotSchema.methods.removeImage = function(imageId) {
  this.images = this.images.filter(img => img._id.toString() !== imageId);
  
  // If we removed the main image, make the first remaining image the main one
  if (this.images.length > 0 && !this.images.some(img => img.isMain)) {
    this.images[0].isMain = true;
  }
  
  return this.save();
};

parkingSpotSchema.methods.incrementStats = function(bookingAmount, duration) {
  this.stats.totalBookings += 1;
  this.stats.totalEarnings += bookingAmount;
  this.stats.lastBookingAt = new Date();
  
  // Update average booking duration
  const totalDuration = (this.stats.averageBookingDuration * (this.stats.totalBookings - 1)) + duration;
  this.stats.averageBookingDuration = totalDuration / this.stats.totalBookings;
  
  return this.save();
};

module.exports = mongoose.model('ParkingSpot', parkingSpotSchema);