import React, { useState, useEffect } from 'react';
import { paymentAPI } from '../services/api';
import QRPaymentScanner from './QRPaymentScanner';
import ScreenshotPayment from './ScreenshotPayment';

function PaymentGateway({ booking, onSuccess, onCancel, onFailure }) {
  const [loading, setLoading] = useState(false);
  const [paymentData, setPaymentData] = useState(null);
  const [error, setError] = useState('');
  const [showQRScanner, setShowQRScanner] = useState(false);
  const [scannedAmount, setScannedAmount] = useState(null);
  const [showScreenshotPayment, setShowScreenshotPayment] = useState(false);

  // Load Razorpay script
  useEffect(() => {
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.async = true;
    document.body.appendChild(script);

    return () => {
      document.body.removeChild(script);
    };
  }, []);

  const initializePayment = async () => {
    try {
      setLoading(true);
      setError('');

      const bookingId = booking.id || booking._id;
      console.log('🔄 Initializing payment for booking:', bookingId);

      // Create payment order
      const response = await paymentAPI.createOrder(bookingId);

      if (!response.data.success) {
        throw new Error(response.data.message || 'Failed to create payment order');
      }

      const { payment, razorpay, user } = response.data.data;
      setPaymentData(response.data.data);

      console.log('✅ Payment order created:', {
        orderId: razorpay.orderId,
        amount: razorpay.amount
      });

      // Configure Razorpay options
      const options = {
        key: razorpay.key || 'rzp_test_key_placeholder',
        amount: razorpay.amount, // Amount in paise
        currency: razorpay.currency,
        name: 'ParkSeva',
        description: `Payment for Booking ${booking.bookingId}`,
        image: '/logo192.png', // Your app logo
        order_id: razorpay.orderId,

        // Prefill customer details
        prefill: {
          name: user.name,
          email: user.email,
          contact: user.contact
        },

        // Theme configuration
        theme: {
          color: '#2c5aa0'
        },

        // Payment methods
        method: {
          netbanking: true,
          card: true,
          wallet: true,
          upi: true,
          paylater: false
        },

        // Handler for successful payment
        handler: async function (response) {
          console.log('💳 Payment successful:', response);
          await handlePaymentSuccess(response);
        },

        // Modal configuration
        modal: {
          ondismiss: function() {
            console.log('❌ Payment modal dismissed');
            handlePaymentCancel();
          }
        },

        // Notes
        notes: {
          booking_id: booking.bookingId,
          parking_spot: booking.parkingSpot || 'N/A'
        }
      };

      // Open Razorpay checkout
      const razorpayInstance = new window.Razorpay(options);

      razorpayInstance.on('payment.failed', function (response) {
        console.error('❌ Payment failed:', response.error);
        handlePaymentFailure(response.error);
      });

      razorpayInstance.open();

    } catch (error) {
      console.error('❌ Payment initialization error:', error);
      setError(error.message || 'Failed to initialize payment');
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentSuccess = async (response) => {
    try {
      setLoading(true);
      console.log('🔄 Verifying payment:', response.razorpay_payment_id);

      // Verify payment with backend
      const verificationResponse = await paymentAPI.verifyPayment({
        razorpay_order_id: response.razorpay_order_id,
        razorpay_payment_id: response.razorpay_payment_id,
        razorpay_signature: response.razorpay_signature
      });

      if (verificationResponse.data.success) {
        console.log('✅ Payment verified successfully');

        // Call success callback
        if (onSuccess) {
          onSuccess({
            payment: verificationResponse.data.data.payment,
            booking: verificationResponse.data.data.booking
          });
        }
      } else {
        throw new Error(verificationResponse.data.message || 'Payment verification failed');
      }

    } catch (error) {
      console.error('❌ Payment verification error:', error);
      setError('Payment verification failed. Please contact support.');

      if (onFailure) {
        onFailure({
          error: error.message,
          type: 'verification_failed'
        });
      }
    } finally {
      setLoading(false);
    }
  };

  const handlePaymentFailure = async (error) => {
    try {
      console.error('❌ Payment failed:', error);

      // Report failure to backend
      if (paymentData?.razorpay?.orderId) {
        await paymentAPI.handleFailure({
          razorpay_order_id: paymentData.razorpay.orderId,
          error_code: error.code,
          error_description: error.description,
          error_source: error.source
        });
      }

      setError(`Payment failed: ${error.description || error.reason || 'Unknown error'}`);

      if (onFailure) {
        onFailure({
          error: error.description || error.reason,
          code: error.code,
          type: 'payment_failed'
        });
      }

    } catch (err) {
      console.error('❌ Error handling payment failure:', err);
    }
  };

  const handlePaymentCancel = () => {
    console.log('ℹ️ Payment cancelled by user');
    setError('Payment was cancelled');

    if (onCancel) {
      onCancel();
    }
  };

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const handleQRScan = () => {
    setShowQRScanner(true);
    setError('');
  };

  const handleQRAmountDetected = (amount) => {
    console.log('QR amount detected:', amount);
    setScannedAmount(amount);
  };

  const handleQRPaymentInitiated = (amount) => {
    setShowQRScanner(false);
    // Proceed with payment using the scanned amount
    initializePayment();
  };

  const handleQRScannerClose = () => {
    setShowQRScanner(false);
  };

  const handleScreenshotPayment = () => {
    setShowScreenshotPayment(true);
    setError('');
  };

  const handleScreenshotPaymentSuccess = (result) => {
    console.log('✅ Screenshot payment submitted:', result);
    setShowScreenshotPayment(false);

    // Call success callback with screenshot payment result
    if (onSuccess) {
      onSuccess({
        payment: result.payment,
        booking: result.booking,
        message: result.message,
        type: 'screenshot'
      });
    }
  };

  const handleScreenshotPaymentCancel = () => {
    setShowScreenshotPayment(false);
  };

  if (!booking) {
    return (
      <div style={{
        padding: '20px',
        textAlign: 'center',
        color: '#e74c3c'
      }}>
        ❌ No booking data provided
      </div>
    );
  }

  return (
    <div style={{
      background: 'white',
      borderRadius: '12px',
      padding: '30px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
      maxWidth: '500px',
      margin: '0 auto'
    }}>
      {/* Header */}
      <div style={{
        textAlign: 'center',
        marginBottom: '30px'
      }}>
        <h2 style={{
          color: '#2c3e50',
          margin: '0 0 10px 0',
          fontSize: '24px',
          fontWeight: '700'
        }}>
          💳 Complete Payment
        </h2>
        <p style={{
          color: '#7f8c8d',
          margin: 0,
          fontSize: '14px'
        }}>
          Secure payment powered by Razorpay
        </p>
      </div>

      {/* Booking Summary */}
      <div style={{
        background: '#f8f9fa',
        borderRadius: '8px',
        padding: '20px',
        marginBottom: '20px'
      }}>
        <h3 style={{
          color: '#2c3e50',
          margin: '0 0 15px 0',
          fontSize: '16px',
          fontWeight: '600'
        }}>
          Booking Summary
        </h3>

        <div style={{ marginBottom: '10px' }}>
          <strong>Booking ID:</strong> {booking.bookingId}
        </div>

        {booking.parkingSpot && (
          <div style={{ marginBottom: '10px' }}>
            <strong>Parking Spot:</strong> {booking.parkingSpot}
          </div>
        )}

        <div style={{ marginBottom: '10px' }}>
          <strong>Duration:</strong> {new Date(booking.startDate).toLocaleDateString()} to {new Date(booking.endDate).toLocaleDateString()}
        </div>

        <div style={{
          borderTop: '1px solid #e9ecef',
          paddingTop: '15px',
          marginTop: '15px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            fontSize: '18px',
            fontWeight: '700',
            color: '#2c3e50'
          }}>
            <span>Total Amount:</span>
            <span>{formatAmount(booking.pricing?.totalAmount || 0)}</span>
          </div>
        </div>
      </div>

      {/* Error Message */}
      {error && (
        <div style={{
          background: '#f8d7da',
          color: '#721c24',
          padding: '15px',
          borderRadius: '8px',
          marginBottom: '20px',
          fontSize: '14px'
        }}>
          {error}
        </div>
      )}

      {/* Scanned Amount Display */}
      {scannedAmount && (
        <div style={{
          backgroundColor: '#e8f5e8',
          border: '1px solid #c3e6cb',
          borderRadius: '8px',
          padding: '15px',
          marginBottom: '15px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '14px', color: '#155724', marginBottom: '5px' }}>
            Amount from QR Code:
          </div>
          <div style={{ fontSize: '18px', fontWeight: 'bold', color: '#155724' }}>
            {formatAmount(scannedAmount)}
          </div>
        </div>
      )}

      {/* Payment Options */}
      <div style={{
        display: 'grid',
        gridTemplateColumns: '1fr 1fr',
        gap: '10px',
        marginBottom: '15px'
      }}>
        {/* QR Scan Button */}
        <button
          onClick={handleQRScan}
          disabled={loading}
          style={{
            background: '#6f42c1',
            color: 'white',
            border: 'none',
            padding: '12px 10px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px'
          }}
        >
          📱 Scan QR
        </button>

        {/* Screenshot Payment Button */}
        <button
          onClick={handleScreenshotPayment}
          disabled={loading}
          style={{
            background: '#17a2b8',
            color: 'white',
            border: 'none',
            padding: '12px 10px',
            borderRadius: '8px',
            fontSize: '13px',
            fontWeight: '600',
            cursor: loading ? 'not-allowed' : 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '5px'
          }}
        >
          📸 Screenshot
        </button>
      </div>

      {/* Payment Button */}
      <button
        onClick={initializePayment}
        disabled={loading}
        style={{
          width: '100%',
          background: loading ? '#95a5a6' : 'linear-gradient(135deg, #2c5aa0 0%, #1e3c72 100%)',
          color: 'white',
          border: 'none',
          padding: '15px 20px',
          borderRadius: '8px',
          fontSize: '16px',
          fontWeight: '600',
          cursor: loading ? 'not-allowed' : 'pointer',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          gap: '10px',
          marginBottom: '15px'
        }}
      >
        {loading ? (
          <>
            <div style={{
              width: '20px',
              height: '20px',
              border: '2px solid transparent',
              borderTop: '2px solid white',
              borderRadius: '50%',
              animation: 'spin 1s linear infinite'
            }}></div>
            Processing...
          </>
        ) : (
          <>
            💳 Pay {formatAmount(scannedAmount || booking.pricing?.totalAmount || 0)}
          </>
        )}
      </button>

      {/* Cancel Button */}
      <button
        onClick={onCancel}
        disabled={loading}
        style={{
          width: '100%',
          background: 'transparent',
          color: '#7f8c8d',
          border: '1px solid #e9ecef',
          padding: '12px 20px',
          borderRadius: '8px',
          fontSize: '14px',
          fontWeight: '500',
          cursor: loading ? 'not-allowed' : 'pointer'
        }}
      >
        Cancel Payment
      </button>

      {/* Security Note */}
      <div style={{
        textAlign: 'center',
        marginTop: '20px',
        fontSize: '12px',
        color: '#95a5a6'
      }}>
        🔒 Your payment information is secured with 256-bit SSL encryption
      </div>

      <style jsx>{`
        @keyframes spin {
          0% { transform: rotate(0deg); }
          100% { transform: rotate(360deg); }
        }
      `}</style>

      {/* QR Payment Scanner Modal */}
      {showQRScanner && (
        <QRPaymentScanner
          booking={booking}
          onAmountDetected={handleQRAmountDetected}
          onClose={handleQRScannerClose}
          onPaymentInitiated={handleQRPaymentInitiated}
        />
      )}

      {/* Screenshot Payment Modal */}
      {showScreenshotPayment && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          zIndex: 1001,
          padding: '20px'
        }}>
          <ScreenshotPayment
            booking={booking}
            onSuccess={handleScreenshotPaymentSuccess}
            onCancel={handleScreenshotPaymentCancel}
          />
        </div>
      )}
    </div>
  );
}

export default PaymentGateway;