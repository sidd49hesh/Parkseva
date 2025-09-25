// src/components/BookingManagementModal.js
import React, { useState } from 'react';

const BookingManagementModal = ({ booking, isOpen, onClose, onStatusUpdate }) => {
  const [selectedAction, setSelectedAction] = useState('');
  const [reason, setReason] = useState('');
  const [loading, setLoading] = useState(false);

  if (!isOpen || !booking) return null;

  const getStatusColor = (status) => {
    const colors = {
      pending: '#ffc107',
      confirmed: '#28a745',
      active: '#007bff',
      completed: '#6c757d',
      cancelled: '#dc3545',
      'no-show': '#fd7e14'
    };
    return colors[status] || '#6c757d';
  };

  const getAvailableActions = (status) => {
    switch (status) {
      case 'pending':
        return [
          { value: 'confirmed', label: 'Confirm Booking', color: '#28a745', icon: '✅' },
          { value: 'cancelled', label: 'Reject Booking', color: '#dc3545', icon: '❌' }
        ];
      case 'confirmed':
        return [
          { value: 'active', label: 'Mark as Active', color: '#007bff', icon: '▶️' },
          { value: 'cancelled', label: 'Cancel Booking', color: '#dc3545', icon: '🚫' },
          { value: 'no-show', label: 'Mark No-Show', color: '#fd7e14', icon: '👻' }
        ];
      case 'active':
        return [
          { value: 'completed', label: 'Complete Booking', color: '#6c757d', icon: '🏁' },
          { value: 'cancelled', label: 'Cancel Booking', color: '#dc3545', icon: '🚫' }
        ];
      default:
        return [];
    }
  };

  const handleStatusUpdate = async () => {
    if (!selectedAction) {
      alert('Please select an action');
      return;
    }

    if (!reason.trim() && ['cancelled', 'no-show'].includes(selectedAction)) {
      alert('Please provide a reason for cancellation/no-show');
      return;
    }

    setLoading(true);
    try {
      await onStatusUpdate(booking._id, selectedAction, reason.trim() || `Booking ${selectedAction} by owner`);
      onClose();
    } catch (error) {
      console.error('Status update error:', error);
    } finally {
      setLoading(false);
    }
  };

  const formatDateTime = (dateString) => {
    return new Date(dateString).toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const availableActions = getAvailableActions(booking.status);

  const overlayStyle = {
    position: 'fixed',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    backgroundColor: 'rgba(0, 0, 0, 0.75)',
    display: 'flex',
    justifyContent: 'center',
    alignItems: 'center',
    zIndex: 1000,
    padding: '20px'
  };

  const modalStyle = {
    backgroundColor: 'white',
    borderRadius: '16px',
    width: '100%',
    maxWidth: '700px',
    maxHeight: '90vh',
    overflowY: 'auto',
    boxShadow: '0 25px 50px rgba(0,0,0,0.25)'
  };

  const headerStyle = {
    background: 'linear-gradient(135deg, #667eea 0%, #764ba2 100%)',
    color: 'white',
    padding: '25px 30px',
    borderRadius: '16px 16px 0 0',
    position: 'relative'
  };

  const closeButtonStyle = {
    position: 'absolute',
    top: '20px',
    right: '25px',
    background: 'rgba(255,255,255,0.2)',
    border: 'none',
    color: 'white',
    width: '35px',
    height: '35px',
    borderRadius: '50%',
    fontSize: '20px',
    cursor: 'pointer',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'center'
  };

  const contentStyle = {
    padding: '30px'
  };

  const sectionStyle = {
    marginBottom: '25px',
    padding: '20px',
    backgroundColor: '#f8f9fa',
    borderRadius: '12px',
    border: '1px solid #e9ecef'
  };

  const labelStyle = {
    fontSize: '12px',
    fontWeight: '600',
    color: '#6c757d',
    textTransform: 'uppercase',
    letterSpacing: '0.5px',
    marginBottom: '5px',
    display: 'block'
  };

  const valueStyle = {
    fontSize: '16px',
    fontWeight: '600',
    color: '#2c3e50',
    marginBottom: '8px'
  };

  const actionButtonStyle = {
    width: '100%',
    padding: '15px',
    border: '2px solid #e9ecef',
    borderRadius: '10px',
    backgroundColor: 'white',
    cursor: 'pointer',
    marginBottom: '10px',
    textAlign: 'left',
    fontSize: '16px',
    fontWeight: '600',
    transition: 'all 0.3s ease'
  };

  const primaryButtonStyle = {
    background: loading ? '#95a5a6' : 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
    color: 'white',
    border: 'none',
    padding: '15px 30px',
    borderRadius: '10px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: loading ? 'not-allowed' : 'pointer',
    marginRight: '10px',
    boxShadow: '0 4px 15px rgba(40, 167, 69, 0.3)'
  };

  const secondaryButtonStyle = {
    background: 'transparent',
    color: '#6c757d',
    border: '2px solid #e9ecef',
    padding: '15px 30px',
    borderRadius: '10px',
    fontSize: '16px',
    fontWeight: '600',
    cursor: 'pointer'
  };

  return (
    <div style={overlayStyle} onClick={(e) => e.target === e.currentTarget && onClose()}>
      <div style={modalStyle}>
        {/* Header */}
        <div style={headerStyle}>
          <button
            onClick={onClose}
            style={closeButtonStyle}
          >
            ×
          </button>
          <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
            <div style={{ fontSize: '40px' }}>🅿️</div>
            <div>
              <h2 style={{ margin: '0 0 5px 0', fontSize: '24px', fontWeight: '700' }}>
                Manage Booking
              </h2>
              <p style={{ margin: 0, opacity: 0.9, fontSize: '16px' }}>
                Booking ID: {booking.bookingId}
              </p>
            </div>
          </div>
        </div>

        <div style={contentStyle}>
          {/* Booking Status */}
          <div style={{ ...sectionStyle, textAlign: 'center', marginBottom: '30px' }}>
            <div style={{
              display: 'inline-block',
              padding: '10px 20px',
              borderRadius: '25px',
              backgroundColor: getStatusColor(booking.status),
              color: 'white',
              fontSize: '16px',
              fontWeight: '700',
              textTransform: 'uppercase',
              letterSpacing: '1px'
            }}>
              {booking.status}
            </div>
          </div>

          {/* Customer Information */}
          <div style={sectionStyle}>
            <h3 style={{ margin: '0 0 15px 0', color: '#2c3e50', fontSize: '18px' }}>
              👤 Customer Information
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
              <div>
                <span style={labelStyle}>Name</span>
                <div style={valueStyle}>{booking.user?.name || 'N/A'}</div>
              </div>
              <div>
                <span style={labelStyle}>Phone</span>
                <div style={valueStyle}>{booking.user?.phone || 'N/A'}</div>
              </div>
              <div>
                <span style={labelStyle}>Email</span>
                <div style={valueStyle}>{booking.user?.email || 'N/A'}</div>
              </div>
            </div>
          </div>

          {/* Booking Details */}
          <div style={sectionStyle}>
            <h3 style={{ margin: '0 0 15px 0', color: '#2c3e50', fontSize: '18px' }}>
              📅 Booking Details
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
              <div>
                <span style={labelStyle}>Start Date & Time</span>
                <div style={valueStyle}>{formatDateTime(booking.startDate)}</div>
              </div>
              <div>
                <span style={labelStyle}>End Date & Time</span>
                <div style={valueStyle}>{formatDateTime(booking.endDate)}</div>
              </div>
              <div>
                <span style={labelStyle}>Duration</span>
                <div style={valueStyle}>
                  {booking.duration?.days > 0 && `${booking.duration.days} days `}
                  {booking.duration?.hours > 0 && `${booking.duration.hours} hours`}
                </div>
              </div>
              <div>
                <span style={labelStyle}>Total Amount</span>
                <div style={{ ...valueStyle, color: '#28a745', fontSize: '18px' }}>
                  {formatAmount(booking.pricing?.totalAmount || 0)}
                </div>
              </div>
            </div>
          </div>

          {/* Vehicle Information */}
          <div style={sectionStyle}>
            <h3 style={{ margin: '0 0 15px 0', color: '#2c3e50', fontSize: '18px' }}>
              🚗 Vehicle Information
            </h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '15px' }}>
              <div>
                <span style={labelStyle}>Vehicle Type</span>
                <div style={valueStyle}>{booking.vehicle?.type || 'N/A'}</div>
              </div>
              <div>
                <span style={labelStyle}>Vehicle Number</span>
                <div style={valueStyle}>{booking.vehicle?.number || 'N/A'}</div>
              </div>
              <div>
                <span style={labelStyle}>Make & Model</span>
                <div style={valueStyle}>
                  {booking.vehicle?.make || 'N/A'} {booking.vehicle?.model || ''}
                </div>
              </div>
              <div>
                <span style={labelStyle}>Color</span>
                <div style={valueStyle}>{booking.vehicle?.color || 'N/A'}</div>
              </div>
            </div>
          </div>

          {/* Available Actions */}
          {availableActions.length > 0 && (
            <div style={sectionStyle}>
              <h3 style={{ margin: '0 0 15px 0', color: '#2c3e50', fontSize: '18px' }}>
                ⚡ Available Actions
              </h3>
              <div style={{ marginBottom: '20px' }}>
                {availableActions.map(action => (
                  <button
                    key={action.value}
                    onClick={() => setSelectedAction(selectedAction === action.value ? '' : action.value)}
                    style={{
                      ...actionButtonStyle,
                      borderColor: selectedAction === action.value ? action.color : '#e9ecef',
                      backgroundColor: selectedAction === action.value ? `${action.color}15` : 'white',
                      color: selectedAction === action.value ? action.color : '#2c3e50'
                    }}
                  >
                    <span style={{ marginRight: '10px', fontSize: '18px' }}>{action.icon}</span>
                    {action.label}
                  </button>
                ))}
              </div>

              {/* Reason Input for Cancellation/No-show */}
              {selectedAction && ['cancelled', 'no-show'].includes(selectedAction) && (
                <div style={{ marginBottom: '20px' }}>
                  <span style={labelStyle}>Reason {selectedAction === 'cancelled' ? 'for Cancellation' : 'for No-show'}</span>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Provide a detailed reason..."
                    rows={3}
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '2px solid #e9ecef',
                      borderRadius: '8px',
                      fontSize: '14px',
                      resize: 'vertical',
                      outline: 'none'
                    }}
                  />
                </div>
              )}

              {/* Optional Reason for Other Actions */}
              {selectedAction && !['cancelled', 'no-show'].includes(selectedAction) && (
                <div style={{ marginBottom: '20px' }}>
                  <span style={labelStyle}>Additional Notes (Optional)</span>
                  <textarea
                    value={reason}
                    onChange={(e) => setReason(e.target.value)}
                    placeholder="Add any additional notes..."
                    rows={2}
                    style={{
                      width: '100%',
                      padding: '12px',
                      border: '2px solid #e9ecef',
                      borderRadius: '8px',
                      fontSize: '14px',
                      resize: 'vertical',
                      outline: 'none'
                    }}
                  />
                </div>
              )}
            </div>
          )}

          {/* Special Instructions */}
          {booking.specialInstructions && (
            <div style={sectionStyle}>
              <h3 style={{ margin: '0 0 15px 0', color: '#2c3e50', fontSize: '18px' }}>
                📝 Special Instructions
              </h3>
              <div style={{
                padding: '15px',
                backgroundColor: '#fff3cd',
                borderRadius: '8px',
                border: '1px solid #ffeaa7',
                fontSize: '14px',
                color: '#856404'
              }}>
                {booking.specialInstructions}
              </div>
            </div>
          )}

          {/* Action Buttons */}
          <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '15px', marginTop: '30px' }}>
            <button
              onClick={onClose}
              style={secondaryButtonStyle}
            >
              Close
            </button>
            {selectedAction && (
              <button
                onClick={handleStatusUpdate}
                disabled={loading}
                style={primaryButtonStyle}
              >
                {loading ? 'Processing...' : `Update to ${availableActions.find(a => a.value === selectedAction)?.label || 'Selected Status'}`}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default BookingManagementModal;