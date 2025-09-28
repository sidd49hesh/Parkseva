const mongoose = require('mongoose');
const Booking = require('./models/Booking');
require('dotenv').config();

async function testBookingDetails() {
  try {
    console.log('🔗 Connecting to MongoDB...');
    await mongoose.connect(process.env.MONGO_URI);
    console.log('✅ Connected to MongoDB');

    // Find a recent booking
    const booking = await Booking.findOne()
      .populate('user', 'name email')
      .populate('parkingSpot', 'title location images')
      .populate('owner', 'name email')
      .sort({ createdAt: -1 });

    if (!booking) {
      console.log('❌ No bookings found');
      return;
    }

    console.log('✅ Found booking:', {
      bookingId: booking.bookingId,
      id: booking._id,
      status: booking.status,
      user: booking.user?.name,
      parkingSpot: booking.parkingSpot?.title,
      owner: booking.owner?.name,
      hasImages: booking.parkingSpot?.images?.length || 0
    });

    // Test the canBeCancelled method
    console.log('🧪 Testing canBeCancelled method...');
    try {
      const canCancel = booking.canBeCancelled();
      console.log('✅ canBeCancelled works:', canCancel);
    } catch (error) {
      console.log('❌ canBeCancelled error:', error.message);
    }

    console.log('🔚 Test completed successfully');
  } catch (error) {
    console.error('❌ Test failed:', error);
  } finally {
    await mongoose.disconnect();
    process.exit(0);
  }
}

testBookingDetails();