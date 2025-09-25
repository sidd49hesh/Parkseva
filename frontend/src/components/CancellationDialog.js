// src/components/CancellationDialog.js
import React, { useState, useEffect } from 'react';

const CancellationDialog = ({
  booking,
  isOpen,
  onClose,
  onConfirm,
  userRole = 'user'
}) => {
  const [reason, setReason] = useState('');
  const [category, setCategory] = useState('user_request');
  const [customRefundPercentage, setCustomRefundPercentage] = useState('');
  const [refundPreview, setRefundPreview] = useState(null);
  const [isCalculating, setIsCalculating] = useState(false);

  // Cancellation categories with descriptions
  const categories = [
    { value: 'user_request', label: 'Personal Reasons', description: 'Change of plans or personal reasons', userOnly: false },
    { value: 'emergency', label: 'Emergency', description: 'Medical or family emergency', ownerOnly: true },
    { value: 'weather', label: 'Weather Conditions', description: 'Severe weather preventing usage', ownerOnly: true },
    { value: 'technical', label: 'Technical Issues', description: 'System or equipment problems', ownerOnly: true },
    { value: 'owner_unavailable', label: 'Spot Unavailable', description: 'Parking spot not available', ownerOnly: true },
    { value: 'policy_violation', label: 'Policy Violation', description: 'Booking terms violated', adminOnly: true },
    { value: 'other', label: 'Other', description: 'Other reasons not listed above', userOnly: false }
  ];

  // Filter categories based on user role
  const availableCategories = categories.filter(cat => {
    if (cat.adminOnly && userRole !== 'admin') return false;
    if (cat.ownerOnly && userRole === 'user') return false;
    return true;
  });

  // Calculate estimated refund when category changes
  useEffect(() => {
    if (booking && isOpen) {
      calculateRefundPreview();
    }
  }, [category, customRefundPercentage, booking, isOpen]);

  const calculateRefundPreview = () => {
    if (!booking) return;

    setIsCalculating(true);

    // Simulate the backend calculation logic for preview
    setTimeout(() => {
      const now = new Date();
      const startDate = new Date(booking.startDate);
      const hoursDiff = (startDate - now) / (1000 * 60 * 60);
      const daysDiff = hoursDiff / 24;

      let percentage = 0;
      let policy = 'none';
      let processingFee = 0;

      // Apply the same logic as backend
      if (['emergency', 'owner_unavailable', 'weather', 'technical'].includes(category)) {
        percentage = 100;
        policy = 'full';
      } else if (category === 'policy_violation') {
        percentage = 0;
        policy = 'none';
      } else if (userRole === 'admin' && customRefundPercentage) {
        percentage = Math.min(100, Math.max(0, parseFloat(customRefundPercentage)));
        policy = 'custom';
      } else {
        // Standard timing-based policy
        if (daysDiff >= 7) {
          percentage = 100;
          policy = 'full';
        } else if (daysDiff >= 3) {
          percentage = 75;
          policy = 'partial';
        } else if (daysDiff >= 1) {
          percentage = 50;
          policy = 'partial';
        } else if (hoursDiff >= 4) {
          percentage = 25;
          policy = 'partial';
        } else if (hoursDiff >= 1) {
          percentage = 10;
          policy = 'partial';
        }
      }

      // Calculate processing fee
      if (policy === 'partial' && percentage > 0) {
        processingFee = Math.min(20, booking.pricing.totalAmount * 0.05);
      }

      const grossRefund = Math.round(booking.pricing.totalAmount * (percentage / 100));
      const netRefund = Math.max(0, grossRefund - processingFee);

      setRefundPreview({
        grossAmount: grossRefund,
        processingFee: processingFee,
        netAmount: netRefund,
        percentage: percentage,
        policy: policy,
        timing: {
          hours: Math.round(hoursDiff * 10) / 10,
          days: Math.round(daysDiff * 10) / 10
        }
      });

      setIsCalculating(false);
    }, 300);
  };

  const handleConfirm = () => {
    if (!reason.trim()) {
      alert('Please provide a reason for cancellation');
      return;
    }

    console.log('🧪 Debug cancellation data:', {
      reason: reason.trim(),
      category,
      customRefundPercentage,
      userRole
    });

    const refundPercentage = (userRole === 'admin' && customRefundPercentage) ?
                           parseFloat(customRefundPercentage) : null;

    onConfirm(reason.trim(), category, refundPercentage);
  };

  const handleClose = () => {
    setReason('');
    setCategory('user_request');
    setCustomRefundPercentage('');
    setRefundPreview(null);
    onClose();
  };

  if (!isOpen || !booking) return null;

  const overlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.7)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000
  };

  const dialogStyle = {
    backgroundColor: 'white',
    borderRadius: '15px',
    padding: '30px',
    maxWidth: '600px',
    width: '90%',
    maxHeight: '90vh',
    overflowY: 'auto',
    boxShadow: '0 20px 60px rgba(0,0,0,0.3)'
  };

  const inputStyle = {
    width: '100%',
    padding: '12px',
    border: '2px solid #e9ecef',
    borderRadius: '8px',
    fontSize: '14px',
    outline: 'none'
  };

  const buttonStyle = {
    padding: '12px 24px',
    borderRadius: '8px',
    border: 'none',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer',
    margin: '0 8px'
  };

  return (
    <div style={overlayStyle} onClick={(e) => e.target === e.currentTarget && handleClose()}>
      <div style={dialogStyle}>
        <div style={{ textAlign: 'center', marginBottom: '25px' }}>
          <div style={{ fontSize: '48px', marginBottom: '10px' }}>⚠️</div>
          <h2 style={{ color: '#e74c3c', margin: '0 0 10px 0' }}>Cancel Booking</h2>
          <p style={{ color: '#6c757d', margin: 0 }}>
            Booking ID: <strong>{booking.bookingId}</strong>
          </p>
          <p style={{ color: '#6c757d', margin: '5px 0 0 0', fontSize: '14px' }}>
            {booking.parkingSpot?.title || 'Parking Spot'}
          </p>
        </div>

        {/* Cancellation Category */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#495057' }}>
            Cancellation Category <span style={{ color: '#e74c3c' }}>*</span>
          </label>
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            style={inputStyle}
          >
            {availableCategories.map(cat => (
              <option key={cat.value} value={cat.value}>
                {cat.label} - {cat.description}
              </option>
            ))}
          </select>
        </div>

        {/* Admin Custom Refund Percentage */}
        {userRole === 'admin' && (
          <div style={{ marginBottom: '20px' }}>
            <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#495057' }}>
              Custom Refund Percentage (0-100)
            </label>
            <input
              type="number"
              min="0"
              max="100"
              value={customRefundPercentage}
              onChange={(e) => setCustomRefundPercentage(e.target.value)}
              placeholder="Leave empty for automatic calculation"
              style={inputStyle}
            />
            <small style={{ color: '#6c757d', fontSize: '12px' }}>
              Override automatic refund calculation (admin only)
            </small>
          </div>
        )}

        {/* Cancellation Reason */}
        <div style={{ marginBottom: '20px' }}>
          <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#495057' }}>
            Reason for Cancellation <span style={{ color: '#e74c3c' }}>*</span>
          </label>
          <textarea
            value={reason}
            onChange={(e) => setReason(e.target.value)}
            placeholder="Please provide a detailed reason for cancelling this booking..."
            rows={4}
            style={{
              ...inputStyle,
              resize: 'vertical',
              minHeight: '100px'
            }}
          />
        </div>

        {/* Refund Preview */}
        {refundPreview && (
          <div style={{
            backgroundColor: '#f8f9fa',
            padding: '20px',
            borderRadius: '12px',
            marginBottom: '20px',
            border: '1px solid #e9ecef'
          }}>
            <h4 style={{ color: '#495057', margin: '0 0 15px 0', fontSize: '16px' }}>
              💰 Refund Preview
            </h4>

            {isCalculating ? (
              <div style={{ textAlign: 'center', color: '#6c757d' }}>
                Calculating refund...
              </div>
            ) : (
              <>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', marginBottom: '15px' }}>
                  <div>
                    <div style={{ fontSize: '12px', color: '#6c757d', fontWeight: '600' }}>ORIGINAL AMOUNT</div>
                    <div style={{ fontSize: '16px', fontWeight: '700', color: '#495057' }}>
                      ₹{booking.pricing.totalAmount}
                    </div>
                  </div>
                  <div>
                    <div style={{ fontSize: '12px', color: '#6c757d', fontWeight: '600' }}>REFUND PERCENTAGE</div>
                    <div style={{ fontSize: '16px', fontWeight: '700', color: '#495057' }}>
                      {refundPreview.percentage}%
                    </div>
                  </div>
                </div>

                {refundPreview.netAmount > 0 && (
                  <div style={{ borderTop: '1px solid #e9ecef', paddingTop: '15px' }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                      <span style={{ color: '#6c757d' }}>Gross Refund:</span>
                      <span style={{ fontWeight: '600' }}>₹{refundPreview.grossAmount}</span>
                    </div>
                    {refundPreview.processingFee > 0 && (
                      <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px' }}>
                        <span style={{ color: '#6c757d' }}>Processing Fee:</span>
                        <span style={{ color: '#e74c3c', fontWeight: '600' }}>-₹{refundPreview.processingFee}</span>
                      </div>
                    )}
                    <div style={{ display: 'flex', justifyContent: 'space-between', paddingTop: '8px', borderTop: '1px solid #e9ecef' }}>
                      <span style={{ fontWeight: '700', color: '#495057' }}>Net Refund:</span>
                      <span style={{ fontWeight: '700', fontSize: '18px', color: '#28a745' }}>
                        ₹{refundPreview.netAmount}
                      </span>
                    </div>
                  </div>
                )}

                {refundPreview.netAmount === 0 && (
                  <div style={{
                    textAlign: 'center',
                    color: '#e74c3c',
                    fontWeight: '600',
                    padding: '15px',
                    backgroundColor: '#fff5f5',
                    borderRadius: '8px',
                    border: '1px solid #fed7d7'
                  }}>
                    No refund applicable for this cancellation
                  </div>
                )}

                <div style={{ marginTop: '15px', fontSize: '12px', color: '#6c757d' }}>
                  Time until booking: {refundPreview.timing.days.toFixed(1)} days ({refundPreview.timing.hours.toFixed(1)} hours)
                </div>
              </>
            )}
          </div>
        )}

        {/* Warning */}
        <div style={{
          backgroundColor: '#fff3cd',
          color: '#856404',
          padding: '15px',
          borderRadius: '8px',
          border: '1px solid #ffeaa7',
          marginBottom: '20px',
          fontSize: '14px'
        }}>
          <strong>⚠️ Important:</strong> This action cannot be undone.
          {refundPreview?.netAmount > 0
            ? ' Refund processing may take 3-7 business days.'
            : ' No refund will be processed for this cancellation.'
          }
        </div>

        {/* Action Buttons */}
        <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '10px' }}>
          <button
            onClick={handleClose}
            style={{
              ...buttonStyle,
              backgroundColor: '#6c757d',
              color: 'white'
            }}
          >
            Keep Booking
          </button>
          <button
            onClick={handleConfirm}
            disabled={!reason.trim()}
            style={{
              ...buttonStyle,
              backgroundColor: !reason.trim() ? '#ccc' : '#e74c3c',
              color: 'white',
              cursor: !reason.trim() ? 'not-allowed' : 'pointer'
            }}
          >
            Cancel Booking
          </button>
        </div>
      </div>
    </div>
  );
};

export default CancellationDialog;