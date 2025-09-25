// src/components/BookingCalendar.js
import React, { useState, useEffect } from 'react';

function BookingCalendar({ bookings = [] }) {
  const [currentDate, setCurrentDate] = useState(new Date());
  const [viewMode, setViewMode] = useState('month'); // month, week, day

  const getDaysInMonth = (date) => {
    const year = date.getFullYear();
    const month = date.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const daysInMonth = lastDay.getDate();
    const startingDayOfWeek = firstDay.getDay();

    const days = [];

    // Add empty cells for days before the month starts
    for (let i = 0; i < startingDayOfWeek; i++) {
      days.push(null);
    }

    // Add all days of the month
    for (let day = 1; day <= daysInMonth; day++) {
      days.push(new Date(year, month, day));
    }

    return days;
  };

  const getBookingsForDate = (date) => {
    if (!date) return [];

    return bookings.filter(booking => {
      const bookingDate = new Date(booking.startDate);
      return bookingDate.toDateString() === date.toDateString();
    });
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

  const formatMonth = (date) => {
    return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
  };

  const navigateMonth = (direction) => {
    const newDate = new Date(currentDate);
    newDate.setMonth(newDate.getMonth() + direction);
    setCurrentDate(newDate);
  };

  const today = new Date();
  const days = getDaysInMonth(currentDate);

  const calendarStyle = {
    backgroundColor: 'white',
    borderRadius: '12px',
    padding: '20px',
    boxShadow: '0 4px 20px rgba(0,0,0,0.1)'
  };

  const dayStyle = {
    minHeight: '80px',
    padding: '4px',
    border: '1px solid #e9ecef',
    backgroundColor: 'white',
    position: 'relative',
    cursor: 'pointer'
  };

  const todayStyle = {
    ...dayStyle,
    backgroundColor: '#e3f2fd',
    border: '2px solid #2196f3'
  };

  const emptyDayStyle = {
    ...dayStyle,
    backgroundColor: '#f8f9fa',
    cursor: 'default'
  };

  return (
    <div style={calendarStyle}>
      {/* Calendar Header */}
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '20px' }}>
        <button
          onClick={() => navigateMonth(-1)}
          style={{
            padding: '8px 12px',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer'
          }}
        >
          ← Previous
        </button>

        <h3 style={{ margin: 0, color: '#2c3e50', fontSize: '20px', fontWeight: '600' }}>
          {formatMonth(currentDate)}
        </h3>

        <button
          onClick={() => navigateMonth(1)}
          style={{
            padding: '8px 12px',
            backgroundColor: '#007bff',
            color: 'white',
            border: 'none',
            borderRadius: '6px',
            cursor: 'pointer'
          }}
        >
          Next →
        </button>
      </div>

      {/* Calendar Legend */}
      <div style={{
        display: 'flex',
        gap: '15px',
        marginBottom: '20px',
        flexWrap: 'wrap',
        fontSize: '12px'
      }}>
        {[
          { status: 'pending', label: 'Pending' },
          { status: 'confirmed', label: 'Confirmed' },
          { status: 'active', label: 'Active' },
          { status: 'completed', label: 'Completed' },
          { status: 'cancelled', label: 'Cancelled' }
        ].map(item => (
          <div key={item.status} style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <div style={{
              width: '12px',
              height: '12px',
              backgroundColor: getStatusColor(item.status),
              borderRadius: '3px'
            }}></div>
            <span style={{ color: '#6c757d' }}>{item.label}</span>
          </div>
        ))}
      </div>

      {/* Days of Week Header */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', marginBottom: '10px' }}>
        {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
          <div key={day} style={{
            textAlign: 'center',
            fontWeight: '600',
            color: '#6c757d',
            padding: '10px',
            backgroundColor: '#f8f9fa',
            border: '1px solid #e9ecef'
          }}>
            {day}
          </div>
        ))}
      </div>

      {/* Calendar Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)' }}>
        {days.map((day, index) => {
          if (!day) {
            return <div key={index} style={emptyDayStyle}></div>;
          }

          const dayBookings = getBookingsForDate(day);
          const isToday = day.toDateString() === today.toDateString();

          return (
            <div
              key={index}
              style={isToday ? todayStyle : dayStyle}
              title={`${day.getDate()}: ${dayBookings.length} booking(s)`}
            >
              {/* Day Number */}
              <div style={{
                fontSize: '14px',
                fontWeight: isToday ? '700' : '500',
                color: isToday ? '#2196f3' : '#2c3e50',
                marginBottom: '4px'
              }}>
                {day.getDate()}
              </div>

              {/* Booking Indicators */}
              <div style={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
                {dayBookings.slice(0, 3).map((booking, bookingIndex) => (
                  <div
                    key={bookingIndex}
                    style={{
                      backgroundColor: getStatusColor(booking.status),
                      color: 'white',
                      padding: '2px 4px',
                      borderRadius: '3px',
                      fontSize: '10px',
                      fontWeight: '600',
                      textOverflow: 'ellipsis',
                      overflow: 'hidden',
                      whiteSpace: 'nowrap'
                    }}
                    title={`${booking.bookingId} - ${booking.user?.name || 'N/A'} - ₹${booking.pricing.totalAmount}`}
                  >
                    {booking.bookingId}
                  </div>
                ))}

                {/* Show more indicator */}
                {dayBookings.length > 3 && (
                  <div style={{
                    fontSize: '10px',
                    color: '#6c757d',
                    textAlign: 'center',
                    fontWeight: '600'
                  }}>
                    +{dayBookings.length - 3} more
                  </div>
                )}
              </div>

              {/* Revenue indicator for days with bookings */}
              {dayBookings.length > 0 && (
                <div style={{
                  position: 'absolute',
                  bottom: '2px',
                  right: '2px',
                  fontSize: '9px',
                  color: '#28a745',
                  fontWeight: '600',
                  backgroundColor: 'rgba(255,255,255,0.8)',
                  padding: '1px 3px',
                  borderRadius: '2px'
                }}>
                  ₹{dayBookings.reduce((sum, b) => sum + b.pricing.totalAmount, 0)}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* Calendar Summary */}
      <div style={{
        marginTop: '20px',
        padding: '15px',
        backgroundColor: '#f8f9fa',
        borderRadius: '8px',
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))',
        gap: '15px'
      }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: '700', color: '#2c3e50' }}>
            {bookings.length}
          </div>
          <div style={{ fontSize: '12px', color: '#6c757d' }}>Total Bookings</div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: '700', color: '#28a745' }}>
            ₹{bookings.reduce((sum, b) => sum + b.pricing.totalAmount, 0).toLocaleString()}
          </div>
          <div style={{ fontSize: '12px', color: '#6c757d' }}>Total Revenue</div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: '700', color: '#f39c12' }}>
            {bookings.filter(b => b.status === 'pending').length}
          </div>
          <div style={{ fontSize: '12px', color: '#6c757d' }}>Pending</div>
        </div>

        <div style={{ textAlign: 'center' }}>
          <div style={{ fontSize: '18px', fontWeight: '700', color: '#2ecc71' }}>
            {bookings.filter(b => b.status === 'confirmed').length}
          </div>
          <div style={{ fontSize: '12px', color: '#6c757d' }}>Confirmed</div>
        </div>
      </div>
    </div>
  );
}

export default BookingCalendar;