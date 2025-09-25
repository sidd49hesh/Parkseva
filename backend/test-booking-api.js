const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

// Import models
const Booking = require('./models/Booking');
const User = require('./models/User');
const ParkingSpot = require('./models/ParkingSpot');

async function testBookingAPI() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find a user
    const user = await User.findOne({ role: { $ne: 'admin' } });
    if (!user) {
      console.log('❌ No user found');
      return;
    }

    console.log('✅ Found user:', user.name);

    // Simulate the exact API call that MyBookingsPage makes
    console.log('\n📋 Testing API call: GET /api/bookings/my');
    console.log('This simulates what the frontend receives...\n');

    const bookings = await Booking.find({ user: user._id })
      .populate('parkingSpot', 'title location pricing paymentDetails images')
      .populate('owner', 'name phone')
      .sort({ startDate: -1 })
      .lean();

    console.log(`✅ Found ${bookings.length} bookings`);

    if (bookings.length > 0) {
      const booking = bookings[0]; // Get the first booking
      console.log('\n📝 Sample booking data (what PhonePePayment component receives):');
      console.log('- Booking ID:', booking.bookingId);
      console.log('- Status:', booking.status);
      console.log('- Parking Spot Title:', booking.parkingSpot?.title);
      console.log('- Payment Details Object:', booking.parkingSpot?.paymentDetails ? 'EXISTS' : 'MISSING');

      if (booking.parkingSpot?.paymentDetails) {
        console.log('\n💳 Payment Details:');
        console.log('- PhonePe Number:', booking.parkingSpot.paymentDetails.phonepeNumber || 'MISSING');
        console.log('- UPI ID:', booking.parkingSpot.paymentDetails.upiId || 'MISSING');
        console.log('- QR Code URL:', booking.parkingSpot.paymentDetails.qrCodeImage?.url || 'MISSING');
        console.log('- Preferred Method:', booking.parkingSpot.paymentDetails.preferredMethod || 'MISSING');

        console.log('\n🧪 Component Condition Tests:');
        console.log('- Has PhonePe?', !!booking.parkingSpot.paymentDetails.phonepeNumber);
        console.log('- Has UPI?', !!booking.parkingSpot.paymentDetails.upiId);
        console.log('- Has QR Code?', !!booking.parkingSpot.paymentDetails.qrCodeImage?.url);

        const hasAnyPaymentMethod =
          booking.parkingSpot.paymentDetails.phonepeNumber ||
          booking.parkingSpot.paymentDetails.upiId ||
          booking.parkingSpot.paymentDetails.qrCodeImage?.url;

        console.log('- Should Show Payment Methods?', hasAnyPaymentMethod);
        console.log('- Should Show Warning?', !hasAnyPaymentMethod);
      } else {
        console.log('❌ No paymentDetails found in parkingSpot');
      }

      // Show the contact phone from parking spot
      console.log('\n📞 Contact Info:');
      console.log('- Parking Spot Contact:', booking.parkingSpot?.contact?.phone || 'N/A');
      console.log('- Owner Phone:', booking.owner?.phone || 'N/A');
    }

  } catch (error) {
    console.error('❌ Error testing booking API:', error);
  } finally {
    // Close connection
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

testBookingAPI();