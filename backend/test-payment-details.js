const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

// Import the ParkingSpot model
const ParkingSpot = require('./models/ParkingSpot');

async function updateParkingSpotPaymentDetails() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Update the "kk wagh" parking spot with complete payment details
    const spotId = '68d39bc83847b44a05ee35e4'; // kk wagh spot

    const result = await ParkingSpot.findByIdAndUpdate(
      spotId,
      {
        $set: {
          'paymentDetails.phonepeNumber': '9876543210',
          'paymentDetails.upiId': 'test@phonepe',
          'paymentDetails.qrCodeImage': {
            url: 'https://via.placeholder.com/200x200.png?text=QR+Code',
            publicId: 'sample-qr-code'
          },
          'paymentDetails.preferredMethod': 'phonepe',
          'paymentDetails.merchantName': 'Test Parking Owner'
        }
      },
      { new: true }
    );

    if (result) {
      console.log('✅ Updated parking spot with payment details:');
      console.log('- PhonePe Number:', result.paymentDetails.phonepeNumber);
      console.log('- UPI ID:', result.paymentDetails.upiId);
      console.log('- QR Code URL:', result.paymentDetails.qrCodeImage?.url);
      console.log('- Preferred Method:', result.paymentDetails.preferredMethod);
    } else {
      console.log('❌ Parking spot not found');
    }

  } catch (error) {
    console.error('❌ Error updating payment details:', error);
  } finally {
    // Close connection
    await mongoose.disconnect();
    console.log('🔌 Disconnected from MongoDB');
    process.exit(0);
  }
}

updateParkingSpotPaymentDetails();