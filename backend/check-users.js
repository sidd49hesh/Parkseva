// Check Users Script
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('./models/User');

async function checkUsers() {
  try {
    console.log('🔄 Connecting to MongoDB...');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Connected to MongoDB');

    console.log('\n👥 Checking existing users...\n');

    // Get all users
    const users = await User.find({}).select('name email phone role password');

    if (users.length === 0) {
      console.log('❌ No users found in database!');
    } else {
      console.log(`✅ Found ${users.length} users:`);
      users.forEach((user, index) => {
        console.log(`${index + 1}. ${user.name} (${user.email}) - Role: ${user.role} - Password: ${user.password ? 'SET' : 'MISSING'}`);
      });
    }

    // Test specific user login
    console.log('\n🔍 Testing specific user login...');
    const testUser = await User.findOne({ email: 'arjun.user@test.com' }).select('+password');

    if (!testUser) {
      console.log('❌ User arjun.user@test.com not found!');
    } else {
      console.log('✅ User found:', testUser.name);

      console.log('🔧 Password value type:', typeof testUser.password);
      console.log('🔧 Password value:', testUser.password ? 'EXISTS' : 'NULL/UNDEFINED');

      if (testUser.password) {
        // Test password comparison
        const isMatch = await bcrypt.compare('password123', testUser.password);
        console.log('🔑 Password test result:', isMatch ? '✅ MATCH' : '❌ NO MATCH');
      } else {
        console.log('❌ Password field is null or undefined!');
      }
    }

  } catch (error) {
    console.error('❌ Error checking users:', error);
  } finally {
    // Close connection
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
    process.exit(0);
  }
}

// Run the script
checkUsers();