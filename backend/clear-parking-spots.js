// Clear All Parking Spots Script
const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const ParkingSpot = require('./models/ParkingSpot');

async function clearParkingSpots() {
  try {
    console.log('🔄 Connecting to MongoDB...');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Connected to MongoDB');

    console.log('\n🗑️ Clearing all parking spots...\n');

    // Count existing parking spots
    const count = await ParkingSpot.countDocuments();
    console.log(`📊 Found ${count} parking spots to delete`);

    if (count === 0) {
      console.log('✅ Database is already clean - no parking spots found');
    } else {
      // Delete all parking spots
      const result = await ParkingSpot.deleteMany({});
      console.log(`✅ Successfully deleted ${result.deletedCount} parking spots`);
    }

    console.log('\n🎉 Parking spots database cleared successfully!');
    console.log('   📝 You can now add your own parking spots');

  } catch (error) {
    console.error('❌ Error clearing parking spots:', error);
  } finally {
    // Close connection
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
    process.exit(0);
  }
}

// Run the script
clearParkingSpots();