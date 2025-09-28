// Database Reset Script
const mongoose = require('mongoose');
require('dotenv').config();

// Import all models
const User = require('./models/User');
const ParkingSpot = require('./models/ParkingSpot');
const Booking = require('./models/Booking');
const Payment = require('./models/Payment');
const AdminCommission = require('./models/AdminCommission');

async function resetDatabase() {
  try {
    console.log('🔄 Connecting to MongoDB...');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Connected to MongoDB');

    console.log('\n🗑️ Starting database reset...');

    // Delete all records from each collection
    const collections = [
      { name: 'Users', model: User },
      { name: 'ParkingSpots', model: ParkingSpot },
      { name: 'Bookings', model: Booking },
      { name: 'Payments', model: Payment },
      { name: 'AdminCommissions', model: AdminCommission }
    ];

    for (const collection of collections) {
      const count = await collection.model.countDocuments();
      if (count > 0) {
        await collection.model.deleteMany({});
        console.log(`✅ Deleted ${count} records from ${collection.name}`);
      } else {
        console.log(`ℹ️ No records found in ${collection.name}`);
      }
    }

    console.log('\n🎉 Database reset completed successfully!');
    console.log('📊 All collections are now empty and ready for new data.');

  } catch (error) {
    console.error('❌ Error during database reset:', error);
  } finally {
    // Close connection
    await mongoose.connection.close();
    console.log('🔌 Database connection closed');
    process.exit(0);
  }
}

// Run the reset
resetDatabase();