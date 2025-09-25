// src/pages/HomePage.js
import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';

function HomePage() {
  const [user, setUser] = useState(null);

  useEffect(() => {
    const userData = localStorage.getItem('user');
    if (userData) {
      setUser(JSON.parse(userData));
    }
  }, []);

  return (
    <div style={{
      minHeight: '100vh',
      background: 'linear-gradient(rgba(0,0,0,0.6), rgba(0,0,0,0.4)), url("data:image/svg+xml,%3Csvg xmlns=\'http://www.w3.org/2000/svg\' width=\'60\' height=\'60\' viewBox=\'0 0 60 60\'%3E%3Cg fill-rule=\'evenodd\'%3E%3Cg fill=\'%23ffffff\' fill-opacity=\'0.03\'%3E%3Cpath d=\'M36 34v-4h-2v4h-4v2h4v4h2v-4h4v-2h-4zm0-30V0h-2v4h-4v2h4v4h2V6h4V4h-4zM6 34v-4H4v4H0v2h4v4h2v-4h4v-2H6zM6 4V0H4v4H0v2h4v4h2V6h4V4H6z\'/%3E%3C/g%3E%3C/g%3E%3C/svg%3E")',
      backgroundSize: 'cover, 60px 60px',
      color: 'white',
      overflow: 'hidden',
      position: 'relative'
    }}>
      
      {/* Hero Section */}
      <div style={{
        position: 'relative',
        zIndex: 10,
        padding: '100px 20px 60px 20px',
        textAlign: 'center'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          
          {/* Main Heading */}
          <h1 style={{
            fontSize: 'clamp(3rem, 8vw, 5.5rem)',
            fontWeight: '800',
            marginBottom: '20px',
            color: '#ffffff',
            textShadow: '0 4px 20px rgba(0,0,0,0.5)',
            letterSpacing: '-0.02em'
          }}>
            BOOK YOUR PARKING SPACE
          </h1>
          
          <p style={{
            fontSize: 'clamp(1.1rem, 2.5vw, 1.4rem)',
            marginBottom: '40px',
            color: 'rgba(255,255,255,0.9)',
            maxWidth: '600px',
            margin: '0 auto 40px auto',
            fontWeight: '400'
          }}>
            Choose location, date, time and parking spot! 
            Safe, verified parking for events, festivals, and daily needs.
          </p>

          {/* Quick Search Form - Only for users/guests */}
          {(!user || user.role !== 'owner') && (
            <div style={{
              background: 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(10px)',
              borderRadius: '15px',
              padding: '40px 30px',
              maxWidth: '900px',
              margin: '0 auto 40px auto',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)'
            }}>
              <div style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
                gap: '20px',
                marginBottom: '30px'
              }}>
                
                {/* Location Input */}
                <div>
                  <label style={{ 
                    display: 'block', 
                    color: '#333', 
                    fontWeight: '600', 
                    marginBottom: '8px',
                    fontSize: '14px'
                  }}>
                    Location
                  </label>
                  <input
                    type="text"
                    placeholder="Enter city or area"
                    style={{
                      width: '100%',
                      padding: '15px',
                      border: '2px solid #e1e5e9',
                      borderRadius: '10px',
                      fontSize: '16px',
                      outline: 'none',
                      transition: 'all 0.3s ease',
                      backgroundColor: '#ffffff',
                      color: '#333333'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#2c5aa0'}
                    onBlur={(e) => e.target.style.borderColor = '#e1e5e9'}
                  />
                </div>

                {/* Entry Date */}
                <div>
                  <label style={{ 
                    display: 'block', 
                    color: '#333', 
                    fontWeight: '600', 
                    marginBottom: '8px',
                    fontSize: '14px'
                  }}>
                    Entry date & time
                  </label>
                  <input
                    type="datetime-local"
                    style={{
                      width: '100%',
                      padding: '15px',
                      border: '2px solid #e1e5e9',
                      borderRadius: '10px',
                      fontSize: '16px',
                      outline: 'none',
                      transition: 'all 0.3s ease',
                      backgroundColor: '#ffffff',
                      color: '#333333'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#2c5aa0'}
                    onBlur={(e) => e.target.style.borderColor = '#e1e5e9'}
                  />
                </div>

                {/* Exit Date */}
                <div>
                  <label style={{ 
                    display: 'block', 
                    color: '#333', 
                    fontWeight: '600', 
                    marginBottom: '8px',
                    fontSize: '14px'
                  }}>
                    Exit date & time
                  </label>
                  <input
                    type="datetime-local"
                    style={{
                      width: '100%',
                      padding: '15px',
                      border: '2px solid #e1e5e9',
                      borderRadius: '10px',
                      fontSize: '16px',
                      outline: 'none',
                      transition: 'all 0.3s ease',
                      backgroundColor: '#ffffff',
                      color: '#333333'
                    }}
                    onFocus={(e) => e.target.style.borderColor = '#2c5aa0'}
                    onBlur={(e) => e.target.style.borderColor = '#e1e5e9'}
                  />
                </div>
              </div>

              {/* Search Button */}
              <Link
                to="/search"
                style={{
                  display: 'inline-block',
                  background: 'linear-gradient(135deg, #56ab2f 0%, #a8e6cf 100%)',
                  color: 'white',
                  padding: '18px 60px',
                  borderRadius: '50px',
                  textDecoration: 'none',
                  fontSize: '18px',
                  fontWeight: '700',
                  boxShadow: '0 8px 25px rgba(86, 171, 47, 0.3)',
                  transition: 'all 0.3s ease',
                  border: 'none',
                  cursor: 'pointer'
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-3px)';
                  e.target.style.boxShadow = '0 12px 35px rgba(86, 171, 47, 0.4)';
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 8px 25px rgba(86, 171, 47, 0.3)';
                }}
              >
                CHOOSE YOUR SPACE
              </Link>
            </div>
          )}

          {/* Owner Welcome Message */}
          {user && user.role === 'owner' && (
            <div style={{
              background: 'rgba(255,255,255,0.95)',
              backdropFilter: 'blur(10px)',
              borderRadius: '15px',
              padding: '40px 30px',
              maxWidth: '900px',
              margin: '0 auto 40px auto',
              boxShadow: '0 20px 40px rgba(0,0,0,0.2)',
              textAlign: 'center'
            }}>
              <h3 style={{ color: '#2c3e50', marginBottom: '15px', fontSize: '24px' }}>
                Welcome back, {user.name}!
              </h3>
              <p style={{ color: '#666', marginBottom: '25px', fontSize: '16px' }}>
                Manage your parking business, view earnings, and handle customer bookings.
              </p>
              <Link
                to="/owner-dashboard"
                style={{
                  display: 'inline-block',
                  background: 'linear-gradient(135deg, #2c5aa0 0%, #1e3c72 100%)',
                  color: 'white',
                  padding: '18px 60px',
                  borderRadius: '50px',
                  textDecoration: 'none',
                  fontSize: '18px',
                  fontWeight: '700',
                  boxShadow: '0 8px 25px rgba(44, 90, 160, 0.3)',
                  transition: 'all 0.3s ease'
                }}
                onMouseOver={(e) => {
                  e.target.style.transform = 'translateY(-3px)';
                  e.target.style.boxShadow = '0 12px 35px rgba(44, 90, 160, 0.4)';
                }}
                onMouseOut={(e) => {
                  e.target.style.transform = 'translateY(0)';
                  e.target.style.boxShadow = '0 8px 25px rgba(44, 90, 160, 0.3)';
                }}
              >
                GO TO MY DASHBOARD
              </Link>
            </div>
          )}

          {/* Quick Stats */}
          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
            gap: '30px',
            maxWidth: '800px',
            margin: '0 auto'
          }}>
            <div style={{ textAlign: 'center' }}>
              <div style={{ 
                fontSize: '3rem', 
                fontWeight: '800', 
                color: '#56ab2f',
                textShadow: '0 2px 10px rgba(0,0,0,0.3)'
              }}>1000+</div>
              <div style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.9)' }}>Verified Spots</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ 
                fontSize: '3rem', 
                fontWeight: '800', 
                color: '#2c5aa0',
                textShadow: '0 2px 10px rgba(0,0,0,0.3)'
              }}>50+</div>
              <div style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.9)' }}>Cities</div>
            </div>
            <div style={{ textAlign: 'center' }}>
              <div style={{ 
                fontSize: '3rem', 
                fontWeight: '800', 
                color: '#e74c3c',
                textShadow: '0 2px 10px rgba(0,0,0,0.3)'
              }}>24/7</div>
              <div style={{ fontSize: '1.1rem', color: 'rgba(255,255,255,0.9)' }}>Support</div>
            </div>
          </div>
        </div>
      </div>

      {/* Services Section */}
      <div style={{
        background: 'rgba(255,255,255,0.98)',
        padding: '80px 20px',
        color: '#333'
      }}>
        <div style={{ maxWidth: '1200px', margin: '0 auto' }}>
          <h2 style={{
            fontSize: 'clamp(2rem, 5vw, 3rem)',
            fontWeight: '700',
            textAlign: 'center',
            marginBottom: '60px',
            color: '#2c3e50'
          }}>
            ABOUT OUR SERVICES
          </h2>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(350px, 1fr))',
            gap: '40px'
          }}>
            {/* Service 1 */}
            <div style={{
              background: '#ffffff',
              borderRadius: '15px',
              padding: '40px 30px',
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
              border: '1px solid #f0f0f0',
              transition: 'all 0.3s ease'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 15px 40px rgba(0,0,0,0.15)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.1)';
            }}>
              <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🚗</div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#2c5aa0', marginBottom: '15px' }}>
                Smart Parking Discovery
              </h3>
              <p style={{ lineHeight: '1.7', color: '#666' }}>
                Advanced search system to find the perfect parking spot based on your location, 
                budget, and vehicle type. Real-time availability updates.
              </p>
            </div>

            {/* Service 2 */}
            <div style={{
              background: '#ffffff',
              borderRadius: '15px',
              padding: '40px 30px',
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
              border: '1px solid #f0f0f0',
              transition: 'all 0.3s ease'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 15px 40px rgba(0,0,0,0.15)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.1)';
            }}>
              <div style={{ fontSize: '4rem', marginBottom: '20px' }}>📱</div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#56ab2f', marginBottom: '15px' }}>
                Easy Booking System
              </h3>
              <p style={{ lineHeight: '1.7', color: '#666' }}>
                Book parking spots instantly with our user-friendly interface. 
                Secure payments, instant confirmations, and digital receipts.
              </p>
            </div>

            {/* Service 3 */}
            <div style={{
              background: '#ffffff',
              borderRadius: '15px',
              padding: '40px 30px',
              textAlign: 'center',
              boxShadow: '0 10px 30px rgba(0,0,0,0.1)',
              border: '1px solid #f0f0f0',
              transition: 'all 0.3s ease'
            }}
            onMouseOver={(e) => {
              e.currentTarget.style.transform = 'translateY(-5px)';
              e.currentTarget.style.boxShadow = '0 15px 40px rgba(0,0,0,0.15)';
            }}
            onMouseOut={(e) => {
              e.currentTarget.style.transform = 'translateY(0)';
              e.currentTarget.style.boxShadow = '0 10px 30px rgba(0,0,0,0.1)';
            }}>
              <div style={{ fontSize: '4rem', marginBottom: '20px' }}>🏢</div>
              <h3 style={{ fontSize: '1.5rem', fontWeight: '700', color: '#e74c3c', marginBottom: '15px' }}>
                For Parking Owners
              </h3>
              <p style={{ lineHeight: '1.7', color: '#666' }}>
                List your parking spaces and start earning. Upload photos, set prices, 
                manage bookings, and track your earnings with our owner dashboard.
              </p>
            </div>
          </div>

          {/* CTA for Owners */}
          <div style={{ textAlign: 'center', marginTop: '60px' }}>
            <h3 style={{ fontSize: '2rem', fontWeight: '700', marginBottom: '20px', color: '#2c3e50' }}>
              Own a Parking Space?
            </h3>
            <p style={{ fontSize: '1.2rem', marginBottom: '30px', color: '#666', maxWidth: '600px', margin: '0 auto 30px auto' }}>
              Join our network of parking providers and start earning money from your unused space.
            </p>
            <Link
              to="/auth"
              style={{
                display: 'inline-block',
                background: 'linear-gradient(135deg, #2c5aa0 0%, #1e3c72 100%)',
                color: 'white',
                padding: '15px 40px',
                borderRadius: '50px',
                textDecoration: 'none',
                fontSize: '16px',
                fontWeight: '700',
                boxShadow: '0 8px 25px rgba(44, 90, 160, 0.3)',
                transition: 'all 0.3s ease'
              }}
              onMouseOver={(e) => {
                e.target.style.transform = 'translateY(-3px)';
                e.target.style.boxShadow = '0 12px 35px rgba(44, 90, 160, 0.4)';
              }}
              onMouseOut={(e) => {
                e.target.style.transform = 'translateY(0)';
                e.target.style.boxShadow = '0 8px 25px rgba(44, 90, 160, 0.3)';
              }}
            >
              BECOME A PARKING PROVIDER
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}

export default HomePage;