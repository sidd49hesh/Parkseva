// src/pages/MyBookingsPage.js
import React, { useState, useEffect } from 'react';
import { bookingAPI } from '../services/api';
import CancellationDialog from '../components/CancellationDialog';
import PhonePePayment from '../components/PhonePePayment';

function MyBookingsPage() {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [filters, setFilters] = useState({
    status: 'all',
    upcoming: false,
    sortBy: 'newest'
  });
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 10,
    total: 0,
    totalBookings: 0
  });

  const [cancellationDialog, setCancellationDialog] = useState({
    isOpen: false,
    booking: null
  });

  const [paymentDialog, setPaymentDialog] = useState({
    isOpen: false,
    booking: null
  });

  useEffect(() => {
    loadBookings();
  }, [filters.status, filters.upcoming, pagination.page]);

  useEffect(() => {
    applyFiltersAndSort();
  }, [bookings, filters.sortBy]);

  const loadBookings = async () => {
    setLoading(true);
    setError('');

    try {
      const params = {
        page: pagination.page,
        limit: pagination.limit
      };

      if (filters.status !== 'all') {
        params.status = filters.status;
      }

      if (filters.upcoming) {
        params.upcoming = 'true';
      }

      const response = await bookingAPI.getMyBookings(params);

      if (response.data.success) {
        setBookings(response.data.data.bookings);
        setPagination(prev => ({
          ...prev,
          total: response.data.data.pagination.total,
          totalBookings: response.data.data.pagination.totalBookings
        }));
      }
    } catch (error) {
      console.error('Load bookings error:', error);
      setError(error.response?.data?.message || 'Failed to load bookings');
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFiltersAndSort = () => {
    let sorted = [...bookings];

    switch (filters.sortBy) {
      case 'newest':
        sorted.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'oldest':
        sorted.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        break;
      case 'start-date':
        sorted.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
        break;
      case 'amount-high':
        sorted.sort((a, b) => b.pricing.totalAmount - a.pricing.totalAmount);
        break;
      case 'amount-low':
        sorted.sort((a, b) => a.pricing.totalAmount - b.pricing.totalAmount);
        break;
      default:
        break;
    }

    setFilteredBookings(sorted);
  };

  const handleFilterChange = (filterType, value) => {
    setFilters(prev => ({
      ...prev,
      [filterType]: value
    }));

    if (filterType !== 'sortBy') {
      setPagination(prev => ({ ...prev, page: 1 }));
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      pending: '#f39c12',
      confirmed: '#2ecc71',
      active: '#3498db',
      completed: '#27ae60',
      cancelled: '#e74c3c',
      'no-show': '#95a5a6'
    };
    return colors[status] || '#6c757d';
  };

  const getStatusText = (status) => {
    const texts = {
      pending: 'Pending',
      confirmed: 'Confirmed',
      active: 'Active',
      completed: 'Completed',
      cancelled: 'Cancelled',
      'no-show': 'No Show'
    };
    return texts[status] || status;
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleDateString('en-IN', {
      day: 'numeric',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  const isUpcomingBooking = (booking) => {
    const now = new Date();
    const startDate = new Date(booking.startDate);
    return startDate > now && ['pending', 'confirmed'].includes(booking.status);
  };

  const canCancelBooking = (booking) => {
    const now = new Date();
    const startDate = new Date(booking.startDate);
    const hoursDiff = (startDate - now) / (1000 * 60 * 60);
    return ['pending', 'confirmed'].includes(booking.status) && hoursDiff > 1;
  };

  const handleCancelBooking = (booking) => {
    setCancellationDialog({
      isOpen: true,
      booking: booking
    });
  };

  const handleConfirmCancellation = async (reason, category, customRefundPercentage) => {
    try {
      console.log('🧪 Making cancellation API call:', {
        bookingId: cancellationDialog.booking._id,
        reason,
        category,
        customRefundPercentage
      });

      const response = await bookingAPI.cancelBooking(
        cancellationDialog.booking._id,
        reason,
        category,
        customRefundPercentage
      );

      console.log('✅ Cancellation API response:', response.data);

      // Show success message with refund info
      if (response.data.success && response.data.data.refund) {
        const { refund } = response.data.data;
        let message = `Booking cancelled successfully!\n\n`;

        if (refund.amount > 0) {
          message += `Refund Details:\n`;
          message += `• Amount: ₹${refund.amount}\n`;
          message += `• Policy: ${refund.policy}\n`;
          message += `• Processing: ${refund.status}\n`;
          if (refund.processingFee > 0) {
            message += `• Processing Fee: ₹${refund.processingFee}\n`;
          }
          message += `\nRefund will be processed within 3-7 business days.`;
        } else {
          message += `No refund applicable for this cancellation.`;
        }

        alert(message);
      } else {
        alert('Booking cancelled successfully!');
      }

      // Close dialog and reload bookings
      setCancellationDialog({ isOpen: false, booking: null });
      loadBookings();
    } catch (error) {
      console.error('❌ Cancel booking error:', error);
      console.error('Error response:', error.response);
      console.error('Error data:', error.response?.data);

      const errorMessage = error.response?.data?.message || error.message || 'Failed to cancel booking';
      alert(`Cancellation failed: ${errorMessage}`);
    }
  };

  const handleCloseCancellation = () => {
    setCancellationDialog({ isOpen: false, booking: null });
  };

  const handlePayNow = async (booking) => {
    console.log('🔘 Pay Now button clicked for booking:', booking.bookingId);
    console.log('🔘 Button is working! About to open payment dialog...');

    try {
      console.log('📡 Fetching latest booking data...');
      // Fetch the latest booking data with full population to ensure we have payment details
      const response = await bookingAPI.getBookingById(booking._id);
      const fullBookingData = response.data.booking;

      console.log('✅ Got booking data:', fullBookingData.bookingId);
      console.log('🏢 Parking spot:', fullBookingData.parkingSpot?.title);
      console.log('💳 Payment details exist:', !!fullBookingData.parkingSpot?.paymentDetails);

      if (fullBookingData.parkingSpot?.paymentDetails) {
        console.log('📋 Payment Details:', fullBookingData.parkingSpot.paymentDetails);
      }

      setPaymentDialog({
        isOpen: true,
        booking: fullBookingData
      });

      console.log('✅ Payment dialog opened with API data');
    } catch (error) {
      console.error('❌ Error fetching booking details:', error);
      console.log('🔄 Falling back to original booking data');

      // Fallback to original booking data
      setPaymentDialog({
        isOpen: true,
        booking: booking
      });
    }
  };

  const handlePaymentSuccess = (data) => {
    console.log('✅ Payment successful:', data);

    // Close payment dialog
    setPaymentDialog({ isOpen: false, booking: null });

    // Show success message
    alert(`Payment successful! Booking ${data.booking?.bookingId || ''} is now confirmed.`);

    // Reload bookings to get updated status
    loadBookings();
  };

  const handlePaymentCancel = () => {
    console.log('ℹ️ Payment cancelled by user');
    setPaymentDialog({ isOpen: false, booking: null });
  };

  const handlePaymentFailure = (error) => {
    console.error('❌ Payment failed:', error);

    // Close payment dialog
    setPaymentDialog({ isOpen: false, booking: null });

    // Show error message
    alert(`Payment failed: ${error.error || 'Unknown error'}. Please try again.`);
  };

  const needsPayment = (booking) => {
    return booking.status === 'pending' &&
           booking.payment?.status !== 'paid';
  };

  const containerStyle = {
    minHeight: '100vh',
    background: '#f8f9fa',
    padding: '20px 0'
  };

  const headerStyle = {
    background: 'white',
    borderRadius: '15px',
    padding: '30px',
    marginBottom: '30px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
  };

  const filtersStyle = {
    background: 'white',
    borderRadius: '15px',
    padding: '25px',
    marginBottom: '30px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
  };

  const bookingCardStyle = {
    background: 'white',
    borderRadius: '15px',
    padding: '25px',
    marginBottom: '20px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
    transition: 'all 0.3s ease'
  };

  const inputStyle = {
    padding: '10px 15px',
    border: '2px solid #e9ecef',
    borderRadius: '8px',
    fontSize: '14px',
    outline: 'none',
    transition: 'border-color 0.2s'
  };

  return (
    <div style={containerStyle}>
      <div style={{ maxWidth: '1200px', margin: '0 auto', padding: '0 20px' }}>

        {/* Header */}
        <div style={headerStyle}>
          <h1 style={{
            color: '#2c3e50',
            marginBottom: '10px',
            fontSize: '32px',
            fontWeight: '700'
          }}>
            My Bookings
          </h1>
          <p style={{
            color: '#7f8c8d',
            margin: 0,
            fontSize: '16px'
          }}>
            Manage and track all your parking bookings
          </p>
        </div>

        {/* Filters */}
        <div style={filtersStyle}>
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '20px',
            alignItems: 'end'
          }}>
            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#495057' }}>
                Status Filter
              </label>
              <select
                value={filters.status}
                onChange={(e) => handleFilterChange('status', e.target.value)}
                style={{ ...inputStyle, width: '100%' }}
              >
                <option value="all">All Bookings</option>
                <option value="pending">Pending</option>
                <option value="confirmed">Confirmed</option>
                <option value="active">Active</option>
                <option value="completed">Completed</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#495057' }}>
                Sort By
              </label>
              <select
                value={filters.sortBy}
                onChange={(e) => handleFilterChange('sortBy', e.target.value)}
                style={{ ...inputStyle, width: '100%' }}
              >
                <option value="newest">Newest First</option>
                <option value="oldest">Oldest First</option>
                <option value="start-date">By Start Date</option>
                <option value="amount-high">Highest Amount</option>
                <option value="amount-low">Lowest Amount</option>
              </select>
            </div>

            <div>
              <label style={{ display: 'flex', alignItems: 'center', gap: '8px', fontWeight: '600', color: '#495057' }}>
                <input
                  type="checkbox"
                  checked={filters.upcoming}
                  onChange={(e) => handleFilterChange('upcoming', e.target.checked)}
                />
                Upcoming Only
              </label>
            </div>

            <div style={{ display: 'flex', gap: '10px' }}>
              <button
                onClick={loadBookings}
                style={{
                  background: '#007bff',
                  color: 'white',
                  border: 'none',
                  padding: '10px 20px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600'
                }}
              >
                Refresh
              </button>
            </div>
          </div>
        </div>

        {/* Loading State */}
        {loading && (
          <div style={{ textAlign: 'center', padding: '50px' }}>
            <div style={{ fontSize: '18px', color: '#6c757d' }}>Loading your bookings...</div>
          </div>
        )}

        {/* Error State */}
        {error && (
          <div style={{
            background: '#f8d7da',
            color: '#721c24',
            padding: '20px',
            borderRadius: '10px',
            marginBottom: '20px',
            border: '1px solid #f5c6cb'
          }}>
            {error}
          </div>
        )}

        {/* Bookings List */}
        {!loading && !error && (
          <>
            {/* Summary */}
            <div style={{
              background: 'white',
              borderRadius: '10px',
              padding: '20px',
              marginBottom: '20px',
              boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
            }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <div>
                  <strong style={{ color: '#2c3e50' }}>
                    Showing {filteredBookings.length} of {pagination.totalBookings} bookings
                  </strong>
                </div>
                <div style={{ color: '#6c757d' }}>
                  Page {pagination.page} of {pagination.total}
                </div>
              </div>
            </div>

            {/* Bookings Cards */}
            {filteredBookings.length > 0 ? (
              filteredBookings.map((booking) => (
                <div
                  key={booking._id}
                  style={bookingCardStyle}
                  onMouseOver={(e) => {
                    e.currentTarget.style.transform = 'translateY(-2px)';
                    e.currentTarget.style.boxShadow = '0 8px 30px rgba(0,0,0,0.15)';
                  }}
                  onMouseOut={(e) => {
                    e.currentTarget.style.transform = 'translateY(0)';
                    e.currentTarget.style.boxShadow = '0 4px 20px rgba(0,0,0,0.1)';
                  }}
                >
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '20px' }}>
                    <div>
                      <h3 style={{ margin: '0 0 8px 0', color: '#2c3e50', fontSize: '20px' }}>
                        {booking.parkingSpot?.title || 'Parking Spot'}
                      </h3>
                      <div style={{ color: '#6c757d', fontSize: '14px' }}>
                        Booking ID: <strong>{booking.bookingId}</strong>
                      </div>
                    </div>

                    <div style={{ textAlign: 'right' }}>
                      <div style={{
                        display: 'inline-block',
                        background: getStatusColor(booking.status),
                        color: 'white',
                        padding: '6px 12px',
                        borderRadius: '20px',
                        fontSize: '12px',
                        fontWeight: '600',
                        textTransform: 'uppercase',
                        marginBottom: '8px'
                      }}>
                        {getStatusText(booking.status)}
                      </div>
                      {isUpcomingBooking(booking) && (
                        <div style={{
                          display: 'block',
                          background: '#e8f5e8',
                          color: '#155724',
                          padding: '4px 8px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: '600'
                        }}>
                          UPCOMING
                        </div>
                      )}
                      {needsPayment(booking) && (
                        <div style={{
                          display: 'block',
                          background: '#fff3cd',
                          color: '#856404',
                          padding: '4px 8px',
                          borderRadius: '12px',
                          fontSize: '11px',
                          fontWeight: '600',
                          marginTop: '4px'
                        }}>
                          💳 PAYMENT PENDING
                        </div>
                      )}
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px', marginBottom: '20px' }}>

                    {/* Date & Time */}
                    <div>
                      <h4 style={{ margin: '0 0 8px 0', color: '#495057', fontSize: '14px', fontWeight: '600' }}>
                        📅 Date & Time
                      </h4>
                      <div style={{ fontSize: '14px', color: '#6c757d', lineHeight: '1.6' }}>
                        <div><strong>Start:</strong> {formatDate(booking.startDate)}</div>
                        <div><strong>End:</strong> {formatDate(booking.endDate)}</div>
                        <div><strong>Duration:</strong> {booking.duration.hours} hours</div>
                      </div>
                    </div>

                    {/* Location */}
                    <div>
                      <h4 style={{ margin: '0 0 8px 0', color: '#495057', fontSize: '14px', fontWeight: '600' }}>
                        📍 Location
                      </h4>
                      <div style={{ fontSize: '14px', color: '#6c757d', lineHeight: '1.6' }}>
                        {booking.parkingSpot?.location ? (
                          <>
                            <div>{booking.parkingSpot.location.city}, {booking.parkingSpot.location.state}</div>
                            {booking.parkingSpot.contact?.phone && (
                              <div><strong>Contact:</strong> {booking.parkingSpot.contact.phone}</div>
                            )}
                          </>
                        ) : (
                          <div>Location details not available</div>
                        )}
                      </div>
                    </div>

                    {/* Vehicle */}
                    <div>
                      <h4 style={{ margin: '0 0 8px 0', color: '#495057', fontSize: '14px', fontWeight: '600' }}>
                        🚗 Vehicle
                      </h4>
                      <div style={{ fontSize: '14px', color: '#6c757d', lineHeight: '1.6' }}>
                        <div><strong>Type:</strong> {booking.vehicle.type.charAt(0).toUpperCase() + booking.vehicle.type.slice(1)}</div>
                        <div><strong>Number:</strong> {booking.vehicle.number}</div>
                        {booking.vehicle.make && (
                          <div><strong>Make:</strong> {booking.vehicle.make} {booking.vehicle.model}</div>
                        )}
                      </div>
                    </div>

                    {/* Pricing */}
                    <div>
                      <h4 style={{ margin: '0 0 8px 0', color: '#495057', fontSize: '14px', fontWeight: '600' }}>
                        💰 Pricing
                      </h4>
                      <div style={{ fontSize: '14px', color: '#6c757d', lineHeight: '1.6' }}>
                        <div><strong>Base:</strong> ₹{booking.pricing.baseAmount}</div>
                        <div><strong>Taxes:</strong> ₹{booking.pricing.taxes}</div>
                        <div style={{ fontSize: '16px', fontWeight: '700', color: '#2c3e50' }}>
                          <strong>Total: ₹{booking.pricing.totalAmount}</strong>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Actions */}
                  <div style={{ display: 'flex', gap: '10px', justifyContent: 'flex-end', marginTop: '20px', paddingTop: '20px', borderTop: '1px solid #e9ecef' }}>
                    <button
                      style={{
                        background: 'transparent',
                        color: '#007bff',
                        border: '2px solid #007bff',
                        padding: '8px 16px',
                        borderRadius: '6px',
                        cursor: 'pointer',
                        fontWeight: '600',
                        fontSize: '14px'
                      }}
                    >
                      View Details
                    </button>

                    {needsPayment(booking) && (
                      <button
                        onClick={() => {
                          console.log('🔘 Button clicked - starting handlePayNow');
                          handlePayNow(booking);
                        }}
                        style={{
                          background: 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
                          color: 'white',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontWeight: '600',
                          fontSize: '14px',
                          boxShadow: '0 2px 8px rgba(40, 167, 69, 0.3)',
                          position: 'relative',
                          zIndex: 10,
                          pointerEvents: 'auto'
                        }}
                      >
                        💳 Pay Now ₹{booking.pricing.totalAmount}
                      </button>
                    )}

                    {canCancelBooking(booking) && (
                      <button
                        onClick={() => handleCancelBooking(booking)}
                        style={{
                          background: '#dc3545',
                          color: 'white',
                          border: 'none',
                          padding: '8px 16px',
                          borderRadius: '6px',
                          cursor: 'pointer',
                          fontWeight: '600',
                          fontSize: '14px'
                        }}
                      >
                        Cancel Booking
                      </button>
                    )}
                  </div>

                  {/* Cancellation Details */}
                  {booking.status === 'cancelled' && booking.cancellation && (
                    <div style={{
                      marginTop: '15px',
                      padding: '15px',
                      background: '#fff5f5',
                      borderRadius: '8px',
                      border: '1px solid #fed7d7'
                    }}>
                      <div style={{ display: 'flex', alignItems: 'center', marginBottom: '10px' }}>
                        <span style={{ fontSize: '18px', marginRight: '8px' }}>🚫</span>
                        <strong style={{ color: '#e53e3e', fontSize: '14px' }}>Cancellation Details</strong>
                      </div>
                      <div style={{ fontSize: '14px', color: '#744d4d', lineHeight: '1.5' }}>
                        <div><strong>Reason:</strong> {booking.cancellation.reason}</div>
                        <div><strong>Category:</strong> {booking.cancellation.category?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase()) || 'N/A'}</div>
                        <div><strong>Cancelled By:</strong> {booking.cancellation.cancelledBy?.charAt(0).toUpperCase() + booking.cancellation.cancelledBy?.slice(1) || 'N/A'}</div>
                        <div><strong>Date:</strong> {new Date(booking.cancellation.cancelledAt).toLocaleDateString('en-IN', {
                          day: 'numeric',
                          month: 'short',
                          year: 'numeric',
                          hour: '2-digit',
                          minute: '2-digit'
                        })}</div>

                        {booking.cancellation.refundAmount > 0 && (
                          <div style={{ marginTop: '10px', padding: '8px', background: '#f0fff4', borderRadius: '4px', border: '1px solid #9ae6b4' }}>
                            <div style={{ color: '#276749', fontWeight: '600' }}>
                              💰 Refund: ₹{booking.cancellation.refundAmount}
                              {booking.cancellation.refundPercentage && ` (${booking.cancellation.refundPercentage}%)`}
                            </div>
                            <div style={{ fontSize: '12px', color: '#2f855a' }}>
                              Status: {booking.cancellation.refundStatus?.replace('_', ' ').toUpperCase() || 'PENDING'}
                            </div>
                          </div>
                        )}

                        {booking.cancellation.refundAmount === 0 && (
                          <div style={{ marginTop: '8px', color: '#e53e3e', fontSize: '12px', fontWeight: '600' }}>
                            No refund applicable
                          </div>
                        )}
                      </div>
                    </div>
                  )}

                  {/* Special Instructions */}
                  {booking.specialInstructions && (
                    <div style={{
                      marginTop: '15px',
                      padding: '12px',
                      background: '#f8f9fa',
                      borderRadius: '8px',
                      borderLeft: '4px solid #007bff'
                    }}>
                      <strong style={{ color: '#495057', fontSize: '14px' }}>Special Instructions:</strong>
                      <div style={{ color: '#6c757d', fontSize: '14px', marginTop: '4px' }}>
                        {booking.specialInstructions}
                      </div>
                    </div>
                  )}
                </div>
              ))
            ) : (
              <div style={{
                background: 'white',
                borderRadius: '15px',
                padding: '60px',
                textAlign: 'center',
                boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
              }}>
                <div style={{ fontSize: '4rem', marginBottom: '20px' }}>📋</div>
                <h3 style={{ color: '#2c3e50', marginBottom: '15px' }}>No bookings found</h3>
                <p style={{ color: '#7f8c8d', marginBottom: '25px' }}>
                  {filters.status !== 'all' || filters.upcoming
                    ? 'No bookings match your current filters. Try adjusting the filters above.'
                    : 'You haven\'t made any parking bookings yet. Start by searching for parking spots!'
                  }
                </p>
                <button
                  onClick={() => window.location.href = '/search'}
                  style={{
                    background: '#007bff',
                    color: 'white',
                    border: 'none',
                    padding: '12px 25px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '16px'
                  }}
                >
                  Find Parking Spots
                </button>
              </div>
            )}

            {/* Pagination */}
            {pagination.total > 1 && (
              <div style={{
                display: 'flex',
                justifyContent: 'center',
                gap: '10px',
                marginTop: '30px'
              }}>
                <button
                  onClick={() => setPagination(prev => ({ ...prev, page: Math.max(1, prev.page - 1) }))}
                  disabled={pagination.page === 1}
                  style={{
                    background: pagination.page === 1 ? '#6c757d' : '#007bff',
                    color: 'white',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: '8px',
                    cursor: pagination.page === 1 ? 'not-allowed' : 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Previous
                </button>

                <span style={{
                  display: 'flex',
                  alignItems: 'center',
                  padding: '0 20px',
                  color: '#6c757d',
                  fontWeight: '600'
                }}>
                  Page {pagination.page} of {pagination.total}
                </span>

                <button
                  onClick={() => setPagination(prev => ({ ...prev, page: Math.min(pagination.total, prev.page + 1) }))}
                  disabled={pagination.page === pagination.total}
                  style={{
                    background: pagination.page === pagination.total ? '#6c757d' : '#007bff',
                    color: 'white',
                    border: 'none',
                    padding: '10px 20px',
                    borderRadius: '8px',
                    cursor: pagination.page === pagination.total ? 'not-allowed' : 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Next
                </button>
              </div>
            )}
          </>
        )}

        {/* Cancellation Dialog */}
        <CancellationDialog
          booking={cancellationDialog.booking}
          isOpen={cancellationDialog.isOpen}
          onClose={handleCloseCancellation}
          onConfirm={handleConfirmCancellation}
          userRole="user"
        />

        {/* Payment Dialog */}
        {paymentDialog.isOpen && paymentDialog.booking && (
          <div style={{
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
          }}>
            <PhonePePayment
              booking={{
                id: paymentDialog.booking._id,
                bookingId: paymentDialog.booking.bookingId,
                startDate: paymentDialog.booking.startDate,
                endDate: paymentDialog.booking.endDate,
                pricing: paymentDialog.booking.pricing
              }}
              parkingSpot={paymentDialog.booking.parkingSpot}
              onSuccess={handlePaymentSuccess}
              onCancel={handlePaymentCancel}
              onFailure={handlePaymentFailure}
            />
          </div>
        )}
      </div>
    </div>
  );
}

export default MyBookingsPage;