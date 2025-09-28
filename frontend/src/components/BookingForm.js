// src/components/BookingForm.js
import React, { useState } from 'react';
import { bookingAPI } from '../services/api';

function BookingForm({ parkingSpot, onClose, onBookingSuccess }) {
  const [formData, setFormData] = useState({
    startDate: '',
    startTime: '',
    endDate: '',
    endTime: '',
    vehicleType: 'car',
    vehicleNumber: '',
    vehicleMake: '',
    vehicleModel: '',
    vehicleColor: '',
    specialInstructions: ''
  });
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [priceEstimate, setPriceEstimate] = useState(null);

  const handleInputChange = (e) => {
    const newData = {
      ...formData,
      [e.target.name]: e.target.value
    };
    setFormData(newData);
    
    // Calculate price estimate when dates change
    if ((e.target.name === 'startDate' || e.target.name === 'startTime' || 
         e.target.name === 'endDate' || e.target.name === 'endTime') &&
        newData.startDate && newData.startTime && newData.endDate && newData.endTime) {
      calculatePrice(newData);
    }
  };

  const calculatePrice = (data) => {
    const startDateTime = new Date(`${data.startDate}T${data.startTime}`);
    const endDateTime = new Date(`${data.endDate}T${data.endTime}`);
    
    if (endDateTime > startDateTime) {
      const durationMs = endDateTime.getTime() - startDateTime.getTime();
      const hours = Math.ceil(durationMs / (1000 * 60 * 60));
      const baseAmount = hours * parkingSpot.pricing.hourly;
      const taxes = Math.round(baseAmount * 0.18);
      const total = baseAmount + taxes;
      
      setPriceEstimate({
        hours,
        baseAmount,
        taxes,
        total
      });
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');

    try {
      // Combine date and time
      const startDateTime = new Date(`${formData.startDate}T${formData.startTime}`).toISOString();
      const endDateTime = new Date(`${formData.endDate}T${formData.endTime}`).toISOString();

      const bookingData = {
        parkingSpotId: parkingSpot._id,
        startDate: startDateTime,
        endDate: endDateTime,
        vehicleType: formData.vehicleType,
        vehicleNumber: formData.vehicleNumber,
        vehicleMake: formData.vehicleMake,
        vehicleModel: formData.vehicleModel,
        vehicleColor: formData.vehicleColor,
        specialInstructions: formData.specialInstructions
      };

      const response = await bookingAPI.createBooking(bookingData);

      if (response.data.success) {
        // Show success message with booking details
        console.log('Booking created successfully:', response.data.data.summary);
        onBookingSuccess(response.data.data.booking);
      }
    } catch (error) {
      console.error('Booking error:', error);

      if (error.response?.status === 409) {
        // Conflict error - spot already booked
        const conflictInfo = error.response.data.conflictingBookings;
        if (conflictInfo && conflictInfo.length > 0) {
          setError(`This time slot conflicts with existing booking(s). Please choose different dates.`);
        } else {
          setError('Parking spot is already booked for the selected time period.');
        }
      } else if (error.response?.status === 400) {
        // Validation error
        setError(error.response.data.message || 'Please check your booking details.');
      } else if (error.response?.status === 404) {
        // Parking spot not found
        setError('Parking spot not found. Please try again.');
      } else {
        // Generic error
        setError(error.response?.data?.message || 'Booking failed. Please try again.');
      }
    } finally {
      setLoading(false);
    }
  };

  const inputStyle = {
    width: '100%',
    padding: '10px',
    border: '2px solid #ddd',
    borderRadius: '6px',
    fontSize: '14px',
    backgroundColor: '#ffffff',
    color: '#333333',
    outline: 'none'
  };

  return (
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
          borderRadius: '12px',
          padding: '30px',
          maxWidth: '500px',
          width: '90%',
          maxHeight: '90vh',
          overflowY: 'auto'
        }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
            <h2 style={{ color: '#2c3e50', margin: 0 }}>Book Parking Spot</h2>
            <button
              onClick={onClose}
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

        <div style={{ marginBottom: '20px', padding: '15px', backgroundColor: '#f8f9fa', borderRadius: '8px' }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#495057' }}>{parkingSpot.title}</h4>
          <p style={{ margin: '0', color: '#6c757d', fontSize: '14px' }}>
            {parkingSpot.location.city}, {parkingSpot.location.state} • ₹{parkingSpot.pricing.hourly}/hour
          </p>
        </div>

        <form onSubmit={handleSubmit}>
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', color: '#495057' }}>
                Start Date
              </label>
              <input
                type="date"
                name="startDate"
                value={formData.startDate}
                onChange={handleInputChange}
                required
                min={new Date().toISOString().split('T')[0]}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', color: '#495057' }}>
                Start Time
              </label>
              <input
                type="time"
                name="startTime"
                value={formData.startTime}
                onChange={handleInputChange}
                required
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', color: '#495057' }}>
                End Date
              </label>
              <input
                type="date"
                name="endDate"
                value={formData.endDate}
                onChange={handleInputChange}
                required
                min={formData.startDate || new Date().toISOString().split('T')[0]}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', color: '#495057' }}>
                End Time
              </label>
              <input
                type="time"
                name="endTime"
                value={formData.endTime}
                onChange={handleInputChange}
                required
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 2fr', gap: '15px', marginBottom: '15px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', color: '#495057' }}>
                Vehicle Type
              </label>
              <select
                name="vehicleType"
                value={formData.vehicleType}
                onChange={handleInputChange}
                style={inputStyle}
              >
                <option value="car">Car</option>
                <option value="bike">Bike</option>
                <option value="truck">Truck</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', color: '#495057' }}>
                Vehicle Number
              </label>
              <input
                type="text"
                name="vehicleNumber"
                placeholder="e.g. MH12AB1234"
                value={formData.vehicleNumber}
                onChange={handleInputChange}
                required
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', color: '#495057' }}>
                Vehicle Make (Optional)
              </label>
              <input
                type="text"
                name="vehicleMake"
                placeholder="e.g. Honda"
                value={formData.vehicleMake}
                onChange={handleInputChange}
                style={inputStyle}
              />
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', color: '#495057' }}>
                Vehicle Model (Optional)
              </label>
              <input
                type="text"
                name="vehicleModel"
                placeholder="e.g. City"
                value={formData.vehicleModel}
                onChange={handleInputChange}
                style={inputStyle}
              />
            </div>
          </div>

          <div style={{ marginBottom: '15px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', color: '#495057' }}>
              Vehicle Color (Optional)
            </label>
            <input
              type="text"
              name="vehicleColor"
              placeholder="e.g. White"
              value={formData.vehicleColor}
              onChange={handleInputChange}
              style={inputStyle}
            />
          </div>

          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500', color: '#495057' }}>
              Special Instructions (Optional)
            </label>
            <textarea
              name="specialInstructions"
              placeholder="Any special instructions for the parking owner..."
              value={formData.specialInstructions}
              onChange={handleInputChange}
              rows="3"
              style={inputStyle}
            />
          </div>

          {priceEstimate && (
            <div style={{
              backgroundColor: '#e8f5e8',
              border: '1px solid #c3e6cb',
              borderRadius: '6px',
              padding: '15px',
              marginBottom: '20px'
            }}>
              <h4 style={{ margin: '0 0 10px 0', color: '#155724' }}>Price Estimate</h4>
              <div style={{ fontSize: '14px', color: '#155724' }}>
                <div>Duration: {priceEstimate.hours} hours</div>
                <div>Base Amount: ₹{priceEstimate.baseAmount}</div>
                <div>Taxes (18%): ₹{priceEstimate.taxes}</div>
                <div style={{ fontWeight: 'bold', fontSize: '16px', marginTop: '5px' }}>
                  Total: ₹{priceEstimate.total}
                </div>
              </div>
            </div>
          )}

          {error && (
            <div style={{
              backgroundColor: '#f8d7da',
              border: '1px solid #f5c6cb',
              color: '#721c24',
              padding: '10px',
              borderRadius: '6px',
              marginBottom: '20px',
              fontSize: '14px'
            }}>
              {error}
            </div>
          )}

          <div style={{ display: 'flex', gap: '10px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                flex: 1,
                padding: '12px',
                border: '2px solid #6c757d',
                backgroundColor: 'transparent',
                color: '#6c757d',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: 'bold'
              }}
            >
              Cancel
            </button>
            
            <button
              type="submit"
              disabled={loading || !priceEstimate}
              style={{
                flex: 1,
                padding: '12px',
                border: 'none',
                backgroundColor: loading || !priceEstimate ? '#6c757d' : '#007bff',
                color: 'white',
                borderRadius: '6px',
                cursor: loading || !priceEstimate ? 'not-allowed' : 'pointer',
                fontSize: '14px',
                fontWeight: 'bold'
              }}
            >
              {loading ? 'Booking...' : 'Confirm Booking'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export default BookingForm;