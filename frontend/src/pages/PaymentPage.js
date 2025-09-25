import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { bookingAPI } from '../services/api';
import PaymentGateway from '../components/PaymentGateway';
import PaymentSuccess from '../components/PaymentSuccess';

function PaymentPage() {
  const { bookingId } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [paymentStage, setPaymentStage] = useState('payment'); // 'payment', 'success', 'failed'
  const [paymentResult, setPaymentResult] = useState(null);

  useEffect(() => {
    if (bookingId) {
      loadBooking();
    }
  }, [bookingId]);

  const loadBooking = async () => {
    try {
      setLoading(true);
      setError('');

      const response = await bookingAPI.getBookingById(bookingId);

      if (response.data.success) {
        const bookingData = response.data.data.booking;

        // Check if booking can be paid
        if (bookingData.paymentStatus === 'paid') {
          setError('This booking has already been paid for.');
          return;
        }

        if (bookingData.status === 'cancelled') {
          setError('Cannot pay for a cancelled booking.');
          return;
        }

        setBooking(bookingData);
      } else {
        setError(response.data.message || 'Failed to load booking');
      }

    } catch (error) {
      console.error('Error loading booking:', error);
      setError('Failed to load booking details');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = (result) => {
    console.log('✅ Payment completed successfully:', result);
    setPaymentResult(result);
    setPaymentStage('success');
  };

  const handlePaymentFailure = (error) => {
    console.error('❌ Payment failed:', error);
    setError(`Payment failed: ${error.error || 'Unknown error'}`);
    setPaymentStage('failed');
  };

  const handlePaymentCancel = () => {
    console.log('ℹ️ Payment cancelled');
    navigate('/my-bookings');
  };

  const handleContinue = () => {
    navigate('/my-bookings');
  };

  const goBackToBookings = () => {
    navigate('/my-bookings');
  };

  const retryPayment = () => {
    setError('');
    setPaymentStage('payment');
  };

  if (loading) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#f8f9fa',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '40px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          textAlign: 'center'
        }}>
          <div style={{
            width: '50px',
            height: '50px',
            border: '4px solid #e9ecef',
            borderTop: '4px solid #2c5aa0',
            borderRadius: '50%',
            animation: 'spin 1s linear infinite',
            margin: '0 auto 20px auto'
          }}></div>
          <h3 style={{ color: '#2c3e50', margin: '0 0 10px 0' }}>Loading Booking Details</h3>
          <p style={{ color: '#7f8c8d', margin: 0 }}>Please wait...</p>
        </div>
      </div>
    );
  }

  if (error && !booking) {
    return (
      <div style={{
        minHeight: '100vh',
        background: '#f8f9fa',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '20px'
      }}>
        <div style={{
          background: 'white',
          borderRadius: '12px',
          padding: '40px',
          boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
          textAlign: 'center',
          maxWidth: '500px'
        }}>
          <div style={{
            width: '80px',
            height: '80px',
            background: '#e74c3c',
            borderRadius: '50%',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            margin: '0 auto 20px auto',
            fontSize: '40px'
          }}>
            ❌
          </div>
          <h2 style={{ color: '#e74c3c', margin: '0 0 15px 0' }}>Error</h2>
          <p style={{ color: '#7f8c8d', margin: '0 0 30px 0' }}>{error}</p>
          <button
            onClick={goBackToBookings}
            style={{
              background: '#2c5aa0',
              color: 'white',
              border: 'none',
              padding: '12px 24px',
              borderRadius: '8px',
              fontSize: '14px',
              fontWeight: '600',
              cursor: 'pointer'
            }}
          >
            Go Back to Bookings
          </button>
        </div>
      </div>
    );
  }

  return (
    <div style={{
      minHeight: '100vh',
      background: '#f8f9fa',
      padding: '20px'
    }}>
      <div style={{
        maxWidth: '800px',
        margin: '0 auto'
      }}>

        {/* Header */}
        <div style={{
          textAlign: 'center',
          marginBottom: '30px'
        }}>
          <h1 style={{
            color: '#2c3e50',
            margin: '0 0 10px 0',
            fontSize: '32px',
            fontWeight: '700'
          }}>
            {paymentStage === 'success' ? 'Payment Complete' : 'Payment Gateway'}
          </h1>
          <p style={{
            color: '#7f8c8d',
            margin: 0,
            fontSize: '16px'
          }}>
            {paymentStage === 'success'
              ? 'Your booking has been confirmed successfully'
              : 'Complete your booking payment securely'
            }
          </p>
        </div>

        {/* Progress Indicator */}
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          marginBottom: '40px',
          gap: '10px'
        }}>
          <div style={{
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            background: '#2ecc71',
            color: 'white',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            fontWeight: '600'
          }}>
            1
          </div>
          <div style={{
            width: '50px',
            height: '2px',
            background: paymentStage === 'success' ? '#2ecc71' : '#e9ecef'
          }}></div>
          <div style={{
            width: '30px',
            height: '30px',
            borderRadius: '50%',
            background: paymentStage === 'success' ? '#2ecc71' : '#e9ecef',
            color: paymentStage === 'success' ? 'white' : '#7f8c8d',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '12px',
            fontWeight: '600'
          }}>
            2
          </div>
        </div>

        {/* Content based on payment stage */}
        {paymentStage === 'payment' && booking && (
          <PaymentGateway
            booking={booking}
            onSuccess={handlePaymentSuccess}
            onFailure={handlePaymentFailure}
            onCancel={handlePaymentCancel}
          />
        )}

        {paymentStage === 'success' && paymentResult && (
          <PaymentSuccess
            payment={paymentResult.payment}
            booking={paymentResult.booking}
            onContinue={handleContinue}
          />
        )}

        {paymentStage === 'failed' && (
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '40px',
            boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
            textAlign: 'center'
          }}>
            <div style={{
              width: '80px',
              height: '80px',
              background: '#e74c3c',
              borderRadius: '50%',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              margin: '0 auto 20px auto',
              fontSize: '40px'
            }}>
              ❌
            </div>
            <h2 style={{ color: '#e74c3c', margin: '0 0 15px 0' }}>Payment Failed</h2>
            <p style={{ color: '#7f8c8d', margin: '0 0 30px 0' }}>{error}</p>

            <div style={{
              display: 'flex',
              gap: '15px',
              justifyContent: 'center'
            }}>
              <button
                onClick={retryPayment}
                style={{
                  background: '#2c5aa0',
                  color: 'white',
                  border: 'none',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Retry Payment
              </button>
              <button
                onClick={goBackToBookings}
                style={{
                  background: 'transparent',
                  color: '#7f8c8d',
                  border: '1px solid #e9ecef',
                  padding: '12px 24px',
                  borderRadius: '8px',
                  fontSize: '14px',
                  fontWeight: '600',
                  cursor: 'pointer'
                }}
              >
                Cancel
              </button>
            </div>
          </div>
        )}

        {/* Back Button */}
        {paymentStage === 'payment' && (
          <div style={{
            textAlign: 'center',
            marginTop: '30px'
          }}>
            <button
              onClick={goBackToBookings}
              style={{
                background: 'transparent',
                color: '#7f8c8d',
                border: 'none',
                fontSize: '14px',
                cursor: 'pointer',
                textDecoration: 'underline'
              }}
            >
              ← Back to My Bookings
            </button>
          </div>
        )}
      </div>

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}

export default PaymentPage;