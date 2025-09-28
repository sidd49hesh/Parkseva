// src/pages/SearchPage.js - Enhanced with filters and image support
import React, { useState, useEffect } from 'react';
import { parkingAPI } from '../services/api';
import BookingForm from '../components/BookingForm';
import ParkingSpotMap from '../components/ParkingSpotMap';
import { getCurrentLocation, calculateDistance } from '../utils/googleMaps';

function SearchPage() {
  const [searchParams, setSearchParams] = useState({
    city: '',
    priceMax: '',
    priceMin: '',
    type: 'all',
    features: [],
    sortBy: 'price-low',
    lat: '',
    lng: '',
    radius: '10' // km
  });
  
  const [parkingSpots, setParkingSpots] = useState([]);
  const [filteredSpots, setFilteredSpots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);
  const [showFilters, setShowFilters] = useState(false);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [detailsSpot, setDetailsSpot] = useState(null);
  const [viewMode, setViewMode] = useState('list'); // 'list' or 'map'
  const [userLocation, setUserLocation] = useState(null);
  const [selectedSpotId, setSelectedSpotId] = useState(null);
  const [gettingLocation, setGettingLocation] = useState(false);

  const availableFeatures = [
    'CCTV Surveillance', 'Security Guard', 'Well Lit Area', 
    'Car Washing', 'EV Charging', 'Covered Parking', 'Valet Service'
  ];

  useEffect(() => {
    loadParkingSpots();
  }, []);

  useEffect(() => {
    applyFiltersAndSort();
  }, [parkingSpots, searchParams]);

  const loadParkingSpots = async (params = {}) => {
    setLoading(true);
    setMessage('');
    
    try {
      const response = await parkingAPI.getAllSpots(params);
      
      if (response.data.success) {
        setParkingSpots(response.data.data.spots);
        setMessage(`Found ${response.data.data.spots.length} parking spots`);
      }
    } catch (error) {
      console.error('Search Error:', error);
      setMessage(`Error: ${error.response?.data?.message || error.message}`);
      setParkingSpots([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFiltersAndSort = () => {
    let filtered = [...parkingSpots];

    // Apply filters
    if (searchParams.city) {
      filtered = filtered.filter(spot => 
        spot.location.city.toLowerCase().includes(searchParams.city.toLowerCase())
      );
    }

    if (searchParams.priceMin) {
      filtered = filtered.filter(spot => spot.pricing.hourly >= parseFloat(searchParams.priceMin));
    }

    if (searchParams.priceMax) {
      filtered = filtered.filter(spot => spot.pricing.hourly <= parseFloat(searchParams.priceMax));
    }

    if (searchParams.type !== 'all') {
      filtered = filtered.filter(spot => spot.spotDetails?.type === searchParams.type || spot.spotType === searchParams.type);
    }

    if (searchParams.features.length > 0) {
      filtered = filtered.filter(spot => {
        // Check both old format (features array) and new format (amenities object)
        if (spot.features && Array.isArray(spot.features)) {
          return searchParams.features.some(feature => spot.features.includes(feature));
        }

        // Check new amenities structure
        if (spot.amenities) {
          return searchParams.features.some(feature => {
            switch (feature) {
              case 'CCTV Surveillance':
                return spot.amenities.security?.cctv;
              case 'Security Guard':
                return spot.amenities.security?.securityGuard;
              case 'Well Lit Area':
                return spot.amenities.security?.wellLit;
              case 'Covered Parking':
                return spot.amenities.convenience?.covered;
              case 'EV Charging':
                return spot.amenities.convenience?.evCharging;
              case 'Car Washing':
                return spot.amenities.convenience?.carWash;
              case 'Valet Service':
                return spot.amenities.convenience?.valetService;
              default:
                return false;
            }
          });
        }

        return false;
      });
    }

    // Apply sorting
    switch (searchParams.sortBy) {
      case 'price-low':
        filtered.sort((a, b) => a.pricing.hourly - b.pricing.hourly);
        break;
      case 'price-high':
        filtered.sort((a, b) => b.pricing.hourly - a.pricing.hourly);
        break;
      case 'rating':
        filtered.sort((a, b) => b.rating.average - a.rating.average);
        break;
      case 'distance':
        if (userLocation) {
          filtered.sort((a, b) => {
            const distanceA = calculateDistance(
              userLocation.latitude, userLocation.longitude,
              a.location?.coordinates?.latitude || 0,
              a.location?.coordinates?.longitude || 0
            );
            const distanceB = calculateDistance(
              userLocation.latitude, userLocation.longitude,
              b.location?.coordinates?.latitude || 0,
              b.location?.coordinates?.longitude || 0
            );
            return distanceA - distanceB;
          });
        }
        break;
      default:
        break;
    }

    setFilteredSpots(filtered);
  };

  const handleInputChange = (e) => {
    const { name, value, type, checked } = e.target;
    
    if (name === 'features') {
      const newFeatures = checked 
        ? [...searchParams.features, value]
        : searchParams.features.filter(f => f !== value);
      
      setSearchParams(prev => ({
        ...prev,
        features: newFeatures
      }));
    } else {
      setSearchParams(prev => ({
        ...prev,
        [name]: value
      }));
    }
  };

  const handleBookNow = (spot) => {
    const token = localStorage.getItem('token');
    if (!token) {
      alert('Please login to book a parking spot');
      window.location.href = '/auth';
      return;
    }
    
    setSelectedSpot(spot);
    setShowBookingForm(true);
  };

  const handleBookingSuccess = (booking) => {
    setShowBookingForm(false);
    setBookingSuccess(booking);
    setSelectedSpot(null);
    setMessage(`✅ Booking successful! Your booking ID is: ${booking.bookingId}`);

    setTimeout(() => {
      setBookingSuccess(null);
    }, 8000); // Longer timeout to let users read the message
  };

  const handleCloseBookingForm = () => {
    setShowBookingForm(false);
    setSelectedSpot(null);
  };

  const handleShowDetails = (spot) => {
    setDetailsSpot(spot);
    setShowDetailsModal(true);
  };

  const handleCloseDetails = () => {
    setShowDetailsModal(false);
    setDetailsSpot(null);
  };

  const clearFilters = () => {
    setSearchParams({
      city: '',
      priceMax: '',
      priceMin: '',
      type: 'all',
      features: [],
      sortBy: 'price-low',
      lat: '',
      lng: '',
      radius: '10'
    });
  };

  const handleGetCurrentLocation = async () => {
    try {
      setGettingLocation(true);
      const location = await getCurrentLocation();
      setUserLocation(location);
      setSearchParams(prev => ({
        ...prev,
        lat: location.latitude.toString(),
        lng: location.longitude.toString(),
        sortBy: 'distance'
      }));
    } catch (error) {
      console.error('Error getting location:', error);
      alert('Unable to get your location. Please ensure location permissions are enabled.');
    } finally {
      setGettingLocation(false);
    }
  };

  const handleSpotSelect = (spot) => {
    setSelectedSpotId(spot._id);
    setDetailsSpot(spot);
    setShowDetailsModal(true);
  };

  const searchNearLocation = async () => {
    if (!searchParams.lat || !searchParams.lng) {
      alert('Please enable location first');
      return;
    }

    const params = {
      lat: searchParams.lat,
      lng: searchParams.lng,
      radius: searchParams.radius,
      ...searchParams
    };

    await loadParkingSpots(params);
  };

  return (
    <div style={{ minHeight: '100vh', background: '#f8f9fa' }}>
      <div style={{ maxWidth: '1400px', margin: '0 auto', padding: '20px' }}>
        
        {/* Header */}
        <div style={{
          background: 'white',
          borderRadius: '15px',
          padding: '30px',
          marginBottom: '30px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
        }}>
          <h1 style={{ 
            color: '#2c3e50', 
            marginBottom: '20px', 
            fontSize: '28px', 
            fontWeight: '700' 
          }}>
            Find Your Perfect Parking Spot
          </h1>

          {/* Quick Search */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '20px',
            marginBottom: '20px'
          }}>
            <input
              type="text"
              name="city"
              placeholder="Enter city or location"
              value={searchParams.city}
              onChange={handleInputChange}
              style={{
                padding: '15px',
                border: '2px solid #e9ecef',
                borderRadius: '10px',
                fontSize: '16px',
                outline: 'none'
              }}
            />
            
            <select
              name="sortBy"
              value={searchParams.sortBy}
              onChange={handleInputChange}
              style={{
                padding: '15px',
                border: '2px solid #e9ecef',
                borderRadius: '10px',
                fontSize: '16px',
                outline: 'none'
              }}
            >
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="rating">Highest Rated</option>
              <option value="distance">Nearest First</option>
            </select>

            <button
              onClick={() => setShowFilters(!showFilters)}
              style={{
                background: showFilters ? '#2c5aa0' : 'transparent',
                color: showFilters ? 'white' : '#2c5aa0',
                border: '2px solid #2c5aa0',
                padding: '15px 25px',
                borderRadius: '10px',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              {showFilters ? 'Hide Filters' : 'Show Filters'}
            </button>

            <button
              onClick={handleGetCurrentLocation}
              disabled={gettingLocation}
              style={{
                background: userLocation ? '#16a34a' : '#6b7280',
                color: 'white',
                border: 'none',
                padding: '15px 25px',
                borderRadius: '10px',
                cursor: gettingLocation ? 'not-allowed' : 'pointer',
                fontWeight: '600',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              {gettingLocation ? '📍 Getting...' : userLocation ? '📍 Located' : '📍 Get Location'}
            </button>

            <div style={{ display: 'flex', background: '#e9ecef', borderRadius: '10px', padding: '3px' }}>
              <button
                onClick={() => setViewMode('list')}
                style={{
                  background: viewMode === 'list' ? 'white' : 'transparent',
                  color: viewMode === 'list' ? '#2c5aa0' : '#6b7280',
                  border: 'none',
                  padding: '12px 20px',
                  borderRadius: '7px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  transition: 'all 0.2s'
                }}
              >
                📋 List
              </button>
              <button
                onClick={() => setViewMode('map')}
                style={{
                  background: viewMode === 'map' ? 'white' : 'transparent',
                  color: viewMode === 'map' ? '#2c5aa0' : '#6b7280',
                  border: 'none',
                  padding: '12px 20px',
                  borderRadius: '7px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  transition: 'all 0.2s'
                }}
              >
                🗺️ Map
              </button>
            </div>
          </div>

          {/* Advanced Filters */}
          {showFilters && (
            <div style={{
              background: '#f8f9fa',
              padding: '25px',
              borderRadius: '10px',
              marginTop: '20px'
            }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '20px',
                marginBottom: '20px'
              }}>
                {/* Price Range */}
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                    Price Range (₹/hour)
                  </label>
                  <div style={{ display: 'flex', gap: '10px' }}>
                    <input
                      type="number"
                      name="priceMin"
                      placeholder="Min"
                      value={searchParams.priceMin}
                      onChange={handleInputChange}
                      style={{ flex: 1, padding: '10px', border: '2px solid #e9ecef', borderRadius: '5px' }}
                    />
                    <input
                      type="number"
                      name="priceMax"
                      placeholder="Max"
                      value={searchParams.priceMax}
                      onChange={handleInputChange}
                      style={{ flex: 1, padding: '10px', border: '2px solid #e9ecef', borderRadius: '5px' }}
                    />
                  </div>
                </div>

                {/* Vehicle Type */}
                <div>
                  <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600' }}>
                    Vehicle Type
                  </label>
                  <select
                    name="type"
                    value={searchParams.type}
                    onChange={handleInputChange}
                    style={{ width: '100%', padding: '10px', border: '2px solid #e9ecef', borderRadius: '5px' }}
                  >
                    <option value="all">All Types</option>
                    <option value="car">Car</option>
                    <option value="bike">Bike</option>
                    <option value="truck">Truck</option>
                    <option value="both">Car & Bike</option>
                  </select>
                </div>
              </div>

              {/* Features */}
              <div>
                <label style={{ display: 'block', marginBottom: '12px', fontWeight: '600' }}>
                  Amenities & Features
                </label>
                <div style={{
                  display: 'grid',
                  gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                  gap: '10px'
                }}>
                  {availableFeatures.map((feature) => (
                    <label key={feature} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                      <input
                        type="checkbox"
                        name="features"
                        value={feature}
                        checked={searchParams.features.includes(feature)}
                        onChange={handleInputChange}
                      />
                      <span style={{ fontSize: '14px' }}>{feature}</span>
                    </label>
                  ))}
                </div>
              </div>

              <div style={{ display: 'flex', gap: '15px', marginTop: '20px' }}>
                <button
                  onClick={clearFilters}
                  style={{
                    background: 'transparent',
                    color: '#7f8c8d',
                    border: '2px solid #7f8c8d',
                    padding: '10px 20px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Clear Filters
                </button>
              </div>
            </div>
          )}

          {/* Results Info */}
          {message && (
            <div style={{ 
              padding: '15px', 
              background: message.includes('Error') ? '#f8d7da' : '#d4edda',
              color: message.includes('Error') ? '#721c24' : '#155724',
              borderRadius: '8px',
              marginTop: '20px',
              fontSize: '16px',
              fontWeight: '500'
            }}>
              {message} {filteredSpots.length !== parkingSpots.length && `(${filteredSpots.length} after filters)`}
            </div>
          )}
        </div>

        {/* Results Section */}
        {viewMode === 'list' ? (
          /* List View */
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(380px, 1fr))',
            gap: '25px'
          }}>
            {filteredSpots.map((spot) => (
            <div key={spot._id} style={{
              background: 'white',
              borderRadius: '15px',
              overflow: 'hidden',
              boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
              transition: 'all 0.3s ease',
              cursor: 'pointer'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.15)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.1)';
            }}>
              
              {/* Image Display */}
              <div style={{
                height: '200px',
                background: spot.images && spot.images.length > 0
                  ? `url(${spot.images.find(img => img.isMain)?.url || spot.images[0]?.url || '/placeholder-parking.jpg'})`
                  : 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
                backgroundSize: 'cover',
                backgroundPosition: 'center',
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                color: 'white',
                fontSize: '48px'
              }}>
                {(!spot.images || spot.images.length === 0) && '🚗'}
              </div>

              <div style={{ padding: '25px' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '15px' }}>
                  <h3 style={{ margin: 0, color: '#2c3e50', fontSize: '20px', fontWeight: '700' }}>
                    {spot.title}
                  </h3>
                  <div style={{ textAlign: 'right' }}>
                    <div style={{ 
                      color: '#56ab2f', 
                      fontSize: '24px', 
                      fontWeight: '800' 
                    }}>
                      ₹{spot.pricing.hourly}/hr
                    </div>
                    <div style={{ 
                      color: '#7f8c8d', 
                      fontSize: '14px' 
                    }}>
                      ₹{spot.pricing.daily}/day
                    </div>
                  </div>
                </div>
                
                <p style={{ 
                  margin: '0 0 15px 0', 
                  color: '#7f8c8d', 
                  fontSize: '14px',
                  lineHeight: '1.5'
                }}>
                  {spot.description}
                </p>
                
                <div style={{ marginBottom: '15px' }}>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px', 
                    marginBottom: '8px',
                    fontSize: '14px',
                    color: '#495057'
                  }}>
                    <span style={{ fontWeight: '600' }}>📍</span>
                    {spot.location.city}, {spot.location.state}
                  </div>
                  <div style={{
                    display: 'flex',
                    alignItems: 'center',
                    gap: '8px',
                    marginBottom: '8px',
                    fontSize: '14px',
                    color: '#495057'
                  }}>
                    <span style={{ fontWeight: '600' }}>🚗</span>
                    {spot.spotDetails?.type || spot.spotType} • {spot.spotDetails?.totalSpots || spot.totalSpots} spots
                  </div>
                  <div style={{ 
                    display: 'flex', 
                    alignItems: 'center', 
                    gap: '8px',
                    fontSize: '14px',
                    color: '#495057'
                  }}>
                    <span style={{ fontWeight: '600' }}>⭐</span>
                    {spot.rating.average > 0 ? `${spot.rating.average}/5 (${spot.rating.count} reviews)` : 'New listing'}
                  </div>
                </div>

                {(() => {
                  // Get features from either old or new format
                  let features = [];
                  if (spot.features && Array.isArray(spot.features)) {
                    features = spot.features;
                  } else if (spot.amenities) {
                    // Convert amenities object to features array
                    if (spot.amenities.security?.cctv) features.push('CCTV Surveillance');
                    if (spot.amenities.security?.securityGuard) features.push('Security Guard');
                    if (spot.amenities.security?.wellLit) features.push('Well Lit Area');
                    if (spot.amenities.convenience?.covered) features.push('Covered Parking');
                    if (spot.amenities.convenience?.evCharging) features.push('EV Charging');
                    if (spot.amenities.convenience?.carWash) features.push('Car Washing');
                    if (spot.amenities.convenience?.valetService) features.push('Valet Service');
                  }

                  return features.length > 0 && (
                    <div style={{ marginBottom: '20px' }}>
                      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                        {features.slice(0, 3).map((feature, index) => (
                          <span
                            key={index}
                            style={{
                              display: 'inline-block',
                              background: '#e3f2fd',
                              color: '#1565c0',
                              padding: '4px 12px',
                              borderRadius: '15px',
                              fontSize: '12px',
                              fontWeight: '500'
                            }}
                          >
                            {feature}
                          </span>
                        ))}
                        {features.length > 3 && (
                          <span style={{
                            color: '#7f8c8d',
                            fontSize: '12px',
                            padding: '4px 0'
                          }}>
                            +{features.length - 3} more
                          </span>
                        )}
                      </div>
                    </div>
                  );
                })()}

                <div style={{ display: 'flex', gap: '10px' }}>
                  <button
                    onClick={() => handleBookNow(spot)}
                    style={{
                      flex: 1,
                      background: 'linear-gradient(135deg, #56ab2f 0%, #a8e6cf 100%)',
                      color: 'white',
                      border: 'none',
                      padding: '12px 20px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: '700',
                      fontSize: '14px',
                      textTransform: 'uppercase',
                      letterSpacing: '0.5px'
                    }}
                  >
                    Book Now
                  </button>
                  
                  <button
                    onClick={() => handleShowDetails(spot)}
                    style={{
                      background: 'transparent',
                      color: '#2c5aa0',
                      border: '2px solid #2c5aa0',
                      padding: '12px 20px',
                      borderRadius: '8px',
                      cursor: 'pointer',
                      fontWeight: '600',
                      fontSize: '14px'
                    }}
                  >
                    Details
                  </button>
                </div>
              </div>
            </div>
          ))}
          </div>
        ) : (
          /* Map View */
          <div style={{
            background: 'white',
            borderRadius: '15px',
            padding: '20px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px'
            }}>
              <h2 style={{ margin: 0, color: '#2c3e50', fontSize: '24px', fontWeight: '700' }}>
                Parking Spots Map
              </h2>
              <div style={{ color: '#6b7280', fontSize: '14px' }}>
                Showing {filteredSpots.length} spot{filteredSpots.length !== 1 ? 's' : ''}
              </div>
            </div>
            <ParkingSpotMap
              spots={filteredSpots}
              onSpotSelect={handleSpotSelect}
              selectedSpotId={selectedSpotId}
              userLocation={userLocation}
              height="600px"
              showUserLocation={true}
            />
          </div>
        )}

        {/* No Results */}
        {filteredSpots.length === 0 && !loading && (
          <div style={{ 
            background: 'white',
            borderRadius: '15px',
            padding: '60px',
            textAlign: 'center',
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
          }}>
            <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🚗</div>
            <h3 style={{ color: '#2c3e50', marginBottom: '15px' }}>No parking spots found</h3>
            <p style={{ color: '#7f8c8d', marginBottom: '25px' }}>
              Try adjusting your search criteria or clearing some filters
            </p>
            <button
              onClick={clearFilters}
              style={{
                background: '#2c5aa0',
                color: 'white',
                border: 'none',
                padding: '12px 25px',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              Clear All Filters
            </button>
          </div>
        )}
      </div>

      {/* Success Notification */}
      {bookingSuccess && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          background: '#d4edda',
          color: '#155724',
          padding: '20px',
          borderRadius: '10px',
          border: '1px solid #c3e6cb',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          zIndex: 1001,
          maxWidth: '400px'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '8px', fontSize: '16px' }}>
            🎉 Booking Confirmed!
          </div>
          <div style={{ fontSize: '14px', marginBottom: '15px' }}>
            <div><strong>Booking ID:</strong> {bookingSuccess.bookingId}</div>
            <div><strong>Total Amount:</strong> ₹{bookingSuccess.pricing.totalAmount}</div>
            <div><strong>Status:</strong> Confirmed</div>
            <div style={{ marginTop: '8px', color: '#155724', fontSize: '13px' }}>
              Your parking spot is confirmed and ready for use!
            </div>
          </div>
          <button
            onClick={() => window.location.href = '/dashboard'}
            style={{
              background: '#155724',
              color: 'white',
              border: 'none',
              padding: '8px 15px',
              borderRadius: '5px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: '600',
              textTransform: 'uppercase'
            }}
          >
            View My Bookings
          </button>
        </div>
      )}

      {/* Details Modal */}
      {showDetailsModal && detailsSpot && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            backgroundColor: 'white',
            borderRadius: '15px',
            padding: '30px',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '90vh',
            overflowY: 'auto'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h2 style={{ color: '#2c3e50', margin: 0 }}>{detailsSpot.title}</h2>
              <button
                onClick={handleCloseDetails}
                style={{
                  background: 'none',
                  border: 'none',
                  fontSize: '24px',
                  cursor: 'pointer',
                  color: '#6c757d'
                }}
              >
                ×
              </button>
            </div>

            {/* Images */}
            {detailsSpot.images && detailsSpot.images.length > 0 && (
              <div style={{ marginBottom: '20px' }}>
                <img
                  src={detailsSpot.images.find(img => img.isMain)?.url || detailsSpot.images[0]?.url || '/placeholder-parking.jpg'}
                  alt={detailsSpot.title}
                  onError={(e) => {
                    e.target.src = 'data:image/svg+xml;base64,PHN2ZyB3aWR0aD0iNDAwIiBoZWlnaHQ9IjIwMCIgdmlld0JveD0iMCAwIDQwMCAyMDAiIGZpbGw9Im5vbmUiIHhtbG5zPSJodHRwOi8vd3d3LnczLm9yZy8yMDAwL3N2ZyI+CjxyZWN0IHdpZHRoPSI0MDAiIGhlaWdodD0iMjAwIiBmaWxsPSIjRjhGOUZBIi8+CjxyZWN0IHg9IjE1MCIgeT0iNzUiIHdpZHRoPSIxMDAiIGhlaWdodD0iNTAiIGZpbGw9IiNFOUVDRUYiIHJ4PSI0Ii8+Cjx0ZXh0IHg9IjIwMCIgeT0iMTA1IiB0ZXh0LWFuY2hvcj0ibWlkZGxlIiBmaWxsPSIjNkM3NTdEIiBmb250LWZhbWlseT0iQXJpYWwiIGZvbnQtc2l6ZT0iMTQiPkltYWdlIE5vdCBBdmFpbGFibGU8L3RleHQ+Cjwvc3ZnPg==';
                  }}
                  style={{
                    width: '100%',
                    height: '250px',
                    objectFit: 'cover',
                    borderRadius: '10px'
                  }}
                />
              </div>
            )}

            {/* Description */}
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ color: '#495057', marginBottom: '10px' }}>Description</h4>
              <p style={{ color: '#6c757d', lineHeight: '1.6' }}>{detailsSpot.description}</p>
            </div>

            {/* Location */}
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ color: '#495057', marginBottom: '10px' }}>Location</h4>
              <p style={{ color: '#6c757d' }}>
                {detailsSpot.location.address}, {detailsSpot.location.city}, {detailsSpot.location.state} - {detailsSpot.location.pincode}
              </p>
            </div>

            {/* Pricing */}
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ color: '#495057', marginBottom: '10px' }}>Pricing</h4>
              <div style={{ display: 'flex', gap: '20px' }}>
                <div>
                  <span style={{ fontWeight: 'bold', color: '#56ab2f' }}>₹{detailsSpot.pricing.hourly}/hour</span>
                </div>
                <div>
                  <span style={{ fontWeight: 'bold', color: '#56ab2f' }}>₹{detailsSpot.pricing.daily}/day</span>
                </div>
              </div>
            </div>

            {/* Spot Details */}
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ color: '#495057', marginBottom: '10px' }}>Spot Information</h4>
              <p style={{ color: '#6c757d' }}>
                Type: {detailsSpot.spotDetails?.type || detailsSpot.spotType}<br/>
                Total Spots: {detailsSpot.spotDetails?.totalSpots || detailsSpot.totalSpots}<br/>
                Available: {detailsSpot.availability?.isActive ? 'Yes' : 'No'}
              </p>
            </div>

            {/* Contact */}
            <div style={{ marginBottom: '20px' }}>
              <h4 style={{ color: '#495057', marginBottom: '10px' }}>Contact</h4>
              <p style={{ color: '#6c757d' }}>
                Phone: {detailsSpot.contact?.phone}<br/>
                Email: {detailsSpot.contact?.email}
              </p>
            </div>

            {/* Amenities */}
            {(() => {
              let features = [];
              if (detailsSpot.features && Array.isArray(detailsSpot.features)) {
                features = detailsSpot.features;
              } else if (detailsSpot.amenities) {
                if (detailsSpot.amenities.security?.cctv) features.push('CCTV Surveillance');
                if (detailsSpot.amenities.security?.securityGuard) features.push('Security Guard');
                if (detailsSpot.amenities.security?.wellLit) features.push('Well Lit Area');
                if (detailsSpot.amenities.convenience?.covered) features.push('Covered Parking');
                if (detailsSpot.amenities.convenience?.evCharging) features.push('EV Charging');
                if (detailsSpot.amenities.convenience?.carWash) features.push('Car Washing');
                if (detailsSpot.amenities.convenience?.valetService) features.push('Valet Service');
              }

              return features.length > 0 && (
                <div style={{ marginBottom: '20px' }}>
                  <h4 style={{ color: '#495057', marginBottom: '10px' }}>Amenities</h4>
                  <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
                    {features.map((feature, index) => (
                      <span
                        key={index}
                        style={{
                          display: 'inline-block',
                          background: '#e3f2fd',
                          color: '#1565c0',
                          padding: '6px 12px',
                          borderRadius: '15px',
                          fontSize: '14px',
                          fontWeight: '500'
                        }}
                      >
                        {feature}
                      </span>
                    ))}
                  </div>
                </div>
              );
            })()}

            {/* Action Buttons */}
            <div style={{ display: 'flex', gap: '10px', marginTop: '30px' }}>
              <button
                onClick={handleCloseDetails}
                style={{
                  flex: 1,
                  padding: '12px',
                  border: '2px solid #6c757d',
                  backgroundColor: 'transparent',
                  color: '#6c757d',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                Close
              </button>
              <button
                onClick={() => {
                  handleCloseDetails();
                  handleBookNow(detailsSpot);
                }}
                style={{
                  flex: 1,
                  padding: '12px',
                  border: 'none',
                  background: 'linear-gradient(135deg, #56ab2f 0%, #a8e6cf 100%)',
                  color: 'white',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: 'bold'
                }}
              >
                Book Now
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Booking Form Modal */}
      {showBookingForm && selectedSpot && (
        <BookingForm
          parkingSpot={selectedSpot}
          onClose={handleCloseBookingForm}
          onBookingSuccess={handleBookingSuccess}
        />
      )}
    </div>
  );
}

export default SearchPage;