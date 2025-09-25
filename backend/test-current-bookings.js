const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

// Import models
const Booking = require('./models/Booking');
const User = require('./models/User');
const ParkingSpot = require('./models/ParkingSpot');

async function testCurrentBookings() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Get all users (non-admin)
    const users = await User.find({ role: { $ne: 'admin' } });
    console.log(`✅ Found ${users.length} users`);

    for (const user of users) {
      console.log(`\n👤 User: ${user.name} (${user.email})`);

      // Get bookings for this user (same as frontend API call)
      const bookings = await Booking.find({ user: user._id })
        .populate('parkingSpot', 'title location pricing paymentDetails images')
        .populate('owner', 'name phone')
        .sort({ startDate: -1 })
        .lean();

      console.log(`📋 Found ${bookings.length} bookings for ${user.name}`);

      bookings.forEach((booking, index) => {
        const needsPayment = booking.status === 'pending' && booking.payment?.status !== 'paid';

        console.log(`\n  ${index + 1}. Booking: ${booking.bookingId}`);
        console.log(`     Status: ${booking.status}`);
        console.log(`     Payment Status: ${booking.payment?.status || 'N/A'}`);
        console.log(`     Needs Payment: ${needsPayment ? '✅ YES' : '❌ NO'}`);
        console.log(`     Amount: ₹${booking.pricing?.totalAmount || 0}`);
        console.log(`     Parking Spot: ${booking.parkingSpot?.title || 'N/A'}`);

        if (booking.parkingSpot?.paymentDetails) {
          console.log(`     💳 Payment Details Available:`);
          console.log(`       - PhonePe: ${booking.parkingSpot.paymentDetails.phonepeNumber || 'N/A'}`);
          console.log(`       - UPI: ${booking.parkingSpot.paymentDetails.upiId || 'N/A'}`);
          console.log(`       - QR Code: ${booking.parkingSpot.paymentDetails.qrCodeImage?.url ? 'YES' : 'NO'}`);
        } else {
          console.log(`     ❌ No payment details available`);
        }
      });
    }

  } catch (error) {
    console.error('❌ Error testing current bookings:', error);
  } finally {
    // Close connection
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

testCurrentBookings();