// src/App.js
import React from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import './App.css';

// Import your existing components
import ApiTest from './components/ApiTest';

// Import page components
import HomePage from './pages/HomePage';
import SearchPage from './pages/SearchPage';
import AuthPage from './pages/AuthPage';
import DashboardPage from './pages/DashboardPage';
import OwnerDashboard from './pages/OwnerDashboard';
import BookingDetailPage from './pages/BookingDetailPage';
import MyBookingsPage from './pages/MyBookingsPage';
import UserProfile from './pages/UserProfile';
import OwnerProfile from './pages/OwnerProfile';
import LocationPickerTest from './components/LocationPickerTest';

// Navigation component
function Navigation() {
  const isLoggedIn = localStorage.getItem('token');
  const user = localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null;

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('user');
    window.location.href = '/';
  };

  return (
    <nav style={{
      background: 'rgba(255,255,255,0.95)',
      backdropFilter: 'blur(10px)',
      borderBottom: '1px solid rgba(0,0,0,0.1)',
      padding: '1rem 0',
      position: 'sticky',
      top: 0,
      zIndex: 100,
      boxShadow: '0 2px 10px rgba(0,0,0,0.1)'
    }}>
      <div style={{
        maxWidth: '1200px',
        margin: '0 auto',
        padding: '0 20px',
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'center'
      }}>
        <Link to="/" style={{ 
          color: '#2c3e50', 
          textDecoration: 'none', 
          fontSize: '24px', 
          fontWeight: '800',
          letterSpacing: '-0.5px'
        }}>
          PARKSEVA
        </Link>

        <div style={{ display: 'flex', gap: '30px', alignItems: 'center' }}>
          <Link to="/" style={{ 
            color: '#333', 
            textDecoration: 'none',
            fontWeight: '600',
            fontSize: '14px',
            textTransform: 'uppercase',
            letterSpacing: '0.5px',
            transition: 'all 0.3s ease'
          }}
          onMouseOver={(e) => {
            e.target.style.color = '#2c5aa0';
          }}
          onMouseOut={(e) => {
            e.target.style.color = '#333';
          }}>
            HOME
          </Link>
          
          {/* Show different navigation based on user role */}
          {isLoggedIn && user?.role === 'owner' ? (
            // Owner Navigation
            <>
              <Link to="/owner-dashboard" style={{
                color: '#333',
                textDecoration: 'none',
                fontWeight: '600',
                fontSize: '14px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                transition: 'all 0.3s ease',
                marginRight: '30px'
              }}
              onMouseOver={(e) => {
                e.target.style.color = '#2c5aa0';
              }}
              onMouseOut={(e) => {
                e.target.style.color = '#333';
              }}>
                MY PARKING BUSINESS
              </Link>

            </>
          ) : (
            // User/Guest Navigation
            <Link to="/search" style={{ 
              color: '#333', 
              textDecoration: 'none',
              fontWeight: '600',
              fontSize: '14px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              transition: 'all 0.3s ease'
            }}
            onMouseOver={(e) => {
              e.target.style.color = '#2c5aa0';
            }}
            onMouseOut={(e) => {
              e.target.style.color = '#333';
            }}>
              FIND PARKING
            </Link>
          )}
          
          {isLoggedIn ? (
            <>
              {user?.role !== 'owner' && (
                <Link to="/dashboard" style={{ 
                  color: '#333', 
                  textDecoration: 'none',
                  fontWeight: '600',
                  fontSize: '14px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.color = '#2c5aa0';
                }}
                onMouseOut={(e) => {
                  e.target.style.color = '#333';
                }}>
                  MY BOOKINGS
                </Link>
              )}

              {/* Profile Link */}
              <Link to={user?.role === 'owner' ? '/owner-profile' : '/profile'} style={{
                color: '#333',
                textDecoration: 'none',
                fontWeight: '600',
                fontSize: '14px',
                textTransform: 'uppercase',
                letterSpacing: '0.5px',
                transition: 'all 0.3s ease'
              }}
              onMouseOver={(e) => {
                e.target.style.color = '#2c5aa0';
              }}
              onMouseOut={(e) => {
                e.target.style.color = '#333';
              }}>
                👤 PROFILE
              </Link>

              <div style={{
                color: '#666',
                fontSize: '14px',
                background: '#f8f9fa',
                padding: '8px 15px',
                borderRadius: '20px',
                border: '1px solid #e9ecef'
              }}>
                {user?.name} ({user?.role})
              </div>
              <button 
                onClick={handleLogout}
                style={{
                  background: '#e74c3c',
                  border: 'none',
                  color: 'white',
                  padding: '10px 20px',
                  borderRadius: '5px',
                  cursor: 'pointer',
                  fontWeight: '600',
                  fontSize: '12px',
                  textTransform: 'uppercase',
                  letterSpacing: '0.5px',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.background = '#c0392b';
                }}
                onMouseOut={(e) => {
                  e.target.style.background = '#e74c3c';
                }}
              >
                LOGOUT
              </button>
            </>
          ) : (
            <Link to="/auth" style={{ 
              background: '#2c5aa0',
              color: 'white', 
              textDecoration: 'none',
              fontWeight: '600',
              fontSize: '12px',
              textTransform: 'uppercase',
              letterSpacing: '0.5px',
              padding: '12px 25px',
              borderRadius: '5px',
              transition: 'all 0.3s ease'
            }}
            onMouseOver={(e) => {
              e.target.style.background = '#1e3c72';
            }}
            onMouseOut={(e) => {
              e.target.style.background = '#2c5aa0';
            }}>
              LOGIN
            </Link>
          )}
        </div>
      </div>
    </nav>
  );
}

function App() {
  return (
    <Router>
      <div style={{ minHeight: '100vh', background: '#f8f9fa' }}>
        <Navigation />
        
        <Routes>
          <Route path="/" element={<HomePage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/auth" element={<AuthPage />} />
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/my-bookings" element={<MyBookingsPage />} />
          <Route path="/profile" element={<UserProfile />} />
          <Route path="/owner-dashboard" element={<OwnerDashboard />} />
          <Route path="/owner-profile" element={<OwnerProfile />} />
          <Route path="/booking/:id" element={<BookingDetailPage />} />
          <Route path="/test" element={<ApiTest />} />
          <Route path="/location-test" element={<LocationPickerTest />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;