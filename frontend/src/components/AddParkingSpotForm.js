// src/components/AddParkingSpotForm.js
import React, { useState, useCallback } from 'react';
import { parkingAPI } from '../services/api';

const AddParkingSpotForm = ({ onClose, onSuccess }) => {
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  // Form state
  const [formData, setFormData] = useState({
    title: '',
    description: '',
    address: '',
    city: '',
    pincode: '',
    latitude: '',
    longitude: '',
    vehicleType: 'car',
    totalSpots: '',
    parkingType: 'open',
    hourlyRate: '',
    dailyRate: '',
    monthlyRate: '',
    amenities: [],
    contactPhone: '',
    contactEmail: '',
    instructions: '',
    availableFrom: '00:00',
    availableTill: '23:59',
    availableDays: ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'],

    // PhonePe Payment Details
    phonepeNumber: '',
    upiId: '',
    preferredPaymentMethod: 'phonepe'
  });

  const [selectedImages, setSelectedImages] = useState([]);
  const [qrCodeImage, setQrCodeImage] = useState(null);

  const inputStyle = {
    width: '100%',
    padding: '12px 15px',
    border: '2px solid #e9ecef',
    borderRadius: '8px',
    fontSize: '14px',
    outline: 'none',
    transition: 'border-color 0.3s ease',
    backgroundColor: '#ffffff',
    color: '#333333'
  };

  const handleInputChange = useCallback((e) => {
    const { name, value, type, checked } = e.target;

    if (name === 'amenities') {
      setFormData(prev => {
        const newAmenities = checked
          ? [...prev.amenities, value]
          : prev.amenities.filter(a => a !== value);
        return { ...prev, amenities: newAmenities };
      });
    } else if (name === 'availableDays') {
      setFormData(prev => {
        const newDays = checked
          ? [...prev.availableDays, value]
          : prev.availableDays.filter(d => d !== value);
        return { ...prev, availableDays: newDays };
      });
    } else {
      setFormData(prev => ({ ...prev, [name]: value }));
    }
  }, []);

  const handleImageChange = useCallback((e) => {
    const files = Array.from(e.target.files);
    setSelectedImages(prev => {
      if (files.length + prev.length > 8) {
        alert('Maximum 8 images allowed');
        return prev;
      }
      return [...prev, ...files];
    });
  }, []);

  const removeImage = useCallback((index) => {
    setSelectedImages(prev => prev.filter((_, i) => i !== index));
  }, []);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');

    try {
      // Debug: Check authentication
      const token = localStorage.getItem('token');
      const user = localStorage.getItem('user');
      console.log('Token exists:', !!token);
      console.log('User data:', user ? JSON.parse(user) : 'No user data');

      if (!token) {
        setMessage('❌ Please login first');
        return;
      }
      // Create FormData for file upload
      const formDataToSend = new FormData();

      // Add all form fields
      const spotData = {
        title: formData.title,
        description: formData.description,
        location: {
          address: formData.address,
          city: formData.city,
          state: 'Maharashtra', // Since you're in Nashik
          pincode: formData.pincode,
          coordinates: {
            latitude: parseFloat(formData.latitude),
            longitude: parseFloat(formData.longitude)
          }
        },
        spotDetails: {
          type: formData.vehicleType,
          totalSpots: parseInt(formData.totalSpots),
          surfaceType: formData.parkingType === 'covered' ? 'paved' : 'paved',
          accessType: formData.parkingType === 'underground' ? 'basement' : 'ground-level'
        },
        pricing: {
          hourly: parseFloat(formData.hourlyRate),
          daily: parseFloat(formData.dailyRate),
          monthly: formData.monthlyRate ? parseFloat(formData.monthlyRate) : undefined
        },
        availability: {
          isActive: true,
          schedule: {
            monday: { start: formData.availableFrom, end: formData.availableTill, available: formData.availableDays.includes('monday') },
            tuesday: { start: formData.availableFrom, end: formData.availableTill, available: formData.availableDays.includes('tuesday') },
            wednesday: { start: formData.availableFrom, end: formData.availableTill, available: formData.availableDays.includes('wednesday') },
            thursday: { start: formData.availableFrom, end: formData.availableTill, available: formData.availableDays.includes('thursday') },
            friday: { start: formData.availableFrom, end: formData.availableTill, available: formData.availableDays.includes('friday') },
            saturday: { start: formData.availableFrom, end: formData.availableTill, available: formData.availableDays.includes('saturday') },
            sunday: { start: formData.availableFrom, end: formData.availableTill, available: formData.availableDays.includes('sunday') }
          }
        },
        amenities: {
          security: {
            cctv: formData.amenities.includes('CCTV Surveillance'),
            securityGuard: formData.amenities.includes('24/7 Security Guard'),
            wellLit: formData.amenities.includes('Well Lit Area')
          },
          convenience: {
            covered: formData.parkingType === 'covered',
            carWash: formData.amenities.includes('Car Washing'),
            evCharging: formData.amenities.includes('EV Charging'),
            valetService: formData.amenities.includes('Valet Service')
          }
        },
        contact: {
          phone: formData.contactPhone,
          email: formData.contactEmail
        },
        instructions: {
          special: formData.instructions
        },
        verification: {
          status: 'approved' // Auto-approve for now
        }
      };

      // Add JSON data as string
      Object.keys(spotData).forEach(key => {
        if (typeof spotData[key] === 'object') {
          formDataToSend.append(key, JSON.stringify(spotData[key]));
        } else {
          formDataToSend.append(key, spotData[key]);
        }
      });

      // Add images
      selectedImages.forEach((image, index) => {
        formDataToSend.append('images', image);
      });

      // Test with simple endpoint first
      console.log('Sending data to backend...');

      // Try the test endpoint first
      try {
        const testResponse = await fetch('http://localhost:3001/api/parking/test-create', {
          method: 'POST',
          body: formDataToSend
        });
        const testResult = await testResponse.json();
        console.log('Test endpoint response:', testResult);
      } catch (testError) {
        console.error('Test endpoint error:', testError);
      }

      const response = await parkingAPI.createSpot(formDataToSend);

      if (response.data.success) {
        setMessage('✅ Parking spot created successfully!');
        onSuccess && onSuccess();
        onClose();
      }
    } catch (error) {
      console.error('Error creating spot:', error);
      console.error('Error response:', error.response);
      console.error('Error message:', error.message);

      let errorMessage = 'Failed to create parking spot';

      if (error.response) {
        // Server responded with error status
        errorMessage = error.response.data?.message || `Server error: ${error.response.status}`;
      } else if (error.request) {
        // Request was made but no response received
        errorMessage = 'No response from server. Please check if backend is running.';
      } else {
        // Something else happened
        errorMessage = error.message;
      }

      setMessage(`❌ Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(0,0,0,0.5)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000
    }}>
      <div style={{
        background: 'white',
        borderRadius: '15px',
        padding: '40px',
        maxWidth: '800px',
        width: '90%',
        maxHeight: '90vh',
        overflowY: 'auto'
      }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '30px' }}>
          <h2 style={{ color: '#2c3e50', margin: 0, fontSize: '24px', fontWeight: '700' }}>Add New Parking Spot</h2>
          <button
            onClick={onClose}
            style={{ background: 'none', border: 'none', fontSize: '24px', cursor: 'pointer', color: '#666' }}
          >
            ×
          </button>
        </div>

        {message && (
          <div style={{
            padding: '15px',
            background: message.includes('❌') ? '#f8d7da' : '#d4edda',
            color: message.includes('❌') ? '#721c24' : '#155724',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '16px',
            fontWeight: '500'
          }}>
            {message}
          </div>
        )}

        <form onSubmit={handleSubmit} style={{ display: 'grid', gap: '25px' }}>
          {/* Basic Information */}
          <div>
            <h3 style={{ color: '#34495e', marginBottom: '15px', fontSize: '18px' }}>Basic Information</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <input
                type="text"
                name="title"
                placeholder="Parking Spot Title"
                value={formData.title}
                onChange={handleInputChange}
                required
                style={inputStyle}
              />
              <input
                type="text"
                name="city"
                placeholder="City (e.g., Nashik)"
                value={formData.city}
                onChange={handleInputChange}
                required
                style={inputStyle}
              />
            </div>
            <textarea
              name="description"
              placeholder="Detailed description of your parking space..."
              rows="3"
              value={formData.description}
              onChange={handleInputChange}
              required
              style={{...inputStyle, marginTop: '15px'}}
            />
          </div>

          {/* Location Details */}
          <div>
            <h3 style={{ color: '#34495e', marginBottom: '15px', fontSize: '18px' }}>Location Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: '15px' }}>
              <input
                type="text"
                name="address"
                placeholder="Full Address"
                value={formData.address}
                onChange={handleInputChange}
                required
                style={inputStyle}
              />
              <input
                type="text"
                name="pincode"
                placeholder="Pincode"
                value={formData.pincode}
                onChange={handleInputChange}
                required
                pattern="[0-9]{6}"
                style={inputStyle}
              />
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginTop: '15px' }}>
              <input
                type="number"
                name="latitude"
                placeholder="Latitude (for GPS)"
                value={formData.latitude}
                onChange={handleInputChange}
                step="any"
                style={inputStyle}
              />
              <input
                type="number"
                name="longitude"
                placeholder="Longitude (for GPS)"
                value={formData.longitude}
                onChange={handleInputChange}
                step="any"
                style={inputStyle}
              />
            </div>
          </div>

          {/* Parking Details */}
          <div>
            <h3 style={{ color: '#34495e', marginBottom: '15px', fontSize: '18px' }}>Parking Details</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px' }}>
              <select
                name="vehicleType"
                value={formData.vehicleType}
                onChange={handleInputChange}
                required
                style={inputStyle}
              >
                <option value="car">Car Only</option>
                <option value="bike">Bike Only</option>
                <option value="both">Both Car & Bike</option>
                <option value="truck">Truck/Heavy Vehicle</option>
              </select>
              <input
                type="number"
                name="totalSpots"
                placeholder="Total Spots Available"
                value={formData.totalSpots}
                onChange={handleInputChange}
                min="1"
                max="50"
                required
                style={inputStyle}
              />
              <select
                name="parkingType"
                value={formData.parkingType}
                onChange={handleInputChange}
                style={inputStyle}
              >
                <option value="open">Open Parking</option>
                <option value="covered">Covered Parking</option>
                <option value="underground">Underground Garage</option>
                <option value="multilevel">Multi-level Parking</option>
              </select>
            </div>
          </div>

          {/* Pricing */}
          <div>
            <h3 style={{ color: '#34495e', marginBottom: '15px', fontSize: '18px' }}>Pricing (₹)</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '15px' }}>
              <input
                type="number"
                name="hourlyRate"
                placeholder="Per Hour Rate (₹)"
                value={formData.hourlyRate}
                onChange={handleInputChange}
                min="1"
                required
                style={inputStyle}
              />
              <input
                type="number"
                name="dailyRate"
                placeholder="Per Day Rate (₹)"
                value={formData.dailyRate}
                onChange={handleInputChange}
                min="1"
                required
                style={inputStyle}
              />
              <input
                type="number"
                name="monthlyRate"
                placeholder="Monthly Rate (Optional)"
                value={formData.monthlyRate}
                onChange={handleInputChange}
                min="1"
                style={inputStyle}
              />
            </div>
          </div>

          {/* Features & Amenities */}
          <div>
            <h3 style={{ color: '#34495e', marginBottom: '15px', fontSize: '18px' }}>Features & Amenities</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '10px' }}>
              {['CCTV Surveillance', '24/7 Security Guard', 'Well Lit Area', 'Car Washing', 'EV Charging', 'Valet Service'].map((feature) => (
                <label key={feature} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <input
                    type="checkbox"
                    name="amenities"
                    value={feature}
                    checked={formData.amenities.includes(feature)}
                    onChange={handleInputChange}
                  />
                  <span style={{ fontSize: '14px' }}>{feature}</span>
                </label>
              ))}
            </div>
          </div>

          {/* Photo Upload */}
          <div>
            <h3 style={{ color: '#34495e', marginBottom: '15px', fontSize: '18px' }}>Photos (Upload up to 8 photos)</h3>
            <div style={{
              border: '2px dashed #bdc3c7',
              borderRadius: '10px',
              padding: '40px',
              textAlign: 'center',
              background: '#f8f9fa',
              cursor: 'pointer'
            }}
            onClick={() => document.getElementById('imageInput').click()}>
              <div style={{ fontSize: '48px', marginBottom: '15px' }}>📷</div>
              <p style={{ margin: 0, color: '#7f8c8d' }}>
                Click to upload photos or drag and drop<br/>
                JPG, PNG files up to 5MB each
              </p>
              <input
                id="imageInput"
                type="file"
                multiple
                accept="image/*"
                onChange={handleImageChange}
                style={{ display: 'none' }}
              />
            </div>
            {selectedImages.length > 0 && (
              <div style={{ marginTop: '15px' }}>
                <p style={{ fontWeight: '600', marginBottom: '10px' }}>{selectedImages.length} images selected:</p>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(100px, 1fr))', gap: '10px' }}>
                  {selectedImages.map((image, index) => (
                    <div key={index} style={{ position: 'relative', border: '1px solid #ddd', borderRadius: '5px', padding: '5px' }}>
                      <div style={{ fontSize: '12px', overflow: 'hidden', textOverflow: 'ellipsis' }}>
                        {image.name}
                      </div>
                      <button
                        type="button"
                        onClick={() => removeImage(index)}
                        style={{
                          position: 'absolute',
                          top: '2px',
                          right: '2px',
                          background: 'red',
                          color: 'white',
                          border: 'none',
                          borderRadius: '50%',
                          width: '20px',
                          height: '20px',
                          fontSize: '12px',
                          cursor: 'pointer'
                        }}
                      >
                        ×
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Contact Information */}
          <div>
            <h3 style={{ color: '#34495e', marginBottom: '15px', fontSize: '18px' }}>Contact Information</h3>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px' }}>
              <input
                type="tel"
                name="contactPhone"
                placeholder="Contact Phone"
                value={formData.contactPhone}
                onChange={handleInputChange}
                style={inputStyle}
              />
              <input
                type="email"
                name="contactEmail"
                placeholder="Contact Email"
                value={formData.contactEmail}
                onChange={handleInputChange}
                style={inputStyle}
              />
            </div>
            <textarea
              name="instructions"
              placeholder="Special instructions for customers..."
              rows="2"
              value={formData.instructions}
              onChange={handleInputChange}
              style={{...inputStyle, marginTop: '15px'}}
            />
          </div>

          {/* Payment Details */}
          <div>
            <h3 style={{ color: '#34495e', marginBottom: '15px', fontSize: '18px' }}>💳 Payment Information</h3>
            <div style={{
              background: '#f8f9fa',
              padding: '20px',
              borderRadius: '12px',
              border: '2px solid #e9ecef'
            }}>
              <p style={{
                color: '#6c757d',
                marginBottom: '20px',
                fontSize: '14px',
                lineHeight: '1.5'
              }}>
                Add your PhonePe/UPI details so customers can pay you directly. Platform charges 15% commission on successful bookings.
              </p>

              {/* Payment Method Selection */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{
                  display: 'block',
                  marginBottom: '8px',
                  fontWeight: '600',
                  color: '#495057'
                }}>
                  Preferred Payment Method
                </label>
                <select
                  name="preferredPaymentMethod"
                  value={formData.preferredPaymentMethod}
                  onChange={handleInputChange}
                  style={inputStyle}
                >
                  <option value="phonepe">📱 PhonePe Number</option>
                  <option value="upi">💳 UPI ID</option>
                  <option value="qr_code">📷 QR Code</option>
                </select>
              </div>

              {/* PhonePe Number */}
              {(formData.preferredPaymentMethod === 'phonepe' || formData.preferredPaymentMethod === 'qr_code') && (
                <div style={{ marginBottom: '15px' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontWeight: '600',
                    color: '#495057'
                  }}>
                    PhonePe Mobile Number
                  </label>
                  <input
                    type="tel"
                    name="phonepeNumber"
                    placeholder="Enter PhonePe registered mobile number"
                    value={formData.phonepeNumber}
                    onChange={handleInputChange}
                    pattern="[6-9][0-9]{9}"
                    style={inputStyle}
                  />
                  <small style={{ color: '#6c757d', fontSize: '12px' }}>
                    Enter the mobile number registered with PhonePe
                  </small>
                </div>
              )}

              {/* UPI ID */}
              {(formData.preferredPaymentMethod === 'upi' || formData.preferredPaymentMethod === 'qr_code') && (
                <div style={{ marginBottom: '15px' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontWeight: '600',
                    color: '#495057'
                  }}>
                    UPI ID
                  </label>
                  <input
                    type="text"
                    name="upiId"
                    placeholder="yourname@paytm or yourname@phonepe"
                    value={formData.upiId}
                    onChange={handleInputChange}
                    style={inputStyle}
                  />
                  <small style={{ color: '#6c757d', fontSize: '12px' }}>
                    Enter your UPI ID (e.g., yourname@paytm, yourname@phonepe)
                  </small>
                </div>
              )}

              {/* QR Code Upload */}
              {formData.preferredPaymentMethod === 'qr_code' && (
                <div style={{ marginBottom: '15px' }}>
                  <label style={{
                    display: 'block',
                    marginBottom: '8px',
                    fontWeight: '600',
                    color: '#495057'
                  }}>
                    Payment QR Code
                  </label>
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
                        const reader = new FileReader();
                        reader.onload = (e) => {
                          setQrCodeImage({
                            file: file,
                            preview: e.target.result
                          });
                        };
                        reader.readAsDataURL(file);
                      }
                    }}
                    style={{
                      ...inputStyle,
                      padding: '10px',
                      cursor: 'pointer'
                    }}
                  />
                  <small style={{ color: '#6c757d', fontSize: '12px' }}>
                    Upload your PhonePe/UPI payment QR code image
                  </small>

                  {qrCodeImage && (
                    <div style={{ marginTop: '10px', textAlign: 'center' }}>
                      <img
                        src={qrCodeImage.preview}
                        alt="QR Code Preview"
                        style={{
                          maxWidth: '200px',
                          maxHeight: '200px',
                          border: '2px solid #28a745',
                          borderRadius: '8px'
                        }}
                      />
                      <p style={{ color: '#28a745', fontSize: '12px', marginTop: '5px' }}>
                        ✅ QR Code uploaded successfully
                      </p>
                    </div>
                  )}
                </div>
              )}

              <div style={{
                background: '#fff3cd',
                border: '1px solid #ffeaa7',
                borderRadius: '8px',
                padding: '15px',
                marginTop: '15px'
              }}>
                <div style={{ fontSize: '14px', color: '#856404', lineHeight: '1.5' }}>
                  <strong>💡 How it works:</strong><br/>
                  • Customers pay you directly via PhonePe/UPI<br/>
                  • Platform charges 15% commission on confirmed bookings<br/>
                  • You receive 85% of the booking amount<br/>
                  • Commission is collected separately
                </div>
              </div>
            </div>
          </div>

          {/* Submit Buttons */}
          <div style={{ display: 'flex', gap: '15px', justifyContent: 'flex-end', marginTop: '20px' }}>
            <button
              type="button"
              onClick={onClose}
              style={{
                padding: '12px 30px',
                border: '2px solid #95a5a6',
                background: 'transparent',
                color: '#7f8c8d',
                borderRadius: '8px',
                cursor: 'pointer',
                fontWeight: '600'
              }}
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              style={{
                padding: '12px 30px',
                background: loading ? '#ccc' : 'linear-gradient(135deg, #56ab2f 0%, #a8e6cf 100%)',
                color: 'white',
                border: 'none',
                borderRadius: '8px',
                cursor: loading ? 'not-allowed' : 'pointer',
                fontWeight: '700'
              }}
            >
              {loading ? 'Creating...' : 'Create Parking Spot'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default AddParkingSpotForm;