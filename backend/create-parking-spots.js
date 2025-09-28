// Create Parking Spots Script
const mongoose = require('mongoose');
require('dotenv').config();

// Import models
const User = require('./models/User');
const ParkingSpot = require('./models/ParkingSpot');

async function createParkingSpots() {
  try {
    console.log('🔄 Connecting to MongoDB...');

    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI, {
      useNewUrlParser: true,
      useUnifiedTopology: true
    });
    console.log('✅ Connected to MongoDB');

    console.log('\n🅿️ Creating sample parking spots...\n');

    // Get all owners
    const owners = await User.find({ role: 'owner' });

    if (owners.length === 0) {
      console.log('❌ No owners found in database!');
      return;
    }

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

    for (let i = 0; i < owners.length && i < parkingSpotTemplates.length; i++) {
      const owner = owners[i];
      const template = parkingSpotTemplates[i];

      const parkingSpot = await ParkingSpot.create({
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

      console.log(`  ✅ ${template.title} (Owner: ${owner.name})`);
    }

    console.log('\n🎉 Parking spots created successfully!');
    console.log(`   🅿️ Created ${Math.min(owners.length, parkingSpotTemplates.length)} parking spots`);

  } catch (error) {
    console.error('❌ Error creating parking spots:', error);
  } finally {
    // Close connection
    await mongoose.connection.close();
    console.log('\n🔌 Database connection closed');
    process.exit(0);
  }
}

// Run the script
createParkingSpots();