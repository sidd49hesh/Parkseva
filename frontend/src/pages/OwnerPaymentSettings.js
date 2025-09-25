import React, { useState, useEffect } from 'react';
import { ownerPaymentAPI } from '../services/api';

const OwnerPaymentSettings = () => {
  const [parkingSpots, setParkingSpots] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState({});
  const [selectedSpot, setSelectedSpot] = useState(null);
  const [formData, setFormData] = useState({
    phonepeNumber: '',
    upiId: '',
    preferredMethod: 'phonepe',
    merchantName: '',
    qrCodeImage: null
  });
  const [qrPreview, setQrPreview] = useState(null);

  useEffect(() => {
    loadPaymentSettings();
  }, []);

  const loadPaymentSettings = async () => {
    try {
      setLoading(true);
      const response = await ownerPaymentAPI.getPaymentSettings();
      setParkingSpots(response.data.data);
    } catch (error) {
      console.error('Error loading payment settings:', error);
      alert('Error loading payment settings');
    } finally {
      setLoading(false);
    }
  };

  const handleEditSpot = (spot) => {
    setSelectedSpot(spot);
    setFormData({
      phonepeNumber: spot.paymentDetails.phonepeNumber || '',
      upiId: spot.paymentDetails.upiId || '',
      preferredMethod: spot.paymentDetails.preferredMethod || 'phonepe',
      merchantName: spot.paymentDetails.merchantName || `${spot.title} Owner`,
      qrCodeImage: null
    });
    setQrPreview(spot.paymentDetails.qrCodeImage?.url || null);
  };

  const handleInputChange = (e) => {
    const { name, value } = e.target;
    setFormData(prev => ({
      ...prev,
      [name]: value
    }));
  };

  const handleFileChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      setFormData(prev => ({ ...prev, qrCodeImage: file }));

      // Create preview
      const reader = new FileReader();
      reader.onload = (e) => setQrPreview(e.target.result);
      reader.readAsDataURL(file);
    }
  };

  const handleSave = async () => {
    if (!selectedSpot) return;

    try {
      setSaving(prev => ({ ...prev, [selectedSpot.parkingSpotId]: true }));

      const submitData = new FormData();
      submitData.append('phonepeNumber', formData.phonepeNumber);
      submitData.append('upiId', formData.upiId);
      submitData.append('preferredMethod', formData.preferredMethod);
      submitData.append('merchantName', formData.merchantName);

      if (formData.qrCodeImage) {
        submitData.append('qrCodeImage', formData.qrCodeImage);
      }

      const response = await ownerPaymentAPI.updatePaymentSettings(selectedSpot.parkingSpotId, submitData);

      // Update the local state
      setParkingSpots(prev => prev.map(spot =>
        spot.parkingSpotId === selectedSpot.parkingSpotId
          ? response.data.data
          : spot
      ));

      alert('Payment details updated successfully!');
      setSelectedSpot(null);

    } catch (error) {
      console.error('Error updating payment details:', error);
      alert('Error updating payment details');
    } finally {
      setSaving(prev => ({ ...prev, [selectedSpot.parkingSpotId]: false }));
    }
  };

  const handleDeleteQR = async (spotId) => {
    if (!window.confirm('Are you sure you want to delete the QR code?')) return;

    try {
      await ownerPaymentAPI.deleteQRCode(spotId);

      // Update local state
      setParkingSpots(prev => prev.map(spot =>
        spot.parkingSpotId === spotId
          ? {
              ...spot,
              paymentDetails: {
                ...spot.paymentDetails,
                qrCodeImage: null
              }
            }
          : spot
      ));

      if (selectedSpot?.parkingSpotId === spotId) {
        setQrPreview(null);
      }

      alert('QR code deleted successfully!');
    } catch (error) {
      console.error('Error deleting QR code:', error);
      alert('Error deleting QR code');
    }
  };

  if (loading) {
    return (
      <div style={{
        display: 'flex',
        justifyContent: 'center',
        alignItems: 'center',
        height: '200px',
        fontSize: '18px'
      }}>
        Loading payment settings...
      </div>
    );
  }

  return (
    <div style={{
      maxWidth: '1200px',
      margin: '0 auto',
      padding: '20px',
      background: '#f8f9fa',
      minHeight: '100vh'
    }}>
      {/* Header */}
      <div style={{
        background: 'white',
        padding: '30px',
        borderRadius: '15px',
        marginBottom: '30px',
        boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
      }}>
        <h1 style={{
          color: '#2c3e50',
          marginBottom: '10px',
          fontSize: '32px',
          fontWeight: '700'
        }}>
          💳 Payment Settings
        </h1>
        <p style={{
          color: '#666',
          fontSize: '16px',
          marginBottom: '0'
        }}>
          Configure payment details for your parking spots. Users will see these options when paying for bookings.
        </p>
      </div>

      {/* Parking Spots List */}
      <div style={{
        display: 'grid',
        gap: '20px'
      }}>
        {parkingSpots.map(spot => (
          <div key={spot.parkingSpotId} style={{
            background: 'white',
            padding: '25px',
            borderRadius: '15px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
          }}>
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: '20px'
            }}>
              <h3 style={{ color: '#2c3e50', fontSize: '24px', margin: '0' }}>
                🅿️ {spot.title}
              </h3>
              <button
                onClick={() => handleEditSpot(spot)}
                style={{
                  background: 'linear-gradient(135deg, #007bff 0%, #0056b3 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                ⚙️ Edit Payment Details
              </button>
            </div>

            {/* Current Payment Details Display */}
            <div style={{
              background: '#f8f9fa',
              padding: '20px',
              borderRadius: '12px',
              border: '2px solid #e9ecef'
            }}>
              <h4 style={{ color: '#495057', marginBottom: '15px' }}>Current Payment Details:</h4>

              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '20px' }}>
                <div>
                  <div style={{ marginBottom: '10px' }}>
                    <strong>📱 PhonePe Number:</strong>{' '}
                    <span style={{ color: spot.paymentDetails.phonepeNumber ? '#28a745' : '#dc3545' }}>
                      {spot.paymentDetails.phonepeNumber || 'Not configured'}
                    </span>
                  </div>
                  <div style={{ marginBottom: '10px' }}>
                    <strong>💳 UPI ID:</strong>{' '}
                    <span style={{ color: spot.paymentDetails.upiId ? '#28a745' : '#dc3545' }}>
                      {spot.paymentDetails.upiId || 'Not configured'}
                    </span>
                  </div>
                  <div>
                    <strong>⭐ Preferred Method:</strong>{' '}
                    <span style={{
                      background: '#007bff',
                      color: 'white',
                      padding: '2px 8px',
                      borderRadius: '12px',
                      fontSize: '12px'
                    }}>
                      {spot.paymentDetails.preferredMethod || 'phonepe'}
                    </span>
                  </div>
                </div>

                <div>
                  <strong>📷 QR Code:</strong>
                  {spot.paymentDetails.qrCodeImage?.url ? (
                    <div style={{ marginTop: '10px' }}>
                      <img
                        src={spot.paymentDetails.qrCodeImage.url}
                        alt="Payment QR Code"
                        style={{
                          width: '100px',
                          height: '100px',
                          objectFit: 'cover',
                          borderRadius: '8px',
                          border: '2px solid #007bff'
                        }}
                      />
                      <br />
                      <button
                        onClick={() => handleDeleteQR(spot.parkingSpotId)}
                        style={{
                          background: '#dc3545',
                          color: 'white',
                          border: 'none',
                          padding: '5px 10px',
                          borderRadius: '5px',
                          cursor: 'pointer',
                          marginTop: '5px',
                          fontSize: '12px'
                        }}
                      >
                        🗑️ Delete QR
                      </button>
                    </div>
                  ) : (
                    <span style={{ color: '#dc3545' }}>Not configured</span>
                  )}
                </div>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Modal */}
      {selectedSpot && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          background: 'rgba(0,0,0,0.8)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1000
        }}>
          <div style={{
            background: 'white',
            padding: '30px',
            borderRadius: '15px',
            width: '90%',
            maxWidth: '600px',
            maxHeight: '90vh',
            overflow: 'auto'
          }}>
            <h2 style={{ color: '#2c3e50', marginBottom: '20px' }}>
              💳 Edit Payment Details - {selectedSpot.title}
            </h2>

            <form onSubmit={(e) => { e.preventDefault(); handleSave(); }}>
              {/* PhonePe Number */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px' }}>
                  📱 PhonePe Number
                </label>
                <input
                  type="tel"
                  name="phonepeNumber"
                  value={formData.phonepeNumber}
                  onChange={handleInputChange}
                  placeholder="9876543210"
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e9ecef',
                    borderRadius: '8px',
                    fontSize: '16px'
                  }}
                />
              </div>

              {/* UPI ID */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px' }}>
                  💳 UPI ID
                </label>
                <input
                  type="text"
                  name="upiId"
                  value={formData.upiId}
                  onChange={handleInputChange}
                  placeholder="yourname@phonepe"
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e9ecef',
                    borderRadius: '8px',
                    fontSize: '16px'
                  }}
                />
              </div>

              {/* Preferred Method */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px' }}>
                  ⭐ Preferred Method
                </label>
                <select
                  name="preferredMethod"
                  value={formData.preferredMethod}
                  onChange={handleInputChange}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e9ecef',
                    borderRadius: '8px',
                    fontSize: '16px'
                  }}
                >
                  <option value="phonepe">PhonePe</option>
                  <option value="upi">UPI ID</option>
                  <option value="qr_code">QR Code</option>
                </select>
              </div>

              {/* Merchant Name */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px' }}>
                  🏪 Merchant Name
                </label>
                <input
                  type="text"
                  name="merchantName"
                  value={formData.merchantName}
                  onChange={handleInputChange}
                  placeholder={`${selectedSpot.title} Owner`}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e9ecef',
                    borderRadius: '8px',
                    fontSize: '16px'
                  }}
                />
              </div>

              {/* QR Code Upload */}
              <div style={{ marginBottom: '20px' }}>
                <label style={{ display: 'block', fontWeight: '600', marginBottom: '8px' }}>
                  📷 QR Code Image
                </label>
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  style={{
                    width: '100%',
                    padding: '12px',
                    border: '2px solid #e9ecef',
                    borderRadius: '8px'
                  }}
                />
                {qrPreview && (
                  <div style={{ marginTop: '10px' }}>
                    <img
                      src={qrPreview}
                      alt="QR Preview"
                      style={{
                        width: '150px',
                        height: '150px',
                        objectFit: 'cover',
                        borderRadius: '8px',
                        border: '2px solid #007bff'
                      }}
                    />
                  </div>
                )}
              </div>

              {/* Action Buttons */}
              <div style={{ display: 'flex', gap: '15px', justifyContent: 'flex-end' }}>
                <button
                  type="button"
                  onClick={() => setSelectedSpot(null)}
                  style={{
                    background: '#6c757d',
                    color: 'white',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={saving[selectedSpot.parkingSpotId]}
                  style={{
                    background: saving[selectedSpot.parkingSpotId]
                      ? '#95a5a6'
                      : 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
                    color: 'white',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '8px',
                    cursor: saving[selectedSpot.parkingSpotId] ? 'not-allowed' : 'pointer',
                    fontWeight: '600'
                  }}
                >
                  {saving[selectedSpot.parkingSpotId] ? '⏳ Saving...' : '💾 Save Changes'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default OwnerPaymentSettings;