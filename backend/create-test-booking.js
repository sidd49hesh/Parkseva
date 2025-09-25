const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

// Import models
const Booking = require('./models/Booking');
const ParkingSpot = require('./models/ParkingSpot');
const User = require('./models/User');

async function createTestBooking() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get the parking spot with payment details (kk wagh)
    const parkingSpotId = '68d39bc83847b44a05ee35e4';
    const parkingSpot = await ParkingSpot.findById(parkingSpotId);

    if (!parkingSpot) {
      console.log('❌ Parking spot not found');
      return;
    }

    console.log('✅ Found parking spot:', parkingSpot.title);
    console.log('✅ Payment details configured:', !!parkingSpot.paymentDetails.phonepeNumber);

    // Find a user to create booking for
    const user = await User.findOne({ role: { $ne: 'admin' } });
    if (!user) {
      console.log('❌ No user found');
      return;
    }

    console.log('✅ Found user:', user.name);

    // Create a test booking
    const startDate = new Date();
    startDate.setDate(startDate.getDate() + 1); // Tomorrow
    const endDate = new Date(startDate);
    endDate.setHours(endDate.getHours() + 3); // 3 hours duration

    const bookingData = {
      user: user._id,
      parkingSpot: parkingSpot._id,
      owner: parkingSpot.owner,
      startDate,
      endDate,
      duration: {
        hours: 3,
        days: 0
      },
      vehicle: {
        type: 'car',
        number: 'MH12AB1234',
        make: 'Honda',
        model: 'City',
        color: 'White'
      },
      pricing: {
        baseAmount: parkingSpot.pricing.hourly * 3, // 3 hours
        pricePerHour: parkingSpot.pricing.hourly,
        totalAmount: parkingSpot.pricing.hourly * 3
      },
      status: 'pending',
      payment: {
        method: 'phonepe',
        status: 'pending'
      },
      specialInstructions: 'Test booking for payment testing'
    };

    const booking = new Booking(bookingData);
    const savedBooking = await booking.save();

    console.log('✅ Created test booking:');
    console.log('- Booking ID:', savedBooking.bookingId);
    console.log('- Status:', savedBooking.status);
    console.log('- Total Amount:', savedBooking.pricing.totalAmount);
    console.log('- Payment Status:', savedBooking.payment.status);
    console.log('- Start Date:', savedBooking.startDate);
    console.log('- End Date:', savedBooking.endDate);

  } catch (error) {
    console.error('❌ Error creating test booking:', error);
  } finally {
    // Close connection
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

createTestBooking();