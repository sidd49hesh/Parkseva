const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

// Import models
const Booking = require('./models/Booking');
const ParkingSpot = require('./models/ParkingSpot');
const User = require('./models/User');

async function testGetBookingById() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Find our test booking
    const testBooking = await Booking.findOne({ bookingId: 'PKS156418967' });

    if (!testBooking) {
      console.log('❌ Test booking not found');
      return;
    }

    console.log('✅ Found test booking:', testBooking.bookingId);

    // Test the exact API call that frontend will make
    console.log('\n📋 Testing API call: GET /api/bookings/:id');
    console.log('This simulates getBookingById...\n');

    const booking = await Booking.findById(testBooking._id)
      .populate('user', 'name email phone')
      .populate('parkingSpot', 'title description location contact images paymentDetails')
      .populate('owner', 'name email phone');

    console.log('✅ Booking retrieved with full population');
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

      console.log('- Should Show Payment Methods?', !!hasAnyPaymentMethod);
      console.log('- Should Show Warning?', !hasAnyPaymentMethod);
    } else {
      console.log('❌ No paymentDetails found in parkingSpot');
    }

    console.log('\n📞 Contact Info:');
    console.log('- Parking Spot Contact:', booking.parkingSpot?.contact?.phone || 'N/A');
    console.log('- Owner Phone:', booking.owner?.phone || 'N/A');

  } catch (error) {
    console.error('❌ Error testing get booking by id:', error);
  } finally {
    // Close connection
    await mongoose.disconnect();
    console.log('\n🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

testGetBookingById();