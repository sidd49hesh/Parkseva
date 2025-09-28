const mongoose = require('mongoose');
const User = require('./models/User');
const ParkingSpot = require('./models/ParkingSpot');
require('dotenv').config();

const createOwnerParkingSpots = async () => {
  try {
    // Connect to MongoDB
    await mongoose.connect(process.env.MONGODB_URI || 'mongodb://localhost:27017/parkseva');
    console.log('✅ Connected to MongoDB');

    // Find all users with role 'owner'
    const owners = await User.find({ role: 'owner' });
    console.log(`📊 Found ${owners.length} owners in database`);

    if (owners.length === 0) {
      console.log('❌ No owners found in database');
      return;
    }

    // Sample parking spot data templates
    const spotTemplates = [
      {
        title: "Secure Downtown Parking",
        description: "Safe and convenient parking spot in the heart of the city. Perfect for office goers and shoppers. Well-lit area with CCTV surveillance.",
        location: {
          address: "123 MG Road, City Center",
          city: "Nashik",
          state: "Maharashtra",
          pincode: "422001",
          coordinates: { latitude: 19.9975, longitude: 73.7898 }
        },
        amenities: {
          security: { cctv: true, wellLit: true },
          convenience: { covered: true }
        }
      },
      {
        title: "Budget Friendly Parking",
        description: "Affordable parking solution near shopping areas and restaurants. Open air parking with basic security measures.",
        location: {
          address: "456 College Road, Nashik Road",
          city: "Nashik",
          state: "Maharashtra",
          pincode: "422005",
          coordinates: { latitude: 19.9615, longitude: 73.7910 }
        },
        amenities: {
          security: { wellLit: true },
          convenience: {}
        }
      },
      {
        title: "Premium Covered Parking",
        description: "High-end covered parking facility with premium amenities. Ideal for luxury vehicles and long-term parking.",
        location: {
          address: "789 Mumbai Naka, Pathardi Phata",
          city: "Nashik",
          state: "Maharashtra",
          pincode: "422009",
          coordinates: { latitude: 19.9822, longitude: 73.7644 }
        },
        amenities: {
          security: { cctv: true, securityGuard: true, wellLit: true },
          convenience: { covered: true, carWash: true }
        }
      },
      {
        title: "Mall Parking Space",
        description: "Convenient parking near popular shopping mall and entertainment center. Easy access to restaurants and shops.",
        location: {
          address: "321 Gangapur Road, Vadgaon",
          city: "Nashik",
          state: "Maharashtra",
          pincode: "422013",
          coordinates: { latitude: 20.0059, longitude: 73.7785 }
        },
        amenities: {
          security: { cctv: true, wellLit: true },
          convenience: { covered: false }
        }
      },
      {
        title: "Railway Station Parking",
        description: "Strategic parking location near railway station. Perfect for travelers and commuters. Secure and monitored 24/7.",
        location: {
          address: "654 Station Road, Nashik",
          city: "Nashik",
          state: "Maharashtra",
          pincode: "422001",
          coordinates: { latitude: 19.9973, longitude: 73.7957 }
        },
        amenities: {
          security: { cctv: true, securityGuard: true, wellLit: true },
          convenience: {}
        }
      }
    ];

    // Create parking spots for each owner
    let createdCount = 0;

    for (let i = 0; i < owners.length; i++) {
      const owner = owners[i];

      // Check if owner already has parking spots
      const existingSpots = await ParkingSpot.find({ owner: owner._id });
      if (existingSpots.length > 0) {
        console.log(`⚠️  Owner ${owner.name} already has ${existingSpots.length} parking spot(s). Skipping...`);
        continue;
      }

      // Select a template (cycle through available templates)
      const template = spotTemplates[i % spotTemplates.length];

      // Add some variation to coordinates for different owners using same template
      const latVariation = (Math.random() - 0.5) * 0.01; // ±0.005 degrees
      const lngVariation = (Math.random() - 0.5) * 0.01; // ±0.005 degrees

      const parkingSpotData = {
        title: template.title,
        description: template.description,
        owner: owner._id,
        location: {
          ...template.location,
          coordinates: {
            latitude: template.location.coordinates.latitude + latVariation,
            longitude: template.location.coordinates.longitude + lngVariation
          }
        },
        spotDetails: {
          type: 'car',
          totalSpots: Math.floor(Math.random() * 5) + 1, // 1-5 spots
          spotSize: 'standard',
          surfaceType: 'paved',
          accessType: 'ground-level'
        },
        pricing: {
          hourly: 10 + Math.floor(Math.random() * 20), // ₹10-30 per hour
          daily: 50 + Math.floor(Math.random() * 100), // ₹50-150 per day
          weekly: 300 + Math.floor(Math.random() * 200), // ₹300-500 per week
          monthly: 1000 + Math.floor(Math.random() * 1000) // ₹1000-2000 per month
        },
        availability: {
          isActive: true,
          schedule: {
            monday: { start: '06:00', end: '22:00', available: true },
            tuesday: { start: '06:00', end: '22:00', available: true },
            wednesday: { start: '06:00', end: '22:00', available: true },
            thursday: { start: '06:00', end: '22:00', available: true },
            friday: { start: '06:00', end: '22:00', available: true },
            saturday: { start: '08:00', end: '20:00', available: true },
            sunday: { start: '08:00', end: '20:00', available: true }
          },
          instantBooking: true,
          advanceBookingDays: 30
        },
        amenities: template.amenities,
        images: [], // No images for now
        contact: {
          phone: owner.phone || '',
          email: owner.email || ''
        },
        instructions: {
          checkIn: 'Please call the owner upon arrival',
          checkOut: 'Ensure the parking space is clean before leaving',
          special: 'Follow traffic rules within the premises'
        },
        verification: {
          status: 'approved' // Auto-approve for this setup
        },
        rating: {
          average: 4 + Math.random(), // Random rating between 4-5
          count: Math.floor(Math.random() * 20) + 5 // 5-25 reviews
        },
        stats: {
          totalBookings: Math.floor(Math.random() * 50),
          totalEarnings: Math.floor(Math.random() * 10000),
          views: Math.floor(Math.random() * 200) + 50
        }
      };

      try {
        const parkingSpot = new ParkingSpot(parkingSpotData);
        const savedSpot = await parkingSpot.save();

        console.log(`✅ Created parking spot "${savedSpot.title}" for owner ${owner.name} (ID: ${savedSpot._id})`);
        createdCount++;

      } catch (error) {
        console.error(`❌ Error creating parking spot for owner ${owner.name}:`, error.message);
      }
    }

    console.log(`\n🎉 Successfully created ${createdCount} parking spots!`);
    console.log(`📊 Summary: ${createdCount} new spots created for ${owners.length} owners`);

  } catch (error) {
    console.error('❌ Error:', error);
  } finally {
    await mongoose.connection.close();
    console.log('🔐 Database connection closed');
  }
};

// Run the script
createOwnerParkingSpots();