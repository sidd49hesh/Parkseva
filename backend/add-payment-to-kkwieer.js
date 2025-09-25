const mongoose = require('mongoose');
const dotenv = require('dotenv');

dotenv.config();

// Import the ParkingSpot model
const ParkingSpot = require('./models/ParkingSpot');

async function addPaymentToKKWIEER() {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Update the "KKWIEER" parking spot with complete payment details
    const result = await ParkingSpot.findOneAndUpdate(
      { title: 'KKWIEER' },
      {
        $set: {
          'paymentDetails.phonepeNumber': '9876543210',
          'paymentDetails.upiId': 'kkwieer@phonepe',
          'paymentDetails.qrCodeImage': {
            url: 'https://via.placeholder.com/200x200.png?text=KKWIEER+QR',
            publicId: 'kkwieer-qr-code'
          },
          'paymentDetails.preferredMethod': 'phonepe',
          'paymentDetails.merchantName': 'KKWIEER Parking'
        }
      },
      { new: true }
    );

    if (result) {
      console.log('✅ Updated KKWIEER parking spot with payment details:');
      console.log('- Title:', result.title);
      console.log('- PhonePe Number:', result.paymentDetails.phonepeNumber);
      console.log('- UPI ID:', result.paymentDetails.upiId);
      console.log('- QR Code URL:', result.paymentDetails.qrCodeImage?.url);
      console.log('- Preferred Method:', result.paymentDetails.preferredMethod);
    } else {
      console.log('❌ KKWIEER parking spot not found');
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

addPaymentToKKWIEER();