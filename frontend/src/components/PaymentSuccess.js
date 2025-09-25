import React from 'react';

function PaymentSuccess({ payment, booking, onContinue }) {
  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const formatDate = (date) => {
    return new Date(date).toLocaleDateString('en-IN', {
      year: 'numeric',
      month: 'long',
      day: 'numeric',
      hour: '2-digit',
      minute: '2-digit'
    });
  };

  return (
    <div style={{
      background: 'white',
      borderRadius: '12px',
      padding: '40px',
      boxShadow: '0 4px 20px rgba(0,0,0,0.1)',
      maxWidth: '600px',
      margin: '0 auto',
      textAlign: 'center'
    }}>
      {/* Success Icon */}
      <div style={{
        width: '80px',
        height: '80px',
        background: 'linear-gradient(135deg, #27ae60 0%, #2ecc71 100%)',
        borderRadius: '50%',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        margin: '0 auto 30px auto',
        fontSize: '40px'
      }}>
        ✅
      </div>

      {/* Success Message */}
      <h1 style={{
        color: '#27ae60',
        margin: '0 0 10px 0',
        fontSize: '28px',
        fontWeight: '700'
      }}>
        Payment Successful!
      </h1>

      <p style={{
        color: '#7f8c8d',
        margin: '0 0 30px 0',
        fontSize: '16px'
      }}>
        Your booking has been confirmed and payment processed successfully.
      </p>

      {/* Payment Details */}
      <div style={{
        background: '#f8f9fa',
        borderRadius: '8px',
        padding: '25px',
        marginBottom: '30px',
        textAlign: 'left'
      }}>
        <h3 style={{
          color: '#2c3e50',
          margin: '0 0 20px 0',
          fontSize: '18px',
          fontWeight: '600'
        }}>
          Payment Details
        </h3>

        <div style={{
          display: 'grid',
          gap: '15px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span style={{ color: '#7f8c8d' }}>Payment ID:</span>
            <span style={{ fontWeight: '600', color: '#2c3e50' }}>
              {payment.id.substring(0, 8)}...
            </span>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span style={{ color: '#7f8c8d' }}>Amount Paid:</span>
            <span style={{ fontWeight: '600', color: '#27ae60', fontSize: '18px' }}>
              {formatAmount(payment.amount.totalAmount)}
            </span>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span style={{ color: '#7f8c8d' }}>Payment Method:</span>
            <span style={{ fontWeight: '600', color: '#2c3e50', textTransform: 'capitalize' }}>
              {payment.method || 'Online'}
            </span>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span style={{ color: '#7f8c8d' }}>Transaction Time:</span>
            <span style={{ fontWeight: '600', color: '#2c3e50' }}>
              {formatDate(payment.completedAt)}
            </span>
          </div>

          {payment.receipt?.number && (
            <div style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center'
            }}>
              <span style={{ color: '#7f8c8d' }}>Receipt Number:</span>
              <span style={{ fontWeight: '600', color: '#2c3e50' }}>
                {payment.receipt.number}
              </span>
            </div>
          )}
        </div>
      </div>

      {/* Booking Details */}
      <div style={{
        background: '#e8f5e8',
        borderRadius: '8px',
        padding: '25px',
        marginBottom: '30px',
        textAlign: 'left'
      }}>
        <h3 style={{
          color: '#27ae60',
          margin: '0 0 20px 0',
          fontSize: '18px',
          fontWeight: '600'
        }}>
          Booking Confirmed
        </h3>

        <div style={{
          display: 'grid',
          gap: '15px'
        }}>
          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span style={{ color: '#7f8c8d' }}>Booking ID:</span>
            <span style={{ fontWeight: '600', color: '#27ae60' }}>
              {booking.bookingId}
            </span>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span style={{ color: '#7f8c8d' }}>Status:</span>
            <span style={{
              background: '#27ae60',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '15px',
              fontSize: '12px',
              fontWeight: '600',
              textTransform: 'uppercase'
            }}>
              {booking.status}
            </span>
          </div>

          <div style={{
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'center'
          }}>
            <span style={{ color: '#7f8c8d' }}>Payment Status:</span>
            <span style={{
              background: '#2ecc71',
              color: 'white',
              padding: '4px 12px',
              borderRadius: '15px',
              fontSize: '12px',
              fontWeight: '600',
              textTransform: 'uppercase'
            }}>
              {booking.paymentStatus}
            </span>
          </div>
        </div>
      </div>

      {/* Action Buttons */}
      <div style={{
        display: 'flex',
        gap: '15px',
        justifyContent: 'center',
        flexWrap: 'wrap'
      }}>
        <button
          onClick={() => window.print()}
          style={{
            background: 'transparent',
            color: '#2c5aa0',
            border: '2px solid #2c5aa0',
            padding: '12px 24px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          🖨️ Print Receipt
        </button>

        <button
          onClick={onContinue}
          style={{
            background: 'linear-gradient(135deg, #2c5aa0 0%, #1e3c72 100%)',
            color: 'white',
            border: 'none',
            padding: '12px 24px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          📋 View Bookings
        </button>
      </div>

      {/* Support Note */}
      <div style={{
        marginTop: '30px',
        padding: '20px',
        background: '#fff3e0',
        borderRadius: '8px',
        fontSize: '14px',
        color: '#e65100'
      }}>
        <strong>📞 Need Help?</strong>
        <br />
        Contact our support team at support@parkseva.com or call +91-XXXXXXXXXX
      </div>

      {/* Security Badge */}
      <div style={{
        marginTop: '20px',
        fontSize: '12px',
        color: '#95a5a6',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '5px'
      }}>
        🔒 Secured by Razorpay • PCI DSS Compliant
      </div>
    </div>
  );
}

export default PaymentSuccess;