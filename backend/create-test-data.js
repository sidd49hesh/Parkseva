// Create Test Data Script
const mongoose = require('mongoose');
const bcrypt = require('bcryptjs');
require('dotenv').config();

// Import models
const User = require('./models/User');
const ParkingSpot = require('./models/ParkingSpot');

async function createTestData() {
  try {
    console.log('🔄 Connecting to MongoDB...');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Connected to MongoDB');

    console.log('\n👥 Creating test users and owners...\n');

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

    // Create owners
    console.log('🏢 Creating 5 test owners...');
    const createdOwners = [];
    for (let i = 0; i < testOwners.length; i++) {
      const owner = testOwners[i];

      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(owner.password, salt);

      const newOwner = new User({
        name: owner.name,
        email: owner.email,
        phone: owner.phone,
        password: hashedPassword,
        role: owner.role
      });

      const savedOwner = await newOwner.save();
      createdOwners.push(savedOwner);
      console.log(`  ✅ ${owner.name} (${owner.email})`);
    }

    // Create users
    console.log('\n👤 Creating 10 test users...');
    const createdUsers = [];
    for (let i = 0; i < testUsers.length; i++) {
      const user = testUsers[i];

      // Hash password
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(user.password, salt);

      const newUser = new User({
        name: user.name,
        email: user.email,
        phone: user.phone,
        password: hashedPassword,
        role: user.role
      });

      const savedUser = await newUser.save();
      createdUsers.push(savedUser);
      console.log(`  ✅ ${user.name} (${user.email})`);
    }

    // Create sample parking spots for each owner
    console.log('\n🅿️ Creating sample parking spots...');

    const parkingSpotTemplates = [
      {
        title: 'City Center Mall Parking',
        description: 'Secure covered parking near shopping mall with 24/7 security',
        location: {
          address: '123 MG Road, Connaught Place',
          city: 'New Delhi',
          state: 'Delhi',
          pincode: '110001',
          latitude: 28.6321,
          longitude: 77.2194,
          coordinates: { latitude: 28.6321, longitude: 77.2194 },
          landmark: 'Near Metro Station'
        }
      },
      {
        title: 'Business District Parking',
        description: 'Premium parking space in commercial area with covered parking',
        location: {
          address: '456 Brigade Road, Bangalore',
          city: 'Bangalore',
          state: 'Karnataka',
          pincode: '560025',
          latitude: 12.9716,
          longitude: 77.5946,
          coordinates: { latitude: 12.9716, longitude: 77.5946 },
          landmark: 'Opposite Tech Park'
        }
      },
      {
        title: 'Airport Terminal Parking',
        description: 'Convenient parking near airport with shuttle service',
        location: {
          address: '789 Airport Road, Gurgaon',
          city: 'Gurgaon',
          state: 'Haryana',
          pincode: '122016',
          latitude: 28.4595,
          longitude: 77.0266,
          coordinates: { latitude: 28.4595, longitude: 77.0266 },
          landmark: 'IGI Airport Terminal 3'
        }
      },
      {
        title: 'Beach View Parking',
        description: 'Parking spot with beautiful sea view, perfect for tourists',
        location: {
          address: '321 Marine Drive, Mumbai',
          city: 'Mumbai',
          state: 'Maharashtra',
          pincode: '400020',
          latitude: 18.9388,
          longitude: 72.8289,
          coordinates: { latitude: 18.9388, longitude: 72.8289 },
          landmark: 'Near Gateway of India'
        }
      },
      {
        title: 'University Campus Parking',
        description: 'Safe parking for students and visitors in university area',
        location: {
          address: '654 University Road, Pune',
          city: 'Pune',
          state: 'Maharashtra',
          pincode: '411007',
          latitude: 18.5074,
          longitude: 73.8077,
          coordinates: { latitude: 18.5074, longitude: 73.8077 },
          landmark: 'Pune University Main Gate'
        }
      }
    ];

    for (let i = 0; i < createdOwners.length; i++) {
      const owner = createdOwners[i];
      const template = parkingSpotTemplates[i];

      const parkingSpot = new ParkingSpot({
        title: template.title,
        description: template.description,
        location: template.location,
        contact: {
          phone: owner.phone,
          email: owner.email
        },
        pricing: {
          hourly: Math.floor(Math.random() * 50) + 20, // Random between 20-70
          daily: Math.floor(Math.random() * 200) + 100, // Random between 100-300
          monthly: Math.floor(Math.random() * 2000) + 1000 // Random between 1000-3000
        },
        availability: {
          alwaysOpen: true,
          timeSlots: []
        },
        spotDetails: {
          totalSpots: Math.floor(Math.random() * 10) + 5, // Random between 5-15
          coveredSpots: Math.floor(Math.random() * 5) + 2,
          vehicleTypes: ['car', 'bike'],
          features: ['covered', 'security', 'cctv']
        },
        amenities: ['security', 'lighting', 'washroom'],
        instructions: 'Please park in designated areas only. Contact owner for any issues.',
        images: [],
        owner: owner._id,
        isActive: true,
        paymentDetails: {
          phonepeNumber: owner.phone,
          upiId: `${owner.name.toLowerCase().replace(' ', '')}@paytm`,
          preferredMethod: 'phonepe',
          merchantName: `${owner.name} Parking`
        }
      });

      const savedSpot = await parkingSpot.save();
      console.log(`  ✅ ${template.title} (Owner: ${owner.name})`);
    }

    console.log('\n🎉 Test data creation completed successfully!');
    console.log('\n📋 Summary:');
    console.log(`   👥 Created ${createdUsers.length} test users`);
    console.log(`   🏢 Created ${createdOwners.length} test owners`);
    console.log(`   🅿️ Created ${createdOwners.length} parking spots`);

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
    console.error('❌ Error creating test data:', error);
  } finally {
    // Close connection
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
    process.exit(0);
  }
}

// Run the script
createTestData();