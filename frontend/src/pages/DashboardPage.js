// src/pages/DashboardPage.js
import React, { useEffect } from 'react';
import MyBookingsPage from './MyBookingsPage';

function DashboardPage() {
  useEffect(() => {
    // Check authentication and redirect if necessary
    const userData = localStorage.getItem('user');
    const token = localStorage.getItem('token');

    if (!token || !userData) {
      // Redirect to login if no user
      window.location.href = '/auth';
      return;
    }

    const parsedUser = JSON.parse(userData);

    // Redirect owners to their dashboard
    if (parsedUser.role === 'owner') {
      window.location.href = '/owner-dashboard';
      return;
    }
  }, []);

  // Return the comprehensive MyBookingsPage component
  return <MyBookingsPage />;
}

export default DashboardPage;