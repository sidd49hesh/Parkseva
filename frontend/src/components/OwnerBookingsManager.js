// src/components/OwnerBookingsManager.js
import React, { useState, useEffect } from 'react';
import { bookingAPI } from '../services/api';

function OwnerBookingsManager() {
  const [bookings, setBookings] = useState([]);
  const [filteredBookings, setFilteredBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [processingBooking, setProcessingBooking] = useState(null);

  const [filters, setFilters] = useState({
    status: 'all',
    timeRange: 'all',
    sortBy: 'newest',
    searchTerm: ''
  });

  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    confirmed: 0,
    active: 0,
    completed: 0,
    cancelled: 0,
    totalRevenue: 0,
    todaysBookings: 0
  });

  useEffect(() => {
    loadOwnerBookings();
  }, []);

  useEffect(() => {
    applyFiltersAndSort();
    calculateStats();
  }, [bookings, filters]);

  const loadOwnerBookings = async () => {
    setLoading(true);
    setError('');

    try {
      const response = await bookingAPI.getOwnerBookings();

      if (response.data.success) {
        setBookings(response.data.data.bookings);
      }
    } catch (error) {
      console.error('Load owner bookings error:', error);
      setError(error.response?.data?.message || 'Failed to load bookings');
      setBookings([]);
    } finally {
      setLoading(false);
    }
  };

  const applyFiltersAndSort = () => {
    let filtered = [...bookings];

    // Status filter
    if (filters.status !== 'all') {
      filtered = filtered.filter(booking => booking.status === filters.status);
    }

    // Time range filter
    const now = new Date();
    if (filters.timeRange === 'today') {
      filtered = filtered.filter(booking => {
        const bookingDate = new Date(booking.startDate);
        return bookingDate.toDateString() === now.toDateString();
      });
    } else if (filters.timeRange === 'upcoming') {
      filtered = filtered.filter(booking => {
        const bookingDate = new Date(booking.startDate);
        return bookingDate > now && ['pending', 'confirmed'].includes(booking.status);
      });
    } else if (filters.timeRange === 'this-week') {
      const weekAgo = new Date(now.getTime() - 7 * 24 * 60 * 60 * 1000);
      filtered = filtered.filter(booking => {
        const bookingDate = new Date(booking.startDate);
        return bookingDate >= weekAgo;
      });
    }

    // Search filter
    if (filters.searchTerm) {
      const searchLower = filters.searchTerm.toLowerCase();
      filtered = filtered.filter(booking =>
        booking.bookingId.toLowerCase().includes(searchLower) ||
        booking.user?.name?.toLowerCase().includes(searchLower) ||
        booking.vehicle?.number?.toLowerCase().includes(searchLower) ||
        booking.parkingSpot?.title?.toLowerCase().includes(searchLower)
      );
    }

    // Sort
    switch (filters.sortBy) {
      case 'newest':
        filtered.sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));
        break;
      case 'oldest':
        filtered.sort((a, b) => new Date(a.createdAt) - new Date(b.createdAt));
        break;
      case 'start-date':
        filtered.sort((a, b) => new Date(a.startDate) - new Date(b.startDate));
        break;
      case 'amount-high':
        filtered.sort((a, b) => b.pricing.totalAmount - a.pricing.totalAmount);
        break;
      case 'status':
        filtered.sort((a, b) => a.status.localeCompare(b.status));
        break;
      default:
        break;
    }

    setFilteredBookings(filtered);
  };

  const calculateStats = () => {
    const stats = {
      total: bookings.length,
      pending: bookings.filter(b => b.status === 'pending').length,
      confirmed: bookings.filter(b => b.status === 'confirmed').length,
      active: bookings.filter(b => b.status === 'active').length,
      completed: bookings.filter(b => b.status === 'completed').length,
      cancelled: bookings.filter(b => b.status === 'cancelled').length,
      totalRevenue: bookings
        .filter(b => ['completed', 'active'].includes(b.status))
        .reduce((sum, b) => sum + b.pricing.totalAmount, 0),
      todaysBookings: bookings.filter(b => {
        const today = new Date().toDateString();
        return new Date(b.startDate).toDateString() === today;
      }).length
    };

    setStats(stats);
  };

  const handleBookingAction = async (bookingId, action, reason = '') => {
    if (!window.confirm(`Are you sure you want to ${action} this booking?`)) {
      return;
    }

    setProcessingBooking(bookingId);

    try {
      let response;

      switch (action) {
        case 'approve':
          response = await bookingAPI.updateBookingStatus(bookingId, 'confirmed');
          break;
        case 'reject':
          const rejectionReason = reason || prompt('Please provide a reason for rejection:') || 'Rejected by owner';
          response = await bookingAPI.updateBookingStatus(bookingId, 'cancelled', rejectionReason);
          break;
        case 'start':
          response = await bookingAPI.updateBookingStatus(bookingId, 'active');
          break;
        case 'complete':
          response = await bookingAPI.updateBookingStatus(bookingId, 'completed');
          break;
        case 'cancel':
          const cancelReason = reason || prompt('Please provide a reason for cancellation:') || 'Cancelled by owner';
          response = await bookingAPI.updateBookingStatus(bookingId, 'cancelled', cancelReason);
          break;
        default:
          throw new Error('Invalid action');
      }

      if (response.data.success) {
        // Reload bookings to get updated data
        loadOwnerBookings();
        setError('');

        // Show success message
        alert(`Booking ${action}ed successfully!`);
      }
    } catch (error) {
      console.error(`${action} booking error:`, error);
      setError(error.response?.data?.message || `Failed to ${action} booking`);
    } finally {
      setProcessingBooking(null);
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

  const getActionButtons = (booking) => {
    const buttons = [];
    const now = new Date();
    const startDate = new Date(booking.startDate);
    const endDate = new Date(booking.endDate);

    switch (booking.status) {
      case 'pending':
        buttons.push(
          <button
            key="approve"
            onClick={() => handleBookingAction(booking._id, 'approve')}
            disabled={processingBooking === booking._id}
            style={{
              background: '#28a745',
              color: 'white',
              border: 'none',
              padding: '6px 12px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: '600',
              marginRight: '5px'
            }}
          >
            ✓ Approve
          </button>
        );
        buttons.push(
          <button
            key="reject"
            onClick={() => handleBookingAction(booking._id, 'reject')}
            disabled={processingBooking === booking._id}
            style={{
              background: '#dc3545',
              color: 'white',
              border: 'none',
              padding: '6px 12px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: '600'
            }}
          >
            ✗ Reject
          </button>
        );
        break;

      case 'confirmed':
        if (now >= startDate && now <= endDate) {
          buttons.push(
            <button
              key="start"
              onClick={() => handleBookingAction(booking._id, 'start')}
              disabled={processingBooking === booking._id}
              style={{
                background: '#007bff',
                color: 'white',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '600',
                marginRight: '5px'
              }}
            >
              ▶ Start
            </button>
          );
        }
        if (now < startDate) {
          buttons.push(
            <button
              key="cancel"
              onClick={() => handleBookingAction(booking._id, 'cancel')}
              disabled={processingBooking === booking._id}
              style={{
                background: '#6c757d',
                color: 'white',
                border: 'none',
                padding: '6px 12px',
                borderRadius: '4px',
                cursor: 'pointer',
                fontSize: '12px',
                fontWeight: '600'
              }}
            >
              Cancel
            </button>
          );
        }
        break;

      case 'active':
        buttons.push(
          <button
            key="complete"
            onClick={() => handleBookingAction(booking._id, 'complete')}
            disabled={processingBooking === booking._id}
            style={{
              background: '#28a745',
              color: 'white',
              border: 'none',
              padding: '6px 12px',
              borderRadius: '4px',
              cursor: 'pointer',
              fontSize: '12px',
              fontWeight: '600'
            }}
          >
            ✓ Complete
          </button>
        );
        break;

      default:
        // No actions for completed, cancelled, or no-show bookings
        break;
    }

    return buttons;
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

  const inputStyle = {
    padding: '8px 12px',
    border: '2px solid #e9ecef',
    borderRadius: '6px',
    fontSize: '14px',
    outline: 'none'
  };

  const cardStyle = {
    background: 'white',
    borderRadius: '12px',
    padding: '20px',
    marginBottom: '16px',
    boxShadow: '0 2px 15px rgba(0,0,0,0.1)',
    transition: 'all 0.3s ease'
  };

  if (loading) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <div style={{ fontSize: '18px', color: '#6c757d' }}>Loading your booking requests...</div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px 0' }}>
      {/* Header */}
      <div style={{ marginBottom: '30px' }}>
        <h2 style={{ color: '#2c3e50', marginBottom: '10px', fontSize: '28px', fontWeight: '700' }}>
          Booking Management
        </h2>
        <p style={{ color: '#7f8c8d', margin: 0 }}>
          Manage incoming booking requests and track your bookings
        </p>
      </div>

      {/* Stats Cards */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
        gap: '20px',
        marginBottom: '30px'
      }}>
        {[
          { label: 'Total Bookings', value: stats.total, color: '#3498db' },
          { label: 'Pending Approval', value: stats.pending, color: '#f39c12' },
          { label: 'Active Today', value: stats.todaysBookings, color: '#2ecc71' },
          { label: 'Total Revenue', value: `₹${stats.totalRevenue}`, color: '#27ae60' }
        ].map((stat, index) => (
          <div key={index} style={{
            background: 'white',
            padding: '20px',
            borderRadius: '12px',
            boxShadow: '0 2px 15px rgba(0,0,0,0.1)',
            borderLeft: `4px solid ${stat.color}`
          }}>
            <div style={{ fontSize: '24px', fontWeight: '700', color: stat.color, marginBottom: '5px' }}>
              {stat.value}
            </div>
            <div style={{ fontSize: '14px', color: '#6c757d', fontWeight: '600' }}>
              {stat.label}
            </div>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div style={{
        background: 'white',
        borderRadius: '12px',
        padding: '20px',
        marginBottom: '20px',
        boxShadow: '0 2px 15px rgba(0,0,0,0.1)'
      }}>
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
          gap: '15px',
          alignItems: 'end'
        }}>
          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', color: '#495057' }}>
              Status Filter
            </label>
            <select
              value={filters.status}
              onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
              style={{ ...inputStyle, width: '100%' }}
            >
              <option value="all">All Statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="active">Active</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', color: '#495057' }}>
              Time Range
            </label>
            <select
              value={filters.timeRange}
              onChange={(e) => setFilters(prev => ({ ...prev, timeRange: e.target.value }))}
              style={{ ...inputStyle, width: '100%' }}
            >
              <option value="all">All Time</option>
              <option value="today">Today</option>
              <option value="upcoming">Upcoming</option>
              <option value="this-week">This Week</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', color: '#495057' }}>
              Sort By
            </label>
            <select
              value={filters.sortBy}
              onChange={(e) => setFilters(prev => ({ ...prev, sortBy: e.target.value }))}
              style={{ ...inputStyle, width: '100%' }}
            >
              <option value="newest">Newest First</option>
              <option value="oldest">Oldest First</option>
              <option value="start-date">By Start Date</option>
              <option value="amount-high">Highest Amount</option>
              <option value="status">By Status</option>
            </select>
          </div>

          <div>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600', color: '#495057' }}>
              Search
            </label>
            <input
              type="text"
              placeholder="Booking ID, customer, vehicle..."
              value={filters.searchTerm}
              onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
              style={{ ...inputStyle, width: '100%' }}
            />
          </div>

          <button
            onClick={loadOwnerBookings}
            style={{
              background: '#007bff',
              color: 'white',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '6px',
              cursor: 'pointer',
              fontWeight: '600',
              fontSize: '14px'
            }}
          >
            Refresh
          </button>
        </div>
      </div>

      {/* Error Display */}
      {error && (
        <div style={{
          background: '#f8d7da',
          color: '#721c24',
          padding: '15px',
          borderRadius: '8px',
          marginBottom: '20px',
          border: '1px solid #f5c6cb'
        }}>
          {error}
        </div>
      )}

      {/* Bookings List */}
      {filteredBookings.length > 0 ? (
        <div>
          <div style={{ marginBottom: '15px', color: '#6c757d', fontWeight: '600' }}>
            Showing {filteredBookings.length} of {bookings.length} bookings
          </div>

          {filteredBookings.map((booking) => (
            <div
              key={booking._id}
              style={cardStyle}
              onMouseOver={(e) => {
                e.currentTarget.style.transform = 'translateY(-2px)';
                e.currentTarget.style.boxShadow = '0 4px 25px rgba(0,0,0,0.15)';
              }}
              onMouseOut={(e) => {
                e.currentTarget.style.transform = 'translateY(0)';
                e.currentTarget.style.boxShadow = '0 2px 15px rgba(0,0,0,0.1)';
              }}
            >
              {/* Header */}
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start', marginBottom: '15px' }}>
                <div>
                  <h3 style={{ margin: '0 0 5px 0', color: '#2c3e50', fontSize: '18px' }}>
                    {booking.parkingSpot?.title || 'Parking Spot'}
                  </h3>
                  <div style={{ color: '#6c757d', fontSize: '14px' }}>
                    <strong>Booking ID:</strong> {booking.bookingId}
                  </div>
                </div>

                <div style={{ textAlign: 'right' }}>
                  <div style={{
                    display: 'inline-block',
                    background: getStatusColor(booking.status),
                    color: 'white',
                    padding: '6px 12px',
                    borderRadius: '15px',
                    fontSize: '12px',
                    fontWeight: '600',
                    textTransform: 'uppercase',
                    marginBottom: '8px'
                  }}>
                    {booking.status}
                  </div>
                  <div style={{ fontSize: '16px', fontWeight: '700', color: '#2c3e50' }}>
                    ₹{booking.pricing.totalAmount}
                  </div>
                </div>
              </div>

              {/* Details Grid */}
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
                gap: '20px',
                marginBottom: '15px'
              }}>
                {/* Customer Info */}
                <div>
                  <h4 style={{ margin: '0 0 8px 0', color: '#495057', fontSize: '14px', fontWeight: '600' }}>
                    👤 Customer Details
                  </h4>
                  <div style={{ fontSize: '14px', color: '#6c757d', lineHeight: '1.5' }}>
                    <div><strong>Name:</strong> {booking.user?.name || 'N/A'}</div>
                    <div><strong>Phone:</strong> {booking.user?.phone || 'N/A'}</div>
                    <div><strong>Email:</strong> {booking.user?.email || 'N/A'}</div>
                  </div>
                </div>

                {/* Booking Time */}
                <div>
                  <h4 style={{ margin: '0 0 8px 0', color: '#495057', fontSize: '14px', fontWeight: '600' }}>
                    🕒 Booking Time
                  </h4>
                  <div style={{ fontSize: '14px', color: '#6c757d', lineHeight: '1.5' }}>
                    <div><strong>Start:</strong> {formatDate(booking.startDate)}</div>
                    <div><strong>End:</strong> {formatDate(booking.endDate)}</div>
                    <div><strong>Duration:</strong> {booking.duration.hours} hours</div>
                  </div>
                </div>

                {/* Vehicle Info */}
                <div>
                  <h4 style={{ margin: '0 0 8px 0', color: '#495057', fontSize: '14px', fontWeight: '600' }}>
                    🚗 Vehicle Details
                  </h4>
                  <div style={{ fontSize: '14px', color: '#6c757d', lineHeight: '1.5' }}>
                    <div><strong>Number:</strong> {booking.vehicle.number}</div>
                    <div><strong>Type:</strong> {booking.vehicle.type}</div>
                    {booking.vehicle.make && (
                      <div><strong>Make:</strong> {booking.vehicle.make} {booking.vehicle.model}</div>
                    )}
                  </div>
                </div>

                {/* Payment Info */}
                <div>
                  <h4 style={{ margin: '0 0 8px 0', color: '#495057', fontSize: '14px', fontWeight: '600' }}>
                    💰 Payment Details
                  </h4>
                  <div style={{ fontSize: '14px', color: '#6c757d', lineHeight: '1.5' }}>
                    <div><strong>Base:</strong> ₹{booking.pricing.baseAmount}</div>
                    <div><strong>Taxes:</strong> ₹{booking.pricing.taxes}</div>
                    <div><strong>Method:</strong> {booking.payment.method}</div>
                  </div>
                </div>
              </div>

              {/* Special Instructions */}
              {booking.specialInstructions && (
                <div style={{
                  marginBottom: '15px',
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

              {/* Actions */}
              <div style={{
                display: 'flex',
                gap: '8px',
                justifyContent: 'flex-end',
                paddingTop: '15px',
                borderTop: '1px solid #e9ecef'
              }}>
                {getActionButtons(booking)}

                <button
                  style={{
                    background: 'transparent',
                    color: '#007bff',
                    border: '2px solid #007bff',
                    padding: '6px 12px',
                    borderRadius: '4px',
                    cursor: 'pointer',
                    fontSize: '12px',
                    fontWeight: '600'
                  }}
                >
                  View Details
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '60px',
          textAlign: 'center',
          boxShadow: '0 2px 15px rgba(0,0,0,0.1)'
        }}>
          <div style={{ fontSize: '4rem', marginBottom: '20px' }}>📋</div>
          <h3 style={{ color: '#2c3e50', marginBottom: '15px' }}>No bookings found</h3>
          <p style={{ color: '#7f8c8d', marginBottom: '25px' }}>
            {filters.status !== 'all' || filters.timeRange !== 'all' || filters.searchTerm
              ? 'No bookings match your current filters. Try adjusting the filters above.'
              : 'No booking requests yet. Your parking spots will start receiving bookings once users discover them!'
            }
          </p>
        </div>
      )}
    </div>
  );
}

export default OwnerBookingsManager;