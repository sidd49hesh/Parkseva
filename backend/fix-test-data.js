// Fix Test Data Script - Use User.create() properly
const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./models/User');
const ParkingSpot = require('./models/ParkingSpot');

async function fixTestData() {
  try {
    console.log('🔄 Connecting to MongoDB...');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Connected to MongoDB');

    console.log('\n🗑️ Clearing existing data...');

    // Clear existing data
    await User.deleteMany({});
    await ParkingSpot.deleteMany({});

    console.log('✅ Existing data cleared');

    console.log('\n👥 Creating test users and owners using User.create()...\n');

    // Define test data
    const testOwners = [
      {
        name: 'Rajesh Kumar',
        email: 'rajesh.owner@test.com',
        phone: '9876543210',
        password: 'password123',
        role: 'owner'
      },
      {
        name: 'Priya Sharma',
        email: 'priya.owner@test.com',
        phone: '9876543211',
        password: 'password123',
        role: 'owner'
      },
      {
        name: 'Amit Singh',
        email: 'amit.owner@test.com',
        phone: '9876543212',
        password: 'password123',
        role: 'owner'
      },
      {
        name: 'Sneha Patel',
        email: 'sneha.owner@test.com',
        phone: '9876543213',
        password: 'password123',
        role: 'owner'
      },
      {
        name: 'Vikram Gupta',
        email: 'vikram.owner@test.com',
        phone: '9876543214',
        password: 'password123',
        role: 'owner'
      }
    ];

    const testUsers = [
      {
        name: 'Arjun Verma',
        email: 'arjun.user@test.com',
        phone: '9876543220',
        password: 'password123',
        role: 'seeker'
      },
      {
        name: 'Kavya Reddy',
        email: 'kavya.user@test.com',
        phone: '9876543221',
        password: 'password123',
        role: 'seeker'
      },
      {
        name: 'Rohit Jain',
        email: 'rohit.user@test.com',
        phone: '9876543222',
        password: 'password123',
        role: 'seeker'
      },
      {
        name: 'Ananya Das',
        email: 'ananya.user@test.com',
        phone: '9876543223',
        password: 'password123',
        role: 'seeker'
      },
      {
        name: 'Karan Mehta',
        email: 'karan.user@test.com',
        phone: '9876543224',
        password: 'password123',
        role: 'seeker'
      },
      {
        name: 'Pooja Agarwal',
        email: 'pooja.user@test.com',
        phone: '9876543225',
        password: 'password123',
        role: 'seeker'
      },
      {
        name: 'Siddharth Roy',
        email: 'siddharth.user@test.com',
        phone: '9876543226',
        password: 'password123',
        role: 'seeker'
      },
      {
        name: 'Ritika Shah',
        email: 'ritika.user@test.com',
        phone: '9876543227',
        password: 'password123',
        role: 'seeker'
      },
      {
        name: 'Abhishek Tiwari',
        email: 'abhishek.user@test.com',
        phone: '9876543228',
        password: 'password123',
        role: 'seeker'
      },
      {
        name: 'Nidhi Kapoor',
        email: 'nidhi.user@test.com',
        phone: '9876543229',
        password: 'password123',
        role: 'seeker'
      }
    ];

    // Create owners using User.create() - this will trigger pre-save middleware
    console.log('🏢 Creating 5 test owners...');
    const createdOwners = await User.create(testOwners);
    createdOwners.forEach(owner => {
      console.log(`  ✅ ${owner.name} (${owner.email})`);
    });

    // Create users using User.create() - this will trigger pre-save middleware
    console.log('\n👤 Creating 10 test users...');
    const createdUsers = await User.create(testUsers);
    createdUsers.forEach(user => {
      console.log(`  ✅ ${user.name} (${user.email})`);
    });

    // Test login immediately
    console.log('\n🧪 Testing login for created user...');
    const testUser = await User.findOne({ email: 'arjun.user@test.com' }).select('+password');
    if (testUser) {
      const isMatch = await testUser.comparePassword('password123');
      console.log('🔑 Password test result:', isMatch ? '✅ MATCH - LOGIN WILL WORK!' : '❌ NO MATCH - LOGIN WILL FAIL');
    }

    console.log('\n🎉 Test data fixed successfully!');
    console.log('\n📋 Summary:');
    console.log(`   👥 Created ${createdUsers.length} test users`);
    console.log(`   🏢 Created ${createdOwners.length} test owners`);

    console.log('\n🔑 Login Credentials:');
    console.log('\n👥 USERS (role: seeker):');
    testUsers.forEach(user => {
      console.log(`   Email: ${user.email} | Password: password123`);
    });

    console.log('\n🏢 OWNERS (role: owner):');
    testOwners.forEach(owner => {
      console.log(`   Email: ${owner.email} | Password: password123`);
    });

  } catch (error) {
    console.error('❌ Error fixing test data:', error);
  } finally {
    // Close connection
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
    process.exit(0);
  }
}

// Run the script
fixTestData();