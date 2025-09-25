import React, { useState } from 'react';
import { paymentAPI } from '../services/api';

function ScreenshotPayment({ booking, onSuccess, onCancel }) {
  const [formData, setFormData] = useState({
    amount: booking?.pricing?.totalAmount || '',
    paymentMethod: 'upi',
    screenshot: '',
    notes: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [dragOver, setDragOver] = useState(false);

  const handleInputChange = (e) => {
    setFormData({
      ...formData,
      [e.target.name]: e.target.value
    });
  };

  const handleFileUpload = (file) => {
    if (!file) return;

    // Check file type
    if (!file.type.startsWith('image/')) {
      setError('Please select an image file (PNG, JPG, etc.)');
      return;
    }

    // Check file size (5MB max)
    if (file.size > 5 * 1024 * 1024) {
      setError('Image size should be less than 5MB');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      setFormData({
        ...formData,
        screenshot: e.target.result
      });
      setError('');
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setDragOver(false);
    const file = e.dataTransfer.files[0];
    handleFileUpload(file);
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    handleFileUpload(file);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();

    if (!formData.screenshot) {
      setError('Please upload a payment screenshot');
      return;
    }

    if (!formData.amount || parseFloat(formData.amount) <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    setLoading(true);
    setError('');

    try {
      const response = await paymentAPI.submitScreenshot({
        bookingId: booking.id || booking._id,
        amount: parseFloat(formData.amount),
        paymentMethod: formData.paymentMethod,
        screenshot: formData.screenshot,
        notes: formData.notes
      });

      if (response.data.success) {
        console.log('✅ Screenshot payment submitted:', response.data.data);
        onSuccess({
          payment: response.data.data.payment,
          booking: response.data.data.booking,
          message: response.data.message
        });
      } else {
        setError(response.data.message || 'Failed to submit payment');
      }

    } catch (error) {
      console.error('❌ Screenshot payment error:', error);
      setError('Network error. Please check your connection and try again.');
    } finally {
      setLoading(false);
    }
  };

  const removeScreenshot = () => {
    setFormData({
      ...formData,
      screenshot: ''
    });
  };

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  return (
    <div style={{
      background: 'white',
      borderRadius: '12px',
      padding: '30px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
      maxWidth: '600px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{
        textAlign: 'center',
        marginBottom: '30px'
      }}>
        <h2 style={{
          color: '#2c3e50',
          margin: '0 0 10px 0',
          fontSize: '24px',
          fontWeight: '700'
        }}>
          📱 Payment Screenshot
        </h2>
        <p style={{
          color: '#7f8c8d',
          margin: 0,
          fontSize: '14px'
        }}>
          Upload your payment screenshot for manual verification
        </p>
      </div>

      {/* Booking Summary */}
      <div style={{
        background: '#f8f9fa',
        borderRadius: '8px',
        padding: '20px',
        marginBottom: '20px'
      }}>
        <h3 style={{
          color: '#2c3e50',
          margin: '0 0 15px 0',
          fontSize: '16px',
          fontWeight: '600'
        }}>
          Booking Summary
        </h3>

        <div style={{ marginBottom: '10px' }}>
          <strong>Booking ID:</strong> {booking?.bookingId}
        </div>

        <div style={{ marginBottom: '10px' }}>
          <strong>Expected Amount:</strong> {formatAmount(booking?.pricing?.totalAmount || 0)}
        </div>

        {booking?.parkingSpot && (
          <div style={{ marginBottom: '10px' }}>
            <strong>Parking Spot:</strong> {booking.parkingSpot}
          </div>
        )}
      </div>

      <form onSubmit={handleSubmit}>
        {/* Amount Input */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{
            display: 'block',
            marginBottom: '8px',
            fontWeight: '600',
            color: '#495057'
          }}>
            Amount Paid (₹) *
          </label>
          <input
            type="number"
            name="amount"
            value={formData.amount}
            onChange={handleInputChange}
            step="0.01"
            min="1"
            required
            placeholder="Enter the amount you paid"
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #e9ecef',
              borderRadius: '8px',
              fontSize: '16px',
              outline: 'none',
              transition: 'border-color 0.3s ease'
            }}
            onFocus={(e) => e.target.style.borderColor = '#007bff'}
            onBlur={(e) => e.target.style.borderColor = '#e9ecef'}
          />
        </div>

        {/* Payment Method */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{
            display: 'block',
            marginBottom: '8px',
            fontWeight: '600',
            color: '#495057'
          }}>
            Payment Method *
          </label>
          <select
            name="paymentMethod"
            value={formData.paymentMethod}
            onChange={handleInputChange}
            required
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #e9ecef',
              borderRadius: '8px',
              fontSize: '16px',
              outline: 'none',
              backgroundColor: 'white'
            }}
          >
            <option value="upi">UPI (PhonePe, Google Pay, etc.)</option>
            <option value="netbanking">Net Banking</option>
            <option value="card">Credit/Debit Card</option>
            <option value="wallet">Digital Wallet</option>
            <option value="cash">Cash</option>
          </select>
        </div>

        {/* Screenshot Upload */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{
            display: 'block',
            marginBottom: '8px',
            fontWeight: '600',
            color: '#495057'
          }}>
            Payment Screenshot *
          </label>

          {!formData.screenshot ? (
            <div
              onDrop={handleDrop}
              onDragOver={(e) => {
                e.preventDefault();
                setDragOver(true);
              }}
              onDragLeave={() => setDragOver(false)}
              style={{
                border: `2px dashed ${dragOver ? '#007bff' : '#e9ecef'}`,
                borderRadius: '8px',
                padding: '30px',
                textAlign: 'center',
                backgroundColor: dragOver ? '#f8f9fa' : 'white',
                cursor: 'pointer',
                transition: 'all 0.3s ease'
              }}
              onClick={() => document.getElementById('fileInput').click()}
            >
              <div style={{
                fontSize: '48px',
                marginBottom: '15px',
                color: '#6c757d'
              }}>
                📸
              </div>
              <p style={{
                color: '#495057',
                margin: '0 0 10px 0',
                fontSize: '16px',
                fontWeight: '600'
              }}>
                Click to upload or drag & drop
              </p>
              <p style={{
                color: '#6c757d',
                margin: 0,
                fontSize: '14px'
              }}>
                PNG, JPG, JPEG up to 5MB
              </p>

              <input
                id="fileInput"
                type="file"
                accept="image/*"
                onChange={handleFileSelect}
                style={{ display: 'none' }}
              />
            </div>
          ) : (
            <div style={{
              border: '2px solid #28a745',
              borderRadius: '8px',
              padding: '15px',
              position: 'relative'
            }}>
              <img
                src={formData.screenshot}
                alt="Payment Screenshot"
                style={{
                  width: '100%',
                  maxHeight: '300px',
                  objectFit: 'contain',
                  borderRadius: '4px'
                }}
              />
              <button
                type="button"
                onClick={removeScreenshot}
                style={{
                  position: 'absolute',
                  top: '10px',
                  right: '10px',
                  background: '#dc3545',
                  color: 'white',
                  border: 'none',
                  borderRadius: '50%',
                  width: '30px',
                  height: '30px',
                  cursor: 'pointer',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '16px',
                  fontWeight: 'bold'
                }}
              >
                ×
              </button>
            </div>
          )}
        </div>

        {/* Notes */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{
            display: 'block',
            marginBottom: '8px',
            fontWeight: '600',
            color: '#495057'
          }}>
            Additional Notes (Optional)
          </label>
          <textarea
            name="notes"
            value={formData.notes}
            onChange={handleInputChange}
            placeholder="Any additional information about the payment..."
            rows="3"
            style={{
              width: '100%',
              padding: '12px',
              border: '2px solid #e9ecef',
              borderRadius: '8px',
              fontSize: '14px',
              outline: 'none',
              resize: 'vertical',
              fontFamily: 'inherit'
            }}
          />
        </div>

        {/* Error Message */}
        {error && (
          <div style={{
            background: '#f8d7da',
            color: '#721c24',
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '14px',
            border: '1px solid #f5c6cb'
          }}>
            {error}
          </div>
        )}

        {/* Buttons */}
        <div style={{ display: 'flex', gap: '15px' }}>
          <button
            type="button"
            onClick={onCancel}
            disabled={loading}
            style={{
              flex: 1,
              padding: '15px',
              border: '2px solid #6c757d',
              backgroundColor: 'transparent',
              color: '#6c757d',
              borderRadius: '8px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: '600'
            }}
          >
            Cancel
          </button>

          <button
            type="submit"
            disabled={loading || !formData.screenshot}
            style={{
              flex: 2,
              padding: '15px',
              border: 'none',
              backgroundColor: loading || !formData.screenshot ? '#6c757d' : '#28a745',
              color: 'white',
              borderRadius: '8px',
              cursor: loading || !formData.screenshot ? 'not-allowed' : 'pointer',
              fontSize: '16px',
              fontWeight: '600',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}
          >
            {loading ? (
              <>
                <div style={{
                  width: '20px',
                  height: '20px',
                  border: '2px solid transparent',
                  borderTop: '2px solid white',
                  borderRadius: '50%',
                  animation: 'spin 1s linear infinite'
                }}></div>
                Submitting...
              </>
            ) : (
              <>📤 Submit Payment</>
            )}
          </button>
        </div>

        {/* Info Box */}
        <div style={{
          backgroundColor: '#e3f2fd',
          border: '1px solid #bbdefb',
          borderRadius: '8px',
          padding: '15px',
          marginTop: '20px',
          fontSize: '14px',
          color: '#1976d2'
        }}>
          <strong>📋 What happens next?</strong>
          <ul style={{ margin: '8px 0 0 0', paddingLeft: '20px' }}>
            <li>Your payment screenshot will be reviewed by our team</li>
            <li>You'll receive confirmation within 24 hours</li>
            <li>Your booking will be confirmed once payment is verified</li>
          </ul>
        </div>
      </form>

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default ScreenshotPayment;