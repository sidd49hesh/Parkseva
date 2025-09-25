// src/components/EnhancedOwnerDashboard.js
import React, { useState, useEffect } from 'react';
import { bookingAPI, parkingAPI } from '../services/api';
import BookingCalendar from './BookingCalendar';
import AddParkingSpotForm from './AddParkingSpotForm';
import BookingManagementModal from './BookingManagementModal';

function EnhancedOwnerDashboard() {
  const [activeTab, setActiveTab] = useState('overview');
  const [timeframe, setTimeframe] = useState('30days');
  const [analytics, setAnalytics] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [isAddingSpot, setIsAddingSpot] = useState(false);
  const [mySpots, setMySpots] = useState([]);
  const [message, setMessage] = useState('');

  // Advanced filters
  const [filters, setFilters] = useState({
    status: 'all',
    timeRange: 'all',
    sortBy: 'newest',
    searchTerm: '',
    customer: '',
    parkingSpot: '',
    amountRange: { min: '', max: '' }
  });

  // Bulk actions
  const [selectedBookings, setSelectedBookings] = useState(new Set());
  const [bulkAction, setBulkAction] = useState('');

  // Booking management modal
  const [managementModal, setManagementModal] = useState({
    isOpen: false,
    booking: null
  });

  useEffect(() => {
    loadDashboardData();
  }, [timeframe]);

  useEffect(() => {
    loadOwnerBookings();
  }, [filters]);

  // Load parking spots
  const loadMySpots = async () => {
    try {
      const response = await parkingAPI.getMySpots();
      if (response.data.success) {
        setMySpots(response.data.data.spots || []);
      }
    } catch (error) {
      console.error('Error loading spots:', error);
      setError('Error loading your parking spots');
    }
  };

  // Handle form success
  const handleFormSuccess = () => {
    setMessage('✅ Parking spot created successfully!');
    setIsAddingSpot(false);
    loadMySpots(); // Reload the spots list
    setTimeout(() => setMessage(''), 3000); // Clear message after 3 seconds
  };

  // Load spots when component mounts
  useEffect(() => {
    loadMySpots();
  }, []);

  const loadDashboardData = async () => {
    setLoading(true);
    try {
      const [analyticsRes, bookingsRes] = await Promise.all([
        bookingAPI.getOwnerAnalytics({ timeframe }),
        bookingAPI.getOwnerBookings()
      ]);

      if (analyticsRes.data.success) {
        setAnalytics(analyticsRes.data.data.analytics);
      }

      if (bookingsRes.data.success) {
        setBookings(bookingsRes.data.data.bookings);
      }
    } catch (error) {
      console.error('Dashboard load error:', error);
      setError('Failed to load dashboard data');
    } finally {
      setLoading(false);
    }
  };

  const loadOwnerBookings = async () => {
    try {
      const response = await bookingAPI.getOwnerBookings(filters);
      if (response.data.success) {
        setBookings(response.data.data.bookings);
      }
    } catch (error) {
      console.error('Load bookings error:', error);
    }
  };

  const handleManageBooking = (booking) => {
    console.log('Managing booking:', booking);

    setManagementModal({
      isOpen: true,
      booking: booking
    });
  };

  const handleCloseManagementModal = () => {
    setManagementModal({
      isOpen: false,
      booking: null
    });
  };

  const handleBookingStatusUpdate = async (bookingId, status, reason) => {
    try {
      const response = await bookingAPI.updateBookingStatus(bookingId, status, reason);
      if (response.data.success) {
        setMessage(`✅ Booking status updated to ${status}`);
        loadOwnerBookings(); // Reload bookings
        setTimeout(() => setMessage(''), 3000);
      } else {
        throw new Error(response.data.message);
      }
    } catch (error) {
      console.error('Status update error:', error);
      setMessage(`❌ Failed to update booking status: ${error.response?.data?.message || error.message}`);
      setTimeout(() => setMessage(''), 5000);
    }
  };

  const handleBulkAction = async () => {
    if (!bulkAction || selectedBookings.size === 0) return;

    const confirmed = window.confirm(
      `Are you sure you want to ${bulkAction} ${selectedBookings.size} booking(s)?`
    );

    if (!confirmed) return;

    try {
      const bookingIds = Array.from(selectedBookings);
      const reason = bulkAction === 'cancel' ? 'Bulk cancelled by owner' : '';

      const response = await bookingAPI.bulkUpdateBookings(bookingIds, bulkAction, reason);

      if (response.data.success) {
        const { successful, failed } = response.data.data;

        // Show detailed results
        let message = `Bulk action completed!\n\n`;
        message += `✅ Successful: ${successful}\n`;
        if (failed > 0) {
          message += `❌ Failed: ${failed}\n`;
        }

        alert(message);

        // Reload data
        loadOwnerBookings();
        setSelectedBookings(new Set());
        setBulkAction('');
      }
    } catch (error) {
      console.error('Bulk action error:', error);
      const errorMessage = error.response?.data?.message || 'Failed to perform bulk action';
      alert(`Error: ${errorMessage}`);
    }
  };

  const filteredBookings = bookings.filter(booking => {
    // Apply all filters
    if (filters.status !== 'all' && booking.status !== filters.status) return false;
    if (filters.searchTerm && !booking.bookingId.toLowerCase().includes(filters.searchTerm.toLowerCase())) return false;
    if (filters.customer && !booking.user?.name?.toLowerCase().includes(filters.customer.toLowerCase())) return false;
    if (filters.amountRange.min && booking.pricing.totalAmount < parseFloat(filters.amountRange.min)) return false;
    if (filters.amountRange.max && booking.pricing.totalAmount > parseFloat(filters.amountRange.max)) return false;

    return true;
  });

  const formatCurrency = (amount) => `₹${amount?.toLocaleString() || 0}`;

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

  const getGrowthIcon = (growth) => {
    if (growth > 0) return '📈';
    if (growth < 0) return '📉';
    return '➖';
  };

  const tabStyle = (tab) => ({
    padding: '12px 24px',
    backgroundColor: activeTab === tab ? '#007bff' : 'transparent',
    color: activeTab === tab ? 'white' : '#6c757d',
    border: 'none',
    borderRadius: '8px',
    cursor: 'pointer',
    fontWeight: '600',
    marginRight: '8px'
  });

  const cardStyle = {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
    marginBottom: '20px'
  };

  if (loading && !analytics) {
    return (
      <div style={{ textAlign: 'center', padding: '50px' }}>
        <div style={{ fontSize: '18px', color: '#6c757d' }}>Loading dashboard...</div>
      </div>
    );
  }

  return (
    <div style={{ padding: '20px', backgroundColor: '#f8f9fa', minHeight: '100vh' }}>
      {/* Header */}
      <div style={{
        marginBottom: '30px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center',
        flexWrap: 'wrap',
        gap: '15px'
      }}>
        <div>
          <h1 style={{ color: '#2c3e50', marginBottom: '10px', fontSize: '32px', fontWeight: '700' }}>
            Owner Dashboard
          </h1>
          <p style={{ color: '#7f8c8d', margin: 0 }}>
            Comprehensive booking management and analytics
          </p>
        </div>

        <button
          onClick={() => setIsAddingSpot(true)}
          style={{
            background: 'linear-gradient(135deg, #2c5aa0 0%, #1e3c72 100%)',
            color: 'white',
            border: 'none',
            padding: '15px 25px',
            borderRadius: '10px',
            cursor: 'pointer',
            fontWeight: '700',
            fontSize: '14px',
            display: 'flex',
            alignItems: 'center',
            gap: '8px',
            whiteSpace: 'nowrap'
          }}
        >
          🅿️ ADD NEW PARKING SPOT
        </button>
      </div>

      {/* Success/Error Message */}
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

      {/* Tab Navigation */}
      <div style={{ marginBottom: '30px' }}>
        <button onClick={() => setActiveTab('overview')} style={tabStyle('overview')}>
          📊 Overview
        </button>
        <button onClick={() => setActiveTab('bookings')} style={tabStyle('bookings')}>
          📅 Bookings
        </button>
        <button onClick={() => setActiveTab('analytics')} style={tabStyle('analytics')}>
          📈 Analytics
        </button>
        <button onClick={() => setActiveTab('calendar')} style={tabStyle('calendar')}>
          🗓️ Calendar
        </button>
        <button onClick={() => setActiveTab('revenue')} style={tabStyle('revenue')}>
          💰 Revenue
        </button>
        <button onClick={() => setActiveTab('spots')} style={tabStyle('spots')}>
          🅿️ My Spots
        </button>
        <button onClick={() => setActiveTab('settings')} style={tabStyle('settings')}>
          ⚙️ Settings
        </button>
      </div>

      {/* Timeframe Selector */}
      <div style={{ marginBottom: '20px' }}>
        <select
          value={timeframe}
          onChange={(e) => setTimeframe(e.target.value)}
          style={{
            padding: '8px 15px',
            borderRadius: '6px',
            border: '2px solid #e9ecef',
            backgroundColor: 'white'
          }}
        >
          <option value="7days">Last 7 Days</option>
          <option value="30days">Last 30 Days</option>
          <option value="90days">Last 90 Days</option>
          <option value="year">Last Year</option>
        </select>
      </div>

      {error && (
        <div style={{
          backgroundColor: '#f8d7da',
          color: '#721c24',
          padding: '15px',
          borderRadius: '8px',
          marginBottom: '20px'
        }}>
          {error}
        </div>
      )}

      {/* Overview Tab */}
      {activeTab === 'overview' && analytics && (
        <div>
          {/* Key Metrics Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '20px',
            marginBottom: '30px'
          }}>
            {[
              {
                title: 'Total Revenue',
                value: formatCurrency(analytics.revenue.total),
                growth: analytics.growth.revenueGrowth,
                icon: '💰',
                color: '#28a745'
              },
              {
                title: 'Total Bookings',
                value: analytics.totalBookings,
                growth: analytics.growth.bookingGrowth,
                icon: '📋',
                color: '#007bff'
              },
              {
                title: 'Average Booking',
                value: formatCurrency(analytics.revenue.averageBookingValue),
                growth: 0,
                icon: '💵',
                color: '#17a2b8'
              },
              {
                title: 'Customer Rating',
                value: analytics.customerAnalytics.customerSatisfaction ?
                       `${analytics.customerAnalytics.customerSatisfaction}/5` : 'N/A',
                growth: 0,
                icon: '⭐',
                color: '#ffc107'
              }
            ].map((metric, index) => (
              <div key={index} style={{
                ...cardStyle,
                borderLeft: `4px solid ${metric.color}`
              }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <div style={{ fontSize: '14px', color: '#6c757d', fontWeight: '600' }}>
                      {metric.title}
                    </div>
                    <div style={{ fontSize: '24px', fontWeight: '700', color: '#2c3e50', margin: '5px 0' }}>
                      {metric.value}
                    </div>
                    {metric.growth !== 0 && (
                      <div style={{ fontSize: '12px', color: metric.growth > 0 ? '#28a745' : '#dc3545' }}>
                        {getGrowthIcon(metric.growth)} {metric.growth > 0 ? '+' : ''}{metric.growth}%
                      </div>
                    )}
                  </div>
                  <div style={{ fontSize: '30px' }}>{metric.icon}</div>
                </div>
              </div>
            ))}
          </div>

          {/* Status Breakdown */}
          <div style={cardStyle}>
            <h3 style={{ marginBottom: '20px', color: '#2c3e50' }}>Booking Status Breakdown</h3>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
              gap: '15px'
            }}>
              {Object.entries(analytics.bookingsByStatus).map(([status, count]) => (
                <div key={status} style={{
                  textAlign: 'center',
                  padding: '15px',
                  backgroundColor: '#f8f9fa',
                  borderRadius: '8px'
                }}>
                  <div style={{
                    width: '12px',
                    height: '12px',
                    backgroundColor: getStatusColor(status),
                    borderRadius: '50%',
                    margin: '0 auto 8px'
                  }}></div>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: '#2c3e50' }}>{count}</div>
                  <div style={{ fontSize: '12px', color: '#6c757d', textTransform: 'capitalize' }}>
                    {status.replace(/([A-Z])/g, ' $1').replace(/^./, str => str.toUpperCase())}
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Quick Stats */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '20px'
          }}>
            {/* Customer Analytics */}
            <div style={cardStyle}>
              <h4 style={{ color: '#2c3e50', marginBottom: '15px' }}>👥 Customer Analytics</h4>
              <div style={{ lineHeight: '1.6' }}>
                <div><strong>Unique Customers:</strong> {analytics.customerAnalytics.uniqueCustomers}</div>
                <div><strong>Repeat Customers:</strong> {analytics.customerAnalytics.repeatCustomers}</div>
                <div><strong>Customer Rating:</strong> {analytics.customerAnalytics.customerSatisfaction || 'N/A'}</div>
              </div>
            </div>

            {/* Operational Metrics */}
            <div style={cardStyle}>
              <h4 style={{ color: '#2c3e50', marginBottom: '15px' }}>⚙️ Operational Metrics</h4>
              <div style={{ lineHeight: '1.6' }}>
                <div><strong>Avg Response Time:</strong> {analytics.operational.averageResponseTime} min</div>
                <div><strong>Cancellation Rate:</strong> {analytics.operational.cancellationRate.toFixed(1)}%</div>
                <div><strong>No-Show Rate:</strong> {analytics.operational.noShowRate.toFixed(1)}%</div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bookings Tab */}
      {activeTab === 'bookings' && (
        <div>
          {/* Advanced Filters */}
          <div style={{ ...cardStyle, marginBottom: '20px' }}>
            <h4 style={{ marginBottom: '15px', color: '#2c3e50' }}>🔍 Advanced Filters</h4>
            <div style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
              gap: '15px'
            }}>
              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Status</label>
                <select
                  value={filters.status}
                  onChange={(e) => setFilters(prev => ({ ...prev, status: e.target.value }))}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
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
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Search</label>
                <input
                  type="text"
                  placeholder="Booking ID, customer name..."
                  value={filters.searchTerm}
                  onChange={(e) => setFilters(prev => ({ ...prev, searchTerm: e.target.value }))}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Min Amount</label>
                <input
                  type="number"
                  placeholder="₹0"
                  value={filters.amountRange.min}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    amountRange: { ...prev.amountRange, min: e.target.value }
                  }))}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '5px', fontWeight: '600' }}>Max Amount</label>
                <input
                  type="number"
                  placeholder="₹10000"
                  value={filters.amountRange.max}
                  onChange={(e) => setFilters(prev => ({
                    ...prev,
                    amountRange: { ...prev.amountRange, max: e.target.value }
                  }))}
                  style={{ width: '100%', padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                />
              </div>
            </div>
          </div>

          {/* Bulk Actions */}
          {selectedBookings.size > 0 && (
            <div style={{
              ...cardStyle,
              backgroundColor: '#e3f2fd',
              border: '1px solid #2196f3',
              marginBottom: '20px'
            }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '15px' }}>
                <span style={{ fontWeight: '600' }}>
                  {selectedBookings.size} booking(s) selected
                </span>
                <select
                  value={bulkAction}
                  onChange={(e) => setBulkAction(e.target.value)}
                  style={{ padding: '8px', borderRadius: '4px', border: '1px solid #ddd' }}
                >
                  <option value="">Select Action</option>
                  <option value="confirm">Confirm All</option>
                  <option value="cancel">Cancel All</option>
                  <option value="no-show">Mark as No-Show</option>
                </select>
                <button
                  onClick={handleBulkAction}
                  disabled={!bulkAction}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: bulkAction ? '#28a745' : '#6c757d',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: bulkAction ? 'pointer' : 'not-allowed'
                  }}
                >
                  Apply
                </button>
                <button
                  onClick={() => setSelectedBookings(new Set())}
                  style={{
                    padding: '8px 16px',
                    backgroundColor: '#6c757d',
                    color: 'white',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                >
                  Clear Selection
                </button>
              </div>
            </div>
          )}

          {/* Bookings List */}
          <div style={cardStyle}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
              <h4 style={{ color: '#2c3e50', margin: 0 }}>Bookings ({filteredBookings.length})</h4>
              <button
                onClick={() => {
                  const allIds = new Set(filteredBookings.map(b => b._id));
                  setSelectedBookings(selectedBookings.size === filteredBookings.length ? new Set() : allIds);
                }}
                style={{
                  padding: '6px 12px',
                  backgroundColor: '#007bff',
                  color: 'white',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                  fontSize: '12px'
                }}
              >
                {selectedBookings.size === filteredBookings.length ? 'Deselect All' : 'Select All'}
              </button>
            </div>

            {filteredBookings.length > 0 ? (
              <div style={{ overflowX: 'auto' }}>
                <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                  <thead>
                    <tr style={{ borderBottom: '2px solid #e9ecef' }}>
                      <th style={{ padding: '12px', textAlign: 'left' }}>
                        <input
                          type="checkbox"
                          checked={selectedBookings.size > 0 && selectedBookings.size === filteredBookings.length}
                          onChange={() => {
                            const allIds = new Set(filteredBookings.map(b => b._id));
                            setSelectedBookings(selectedBookings.size === filteredBookings.length ? new Set() : allIds);
                          }}
                        />
                      </th>
                      <th style={{ padding: '12px', textAlign: 'left', color: '#6c757d', fontWeight: '600' }}>Booking</th>
                      <th style={{ padding: '12px', textAlign: 'left', color: '#6c757d', fontWeight: '600' }}>Customer</th>
                      <th style={{ padding: '12px', textAlign: 'left', color: '#6c757d', fontWeight: '600' }}>Date</th>
                      <th style={{ padding: '12px', textAlign: 'left', color: '#6c757d', fontWeight: '600' }}>Amount</th>
                      <th style={{ padding: '12px', textAlign: 'left', color: '#6c757d', fontWeight: '600' }}>Status</th>
                      <th style={{ padding: '12px', textAlign: 'center', color: '#6c757d', fontWeight: '600' }}>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredBookings.map((booking) => (
                      <tr key={booking._id} style={{ borderBottom: '1px solid #f8f9fa' }}>
                        <td style={{ padding: '12px' }}>
                          <input
                            type="checkbox"
                            checked={selectedBookings.has(booking._id)}
                            onChange={() => {
                              const newSelected = new Set(selectedBookings);
                              if (newSelected.has(booking._id)) {
                                newSelected.delete(booking._id);
                              } else {
                                newSelected.add(booking._id);
                              }
                              setSelectedBookings(newSelected);
                            }}
                          />
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div style={{ fontWeight: '600', color: '#2c3e50' }}>{booking.bookingId}</div>
                          <div style={{ fontSize: '12px', color: '#6c757d' }}>{booking.vehicle?.number}</div>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div>{booking.user?.name || 'N/A'}</div>
                          <div style={{ fontSize: '12px', color: '#6c757d' }}>{booking.user?.email}</div>
                        </td>
                        <td style={{ padding: '12px' }}>
                          <div>{new Date(booking.startDate).toLocaleDateString()}</div>
                          <div style={{ fontSize: '12px', color: '#6c757d' }}>
                            {new Date(booking.startDate).toLocaleTimeString()} - {new Date(booking.endDate).toLocaleTimeString()}
                          </div>
                        </td>
                        <td style={{ padding: '12px', fontWeight: '600' }}>
                          {formatCurrency(booking.pricing.totalAmount)}
                        </td>
                        <td style={{ padding: '12px' }}>
                          <span style={{
                            padding: '4px 8px',
                            borderRadius: '12px',
                            backgroundColor: getStatusColor(booking.status),
                            color: 'white',
                            fontSize: '12px',
                            fontWeight: '600',
                            textTransform: 'uppercase'
                          }}>
                            {booking.status}
                          </span>
                        </td>
                        <td style={{ padding: '12px', textAlign: 'center' }}>
                          <button
                            onClick={() => handleManageBooking(booking)}
                            style={{
                              padding: '4px 8px',
                              backgroundColor: '#007bff',
                              color: 'white',
                              border: 'none',
                              borderRadius: '4px',
                              cursor: 'pointer',
                              fontSize: '12px'
                            }}
                          >
                            Manage
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px', color: '#6c757d' }}>
                No bookings found matching your filters
              </div>
            )}
          </div>
        </div>
      )}

      {/* Analytics Tab */}
      {activeTab === 'analytics' && analytics && (
        <div>
          <div style={cardStyle}>
            <h3 style={{ marginBottom: '20px', color: '#2c3e50' }}>📊 Detailed Analytics</h3>

            {/* Peak Times */}
            <div style={{ marginBottom: '30px' }}>
              <h4 style={{ color: '#495057', marginBottom: '15px' }}>⏰ Peak Hours</h4>
              <div style={{ display: 'flex', gap: '15px', flexWrap: 'wrap' }}>
                {analytics.timeAnalytics.peakHours.map((peak, index) => (
                  <div key={index} style={{
                    padding: '10px 15px',
                    backgroundColor: '#e3f2fd',
                    borderRadius: '8px',
                    textAlign: 'center'
                  }}>
                    <div style={{ fontWeight: '700', color: '#1976d2' }}>{peak.hour}:00</div>
                    <div style={{ fontSize: '12px', color: '#6c757d' }}>{peak.bookings} bookings</div>
                  </div>
                ))}
              </div>
            </div>

            {/* Revenue Breakdown */}
            <div style={{ marginBottom: '30px' }}>
              <h4 style={{ color: '#495057', marginBottom: '15px' }}>💰 Revenue Breakdown</h4>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '15px'
              }}>
                <div style={{ padding: '15px', backgroundColor: '#d4edda', borderRadius: '8px' }}>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: '#155724' }}>
                    {formatCurrency(analytics.revenue.total)}
                  </div>
                  <div style={{ fontSize: '14px', color: '#155724' }}>Total Revenue</div>
                </div>
                <div style={{ padding: '15px', backgroundColor: '#fff3cd', borderRadius: '8px' }}>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: '#856404' }}>
                    {formatCurrency(analytics.revenue.pending)}
                  </div>
                  <div style={{ fontSize: '14px', color: '#856404' }}>Pending Revenue</div>
                </div>
                <div style={{ padding: '15px', backgroundColor: '#f8d7da', borderRadius: '8px' }}>
                  <div style={{ fontSize: '18px', fontWeight: '700', color: '#721c24' }}>
                    {formatCurrency(analytics.revenue.lost)}
                  </div>
                  <div style={{ fontSize: '14px', color: '#721c24' }}>Lost Revenue</div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Calendar Tab */}
      {activeTab === 'calendar' && (
        <div>
          <BookingCalendar bookings={bookings} />
        </div>
      )}

      {/* Revenue Tab */}
      {activeTab === 'revenue' && analytics && (
        <div>
          {/* Revenue Overview Cards */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '20px',
            marginBottom: '30px'
          }}>
            <div style={{ ...cardStyle, borderLeft: '4px solid #28a745' }}>
              <h4 style={{ color: '#28a745', marginBottom: '10px' }}>💰 Total Revenue</h4>
              <div style={{ fontSize: '24px', fontWeight: '700', color: '#2c3e50' }}>
                {formatCurrency(analytics.revenue.total)}
              </div>
              <div style={{ fontSize: '12px', color: '#6c757d', marginTop: '5px' }}>
                From {analytics.totalBookings} completed bookings
              </div>
            </div>

            <div style={{ ...cardStyle, borderLeft: '4px solid #f39c12' }}>
              <h4 style={{ color: '#f39c12', marginBottom: '10px' }}>⏳ Pending Revenue</h4>
              <div style={{ fontSize: '24px', fontWeight: '700', color: '#2c3e50' }}>
                {formatCurrency(analytics.revenue.pending)}
              </div>
              <div style={{ fontSize: '12px', color: '#6c757d', marginTop: '5px' }}>
                From pending bookings
              </div>
            </div>

            <div style={{ ...cardStyle, borderLeft: '4px solid #e74c3c' }}>
              <h4 style={{ color: '#e74c3c', marginBottom: '10px' }}>📉 Lost Revenue</h4>
              <div style={{ fontSize: '24px', fontWeight: '700', color: '#2c3e50' }}>
                {formatCurrency(analytics.revenue.lost)}
              </div>
              <div style={{ fontSize: '12px', color: '#6c757d', marginTop: '5px' }}>
                From cancelled/no-show bookings
              </div>
            </div>

            <div style={{ ...cardStyle, borderLeft: '4px solid #17a2b8' }}>
              <h4 style={{ color: '#17a2b8', marginBottom: '10px' }}>📊 Average Booking</h4>
              <div style={{ fontSize: '24px', fontWeight: '700', color: '#2c3e50' }}>
                {formatCurrency(analytics.revenue.averageBookingValue)}
              </div>
              <div style={{ fontSize: '12px', color: '#6c757d', marginTop: '5px' }}>
                Per booking value
              </div>
            </div>
          </div>

          {/* Revenue Trends Chart Placeholder */}
          <div style={cardStyle}>
            <h4 style={{ marginBottom: '20px', color: '#2c3e50' }}>📈 Revenue Trends</h4>

            {/* Daily Trends Table */}
            <div style={{ overflowX: 'auto' }}>
              <table style={{ width: '100%', borderCollapse: 'collapse' }}>
                <thead>
                  <tr style={{ borderBottom: '2px solid #e9ecef' }}>
                    <th style={{ padding: '12px', textAlign: 'left', color: '#6c757d' }}>Date</th>
                    <th style={{ padding: '12px', textAlign: 'center', color: '#6c757d' }}>Bookings</th>
                    <th style={{ padding: '12px', textAlign: 'right', color: '#6c757d' }}>Revenue</th>
                  </tr>
                </thead>
                <tbody>
                  {analytics.growth.dailyTrends.slice(-7).map((trend, index) => (
                    <tr key={index} style={{ borderBottom: '1px solid #f8f9fa' }}>
                      <td style={{ padding: '12px' }}>
                        {new Date(trend.date).toLocaleDateString('en-IN', {
                          weekday: 'short',
                          month: 'short',
                          day: 'numeric'
                        })}
                      </td>
                      <td style={{ padding: '12px', textAlign: 'center' }}>
                        <span style={{
                          backgroundColor: trend.bookings > 0 ? '#e3f2fd' : '#f8f9fa',
                          color: trend.bookings > 0 ? '#1976d2' : '#6c757d',
                          padding: '4px 8px',
                          borderRadius: '12px',
                          fontSize: '12px',
                          fontWeight: '600'
                        }}>
                          {trend.bookings}
                        </span>
                      </td>
                      <td style={{ padding: '12px', textAlign: 'right', fontWeight: '600' }}>
                        {formatCurrency(trend.revenue)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Revenue Analytics */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))',
            gap: '20px',
            marginTop: '20px'
          }}>
            {/* Peak Revenue Days */}
            <div style={cardStyle}>
              <h4 style={{ marginBottom: '15px', color: '#2c3e50' }}>🎯 Peak Revenue Days</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {analytics.timeAnalytics.peakDays.slice(0, 5).map((peak, index) => (
                  <div key={index} style={{
                    display: 'flex',
                    justifyContent: 'space-between',
                    alignItems: 'center',
                    padding: '8px 12px',
                    backgroundColor: '#f8f9fa',
                    borderRadius: '6px'
                  }}>
                    <span style={{ fontWeight: '600' }}>{peak.day}</span>
                    <span style={{ color: '#28a745', fontWeight: '600' }}>
                      {peak.bookings} bookings
                    </span>
                  </div>
                ))}
              </div>
            </div>

            {/* Revenue Growth */}
            <div style={cardStyle}>
              <h4 style={{ marginBottom: '15px', color: '#2c3e50' }}>📊 Growth Metrics</h4>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '15px' }}>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span>Revenue Growth</span>
                  <span style={{
                    color: analytics.growth.revenueGrowth >= 0 ? '#28a745' : '#e74c3c',
                    fontWeight: '700'
                  }}>
                    {getGrowthIcon(analytics.growth.revenueGrowth)} {analytics.growth.revenueGrowth}%
                  </span>
                </div>
                <div style={{
                  display: 'flex',
                  justifyContent: 'space-between',
                  alignItems: 'center'
                }}>
                  <span>Booking Growth</span>
                  <span style={{
                    color: analytics.growth.bookingGrowth >= 0 ? '#28a745' : '#e74c3c',
                    fontWeight: '700'
                  }}>
                    {getGrowthIcon(analytics.growth.bookingGrowth)} {analytics.growth.bookingGrowth}%
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* My Spots Tab */}
      {activeTab === 'spots' && (
        <div>
          <div style={cardStyle}>
            <h3 style={{ marginBottom: '20px', color: '#2c3e50' }}>🅿️ My Parking Spots</h3>

            <div style={{ marginBottom: '20px' }}>
              <button
                onClick={() => setIsAddingSpot(true)}
                style={{
                  background: 'linear-gradient(135deg, #2c5aa0 0%, #1e3c72 100%)',
                  color: 'white',
                  border: 'none',
                  padding: '12px 20px',
                  borderRadius: '8px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '14px',
                  display: 'flex',
                  alignItems: 'center',
                  gap: '8px'
                }}
              >
                ➕ Add New Parking Spot
              </button>
            </div>

            {mySpots.length > 0 ? (
              <div style={{ display: 'grid', gap: '20px' }}>
                {mySpots.map((spot) => (
                  <div key={spot._id} style={{
                    background: '#f8f9fa',
                    padding: '20px',
                    borderRadius: '10px',
                    border: '1px solid #e9ecef'
                  }}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'start' }}>
                      <div>
                        <h4 style={{ margin: '0 0 10px 0', color: '#2c3e50' }}>{spot.title}</h4>
                        <p style={{ margin: '0 0 10px 0', color: '#666' }}>{spot.location?.city}, {spot.location?.state}</p>
                        <p style={{ margin: '0 0 10px 0', color: '#666' }}>₹{spot.pricing?.hourly}/hr • ₹{spot.pricing?.daily}/day</p>
                        <div style={{ display: 'flex', gap: '10px', alignItems: 'center' }}>
                          <span style={{
                            background: spot.verification?.status === 'approved' ? '#e8f5e8' : '#fff3e0',
                            color: spot.verification?.status === 'approved' ? '#56ab2f' : '#f57c00',
                            padding: '4px 12px',
                            borderRadius: '15px',
                            fontSize: '12px',
                            fontWeight: '600'
                          }}>
                            {spot.verification?.status || 'pending'}
                          </span>
                          <span style={{ color: '#666', fontSize: '14px' }}>
                            {spot.stats?.totalBookings || 0} bookings • {spot.stats?.views || 0} views
                          </span>
                        </div>
                      </div>
                      <div style={{ textAlign: 'right' }}>
                        <div style={{ marginBottom: '10px' }}>
                          <span style={{ color: '#56ab2f', fontWeight: '600' }}>₹{spot.stats?.totalEarnings || 0}</span>
                          <div style={{ fontSize: '12px', color: '#666' }}>Total Earnings</div>
                        </div>
                        <div>
                          <span style={{ color: '#2c5aa0', fontWeight: '600' }}>{spot.rating?.average || 0}★</span>
                          <div style={{ fontSize: '12px', color: '#666' }}>({spot.rating?.count || 0} reviews)</div>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div style={{ textAlign: 'center', padding: '40px' }}>
                <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🏎️</div>
                <h4 style={{ color: '#2c3e50', marginBottom: '10px' }}>No parking spots yet</h4>
                <p style={{ color: '#7f8c8d', marginBottom: '20px' }}>Start earning by adding your first parking spot!</p>
                <button
                  onClick={() => setIsAddingSpot(true)}
                  style={{
                    background: '#2c5aa0',
                    color: 'white',
                    border: 'none',
                    padding: '12px 24px',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600'
                  }}
                >
                  Add Your First Spot
                </button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* Settings Tab */}
      {activeTab === 'settings' && (
        <div>
          {/* Notification Preferences */}
          <div style={cardStyle}>
            <h3 style={{ marginBottom: '20px', color: '#2c3e50' }}>🔔 Notification Preferences</h3>

            <div style={{ display: 'grid', gap: '20px' }}>
              {/* Email Notifications */}
              <div>
                <h4 style={{ marginBottom: '15px', color: '#495057' }}>📧 Email Notifications</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {[
                    { id: 'newBooking', label: 'New booking requests', description: 'Get notified when someone books your parking spot' },
                    { id: 'cancellation', label: 'Booking cancellations', description: 'Get notified when bookings are cancelled' },
                    { id: 'payment', label: 'Payment confirmations', description: 'Get notified when payments are received' },
                    { id: 'reviews', label: 'New reviews', description: 'Get notified when customers leave reviews' },
                    { id: 'reminders', label: 'Daily summary', description: 'Daily summary of your bookings and revenue' }
                  ].map(notification => (
                    <label key={notification.id} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px',
                      backgroundColor: '#f8f9fa',
                      borderRadius: '8px',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="checkbox"
                        defaultChecked={true}
                        style={{ marginRight: '8px' }}
                      />
                      <div>
                        <div style={{ fontWeight: '600', color: '#2c3e50' }}>{notification.label}</div>
                        <div style={{ fontSize: '12px', color: '#6c757d' }}>{notification.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* SMS Notifications */}
              <div>
                <h4 style={{ marginBottom: '15px', color: '#495057' }}>📱 SMS Notifications</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {[
                    { id: 'urgentBooking', label: 'Urgent booking requests', description: 'SMS for last-minute bookings' },
                    { id: 'noShow', label: 'No-show alerts', description: 'SMS when customers don\'t show up' },
                    { id: 'emergencyCancel', label: 'Emergency cancellations', description: 'SMS for urgent cancellations' }
                  ].map(notification => (
                    <label key={notification.id} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px',
                      backgroundColor: '#f8f9fa',
                      borderRadius: '8px',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="checkbox"
                        defaultChecked={false}
                        style={{ marginRight: '8px' }}
                      />
                      <div>
                        <div style={{ fontWeight: '600', color: '#2c3e50' }}>{notification.label}</div>
                        <div style={{ fontSize: '12px', color: '#6c757d' }}>{notification.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Auto-Actions */}
              <div>
                <h4 style={{ marginBottom: '15px', color: '#495057' }}>🤖 Auto-Actions</h4>
                <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                  {[
                    { id: 'autoConfirm', label: 'Auto-confirm bookings', description: 'Automatically confirm bookings from verified users' },
                    { id: 'autoNoShow', label: 'Auto mark no-shows', description: 'Automatically mark bookings as no-show after 15 minutes' },
                    { id: 'autoReminder', label: 'Send customer reminders', description: 'Automatically send reminders to customers' }
                  ].map(action => (
                    <label key={action.id} style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      padding: '12px',
                      backgroundColor: '#f8f9fa',
                      borderRadius: '8px',
                      cursor: 'pointer'
                    }}>
                      <input
                        type="checkbox"
                        defaultChecked={action.id === 'autoReminder'}
                        style={{ marginRight: '8px' }}
                      />
                      <div>
                        <div style={{ fontWeight: '600', color: '#2c3e50' }}>{action.label}</div>
                        <div style={{ fontSize: '12px', color: '#6c757d' }}>{action.description}</div>
                      </div>
                    </label>
                  ))}
                </div>
              </div>

              {/* Save Button */}
              <div style={{ textAlign: 'right', marginTop: '20px' }}>
                <button
                  style={{
                    padding: '12px 24px',
                    backgroundColor: '#28a745',
                    color: 'white',
                    border: 'none',
                    borderRadius: '8px',
                    cursor: 'pointer',
                    fontWeight: '600',
                    fontSize: '14px'
                  }}
                  onClick={() => alert('Notification preferences saved successfully!')}
                >
                  Save Preferences
                </button>
              </div>
            </div>
          </div>

          {/* Dashboard Customization */}
          <div style={cardStyle}>
            <h3 style={{ marginBottom: '20px', color: '#2c3e50' }}>🎨 Dashboard Customization</h3>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '20px' }}>
              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#495057' }}>
                  Default Timeframe
                </label>
                <select
                  value={timeframe}
                  onChange={(e) => setTimeframe(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '2px solid #e9ecef'
                  }}
                >
                  <option value="7days">Last 7 Days</option>
                  <option value="30days">Last 30 Days</option>
                  <option value="90days">Last 90 Days</option>
                  <option value="year">Last Year</option>
                </select>
              </div>

              <div>
                <label style={{ display: 'block', marginBottom: '8px', fontWeight: '600', color: '#495057' }}>
                  Default Tab
                </label>
                <select
                  value={activeTab}
                  onChange={(e) => setActiveTab(e.target.value)}
                  style={{
                    width: '100%',
                    padding: '8px 12px',
                    borderRadius: '6px',
                    border: '2px solid #e9ecef'
                  }}
                >
                  <option value="overview">Overview</option>
                  <option value="bookings">Bookings</option>
                  <option value="analytics">Analytics</option>
                  <option value="calendar">Calendar</option>
                  <option value="revenue">Revenue</option>
                </select>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Parking Spot Modal */}
      {isAddingSpot && (
        <AddParkingSpotForm
          onClose={() => setIsAddingSpot(false)}
          onSuccess={handleFormSuccess}
        />
      )}

      {/* Booking Management Modal */}
      <BookingManagementModal
        booking={managementModal.booking}
        isOpen={managementModal.isOpen}
        onClose={handleCloseManagementModal}
        onStatusUpdate={handleBookingStatusUpdate}
      />
    </div>
  );
}

export default EnhancedOwnerDashboard;