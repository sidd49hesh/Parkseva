// src/components/ParkingSearch.js
import React, { useState, useEffect } from 'react';
import { parkingAPI } from '../services/api';
import BookingForm from './BookingForm';

function ParkingSearch() {
  const [searchParams, setSearchParams] = useState({
    city: '',
    priceMax: '',
    type: 'all',
    features: []
  });
  
  const [parkingSpots, setParkingSpots] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [showBookingForm, setShowBookingForm] = useState(false);
  const [bookingSuccess, setBookingSuccess] = useState(null);

  // Load parking spots on component mount
  useEffect(() => {
    loadParkingSpots();
  }, []);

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

  const handleSearch = (e) => {
    e.preventDefault();
    
    // Build search parameters
    const params = {};
    if (searchParams.city) params.city = searchParams.city;
    if (searchParams.priceMax) params.priceMax = searchParams.priceMax;
    if (searchParams.type !== 'all') params.type = searchParams.type;
    
    loadParkingSpots(params);
  };

  const handleInputChange = (e) => {
    setSearchParams({
      ...searchParams,
      [e.target.name]: e.target.value
    });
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
    
    // Show success message
    setMessage(`✅ Booking successful! Your booking ID is: ${booking.bookingId}`);
    
    // Auto-hide success message after 5 seconds
    setTimeout(() => {
      setBookingSuccess(null);
    }, 5000);
  };

  const handleCloseBookingForm = () => {
    setShowBookingForm(false);
    setSelectedSpot(null);
  };

  const inputStyle = {
    padding: '10px',
    border: '2px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px',
    backgroundColor: '#ffffff',
    color: '#333333',
    outline: 'none'
  };

  const buttonStyle = {
    padding: '10px 20px',
    backgroundColor: '#007bff',
    color: 'white',
    border: 'none',
    borderRadius: '6px',
    cursor: 'pointer',
    fontSize: '14px',
    fontWeight: 'bold'
  };

  return (
    <div style={{ 
      maxWidth: '800px', 
      margin: '20px auto', 
      padding: '20px',
      backgroundColor: '#f8f9fa',
      borderRadius: '12px',
      border: '1px solid #e9ecef'
    }}>
      <h2 style={{ 
        textAlign: 'center', 
        marginBottom: '20px', 
        color: '#2c3e50',
        fontSize: '22px'
      }}>
        Find Parking Spots
      </h2>

      {/* Search Form */}
      <form onSubmit={handleSearch} style={{ marginBottom: '20px' }}>
        <div style={{ 
          display: 'grid', 
          gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', 
          gap: '15px',
          marginBottom: '15px'
        }}>
          <div>
            <label style={{ display: 'block', marginBottom: '5px', color: '#495057', fontSize: '14px' }}>
              City
            </label>
            <input
              type="text"
              name="city"
              placeholder="Enter city name"
              value={searchParams.city}
              onChange={handleInputChange}
              style={{ ...inputStyle, width: '100%' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '5px', color: '#495057', fontSize: '14px' }}>
              Max Price (₹/hour)
            </label>
            <input
              type="number"
              name="priceMax"
              placeholder="e.g. 100"
              value={searchParams.priceMax}
              onChange={handleInputChange}
              style={{ ...inputStyle, width: '100%' }}
            />
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '5px', color: '#495057', fontSize: '14px' }}>
              Vehicle Type
            </label>
            <select
              name="type"
              value={searchParams.type}
              onChange={handleInputChange}
              style={{ ...inputStyle, width: '100%' }}
            >
              <option value="all">All Types</option>
              <option value="car">Car</option>
              <option value="bike">Bike</option>
              <option value="truck">Truck</option>
              <option value="both">Car & Bike</option>
            </select>
          </div>

          <div style={{ display: 'flex', alignItems: 'end' }}>
            <button type="submit" disabled={loading} style={buttonStyle}>
              {loading ? 'Searching...' : 'Search'}
            </button>
          </div>
        </div>
      </form>

      {/* Status Message */}
      {message && (
        <div style={{ 
          padding: '10px', 
          backgroundColor: message.includes('Error') ? '#f8d7da' : '#d4edda',
          color: message.includes('Error') ? '#721c24' : '#155724',
          borderRadius: '6px',
          marginBottom: '20px',
          fontSize: '14px'
        }}>
          {message}
        </div>
      )}

      {/* Results */}
      <div style={{ 
        display: 'grid', 
        gridTemplateColumns: 'repeat(auto-fill, minmax(300px, 1fr))', 
        gap: '15px'
      }}>
        {parkingSpots.map((spot) => (
          <div key={spot._id} style={{
            backgroundColor: 'white',
            border: '1px solid #dee2e6',
            borderRadius: '8px',
            padding: '15px',
            boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
          }}>
            <h4 style={{ margin: '0 0 10px 0', color: '#2c3e50' }}>
              {spot.title}
            </h4>
            
            <p style={{ margin: '5px 0', color: '#6c757d', fontSize: '14px' }}>
              {spot.description}
            </p>
            
            <div style={{ margin: '10px 0', fontSize: '14px', color: '#333333' }}>
              <div style={{ marginBottom: '8px', color: '#495057' }}>
                <strong style={{ color: '#2c3e50' }}>Location:</strong> {spot.location.city}, {spot.location.state}
              </div>
              <div style={{ marginBottom: '8px', color: '#495057' }}>
                <strong style={{ color: '#2c3e50' }}>Price:</strong> <span style={{ color: '#28a745', fontWeight: 'bold' }}>₹{spot.pricing.hourly}/hour</span> | ₹{spot.pricing.daily}/day
              </div>
              <div style={{ marginBottom: '8px', color: '#495057' }}>
                <strong style={{ color: '#2c3e50' }}>Type:</strong> {spot.spotType} | <strong style={{ color: '#2c3e50' }}>Capacity:</strong> {spot.totalSpots} spots
              </div>
              <div style={{ marginBottom: '8px', color: '#495057' }}>
                <strong style={{ color: '#2c3e50' }}>Owner:</strong> {spot.owner.name}
              </div>
            </div>

            {spot.features.length > 0 && (
              <div style={{ marginTop: '10px' }}>
                <strong style={{ fontSize: '14px' }}>Features:</strong>
                <div style={{ marginTop: '5px' }}>
                  {spot.features.map((feature, index) => (
                    <span 
                      key={index}
                      style={{
                        display: 'inline-block',
                        backgroundColor: '#e9ecef',
                        color: '#495057',
                        padding: '2px 8px',
                        borderRadius: '12px',
                        fontSize: '12px',
                        marginRight: '5px',
                        marginBottom: '5px'
                      }}
                    >
                      {feature}
                    </span>
                  ))}
                </div>
              </div>
            )}

            <button 
              onClick={() => handleBookNow(spot)}
              style={{
                ...buttonStyle,
                width: '100%',
                marginTop: '10px',
                backgroundColor: '#28a745'
              }}
            >
              Book Now
            </button>
          </div>
        ))}
      </div>

      {parkingSpots.length === 0 && !loading && (
        <div style={{ 
          textAlign: 'center', 
          color: '#6c757d', 
          padding: '40px',
          fontSize: '16px'
        }}>
          No parking spots found. Try adjusting your search criteria.
        </div>
      )}

      {/* Success Message */}
      {bookingSuccess && (
        <div style={{
          position: 'fixed',
          top: '20px',
          right: '20px',
          backgroundColor: '#d4edda',
          color: '#155724',
          padding: '15px 20px',
          borderRadius: '8px',
          border: '1px solid #c3e6cb',
          boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
          zIndex: 1001,
          maxWidth: '400px'
        }}>
          <div style={{ fontWeight: 'bold', marginBottom: '5px' }}>
            Booking Confirmed!
          </div>
          <div style={{ fontSize: '14px' }}>
            Booking ID: {bookingSuccess.bookingId}<br/>
            Total Amount: ₹{bookingSuccess.pricing.totalAmount}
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

export default ParkingSearch;