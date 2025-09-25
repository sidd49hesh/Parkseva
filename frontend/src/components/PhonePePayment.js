// src/components/PhonePePayment.js
import React, { useState, useEffect } from 'react';

function PhonePePayment({ booking, parkingSpot, onSuccess, onCancel, onFailure }) {
  const [paymentStep, setPaymentStep] = useState('method'); // method, qr, manual, verify
  const [selectedMethod, setSelectedMethod] = useState('');
  const [paymentProof, setPaymentProof] = useState(null);
  const [transactionId, setTransactionId] = useState('');
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    console.log('PhonePePayment received parkingSpot:', parkingSpot);
    console.log('PaymentDetails:', parkingSpot?.paymentDetails);

    // Auto-select preferred payment method from parking spot
    if (parkingSpot?.paymentDetails?.preferredMethod) {
      setSelectedMethod(parkingSpot.paymentDetails.preferredMethod);
    } else {
      // If no preferred method, default to the first available method
      const paymentDetails = parkingSpot?.paymentDetails;
      if (paymentDetails?.phonepeNumber) {
        setSelectedMethod('phonepe');
      } else if (paymentDetails?.upiId) {
        setSelectedMethod('upi');
      } else if (paymentDetails?.qrCodeImage?.url) {
        setSelectedMethod('qr_code');
      }
    }
  }, [parkingSpot]);

  const formatAmount = (amount) => {
    return new Intl.NumberFormat('en-IN', {
      style: 'currency',
      currency: 'INR'
    }).format(amount);
  };

  const calculateAmounts = () => {
    const baseAmount = booking.pricing?.totalAmount || 0;
    const adminCommission = Math.round(baseAmount * 0.15); // 15% to admin
    const ownerAmount = baseAmount - adminCommission;

    return {
      total: baseAmount,
      owner: ownerAmount,
      admin: adminCommission
    };
  };

  const amounts = calculateAmounts();

  const handleMethodSelect = (method) => {
    setSelectedMethod(method);
    setPaymentStep('payment');
  };

  const handlePaymentProofUpload = (event) => {
    const file = event.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setPaymentProof(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const handlePaymentSubmit = async () => {
    if (!transactionId.trim()) {
      alert('Please enter transaction ID');
      return;
    }

    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!token) {
        throw new Error('Authentication token not found');
      }

      const response = await fetch(`http://localhost:3001/api/bookings/${booking._id}/confirm-payment`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({
          transactionId: transactionId.trim(),
          paymentMethod: selectedMethod,
          paymentProof: paymentProof
        })
      });

      const data = await response.json();

      if (response.ok) {
        const paymentData = {
          transactionId: transactionId.trim(),
          method: selectedMethod,
          amount: amounts.total,
          ownerAmount: amounts.owner,
          adminCommission: amounts.admin,
          paymentProof: paymentProof,
          timestamp: new Date().toISOString()
        };

        onSuccess({
          payment: paymentData,
          booking: { ...booking, status: 'confirmed', payment: { ...booking.payment, status: 'paid' } }
        });
      } else {
        throw new Error(data.message || 'Payment confirmation failed');
      }
    } catch (error) {
      console.error('Payment confirmation error:', error);
      onFailure({ error: error.message || 'Payment submission failed' });
    } finally {
      setLoading(false);
    }
  };

  const renderPaymentMethods = () => (
    <div style={{ textAlign: 'center' }}>
      <h3 style={{ color: '#2c3e50', marginBottom: '20px' }}>Choose Payment Method</h3>

      <div style={{ display: 'grid', gap: '15px', maxWidth: '400px', margin: '0 auto' }}>
        {/* PhonePe Direct */}
        {parkingSpot?.paymentDetails?.phonepeNumber && (
          <button
            onClick={() => handleMethodSelect('phonepe')}
            style={{
              padding: '20px',
              border: selectedMethod === 'phonepe' ? '3px solid #5f27cd' : '2px solid #e9ecef',
              borderRadius: '12px',
              background: selectedMethod === 'phonepe' ? '#f8f9ff' : 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '15px'
            }}
          >
            <div style={{ fontSize: '24px' }}>📱</div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: '700', color: '#5f27cd' }}>PhonePe</div>
              <div style={{ fontSize: '14px', color: '#666' }}>
                Pay to: {parkingSpot.paymentDetails.phonepeNumber}
              </div>
            </div>
          </button>
        )}

        {/* UPI ID */}
        {parkingSpot?.paymentDetails?.upiId && (
          <button
            onClick={() => handleMethodSelect('upi')}
            style={{
              padding: '20px',
              border: selectedMethod === 'upi' ? '3px solid #00b894' : '2px solid #e9ecef',
              borderRadius: '12px',
              background: selectedMethod === 'upi' ? '#f0fff8' : 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '15px'
            }}
          >
            <div style={{ fontSize: '24px' }}>💳</div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: '700', color: '#00b894' }}>UPI Payment</div>
              <div style={{ fontSize: '14px', color: '#666' }}>
                Pay to: {parkingSpot.paymentDetails.upiId}
              </div>
            </div>
          </button>
        )}

        {/* QR Code */}
        {parkingSpot?.paymentDetails?.qrCodeImage?.url && (
          <button
            onClick={() => handleMethodSelect('qr_code')}
            style={{
              padding: '20px',
              border: selectedMethod === 'qr_code' ? '3px solid #e17055' : '2px solid #e9ecef',
              borderRadius: '12px',
              background: selectedMethod === 'qr_code' ? '#fff5f3' : 'white',
              cursor: 'pointer',
              display: 'flex',
              alignItems: 'center',
              gap: '15px'
            }}
          >
            <div style={{ fontSize: '24px' }}>📷</div>
            <div style={{ textAlign: 'left' }}>
              <div style={{ fontWeight: '700', color: '#e17055' }}>Scan QR Code</div>
              <div style={{ fontSize: '14px', color: '#666' }}>
                Scan and pay directly
              </div>
            </div>
          </button>
        )}
      </div>

      {/* Show message if no payment details are configured */}
      {!parkingSpot?.paymentDetails?.phonepeNumber &&
       !parkingSpot?.paymentDetails?.upiId &&
       !parkingSpot?.paymentDetails?.qrCodeImage?.url && (
        <div style={{
          background: '#fff3cd',
          color: '#856404',
          padding: '20px',
          borderRadius: '12px',
          border: '2px solid #ffeaa7',
          marginTop: '20px'
        }}>
          <h4 style={{ margin: '0 0 10px 0', color: '#856404' }}>⚠️ Payment Details Not Configured</h4>
          <p style={{ margin: '0', lineHeight: '1.5' }}>
            The parking spot owner hasn't set up payment details yet.
            Please contact them directly at: <strong>{parkingSpot?.contact?.phone || 'N/A'}</strong>
          </p>
        </div>
      )}

      {selectedMethod && (
        <button
          onClick={() => setPaymentStep('payment')}
          style={{
            marginTop: '25px',
            background: 'linear-gradient(135deg, #5f27cd 0%, #341f97 100%)',
            color: 'white',
            border: 'none',
            padding: '15px 30px',
            borderRadius: '10px',
            fontSize: '16px',
            fontWeight: '600',
            cursor: 'pointer'
          }}
        >
          Proceed to Payment
        </button>
      )}
    </div>
  );

  const renderPaymentScreen = () => (
    <div style={{ textAlign: 'center' }}>
      <h3 style={{ color: '#2c3e50', marginBottom: '20px' }}>Complete Payment</h3>

      {/* Payment Details */}
      <div style={{
        background: '#f8f9fa',
        padding: '20px',
        borderRadius: '12px',
        marginBottom: '25px'
      }}>
        <div style={{ marginBottom: '15px' }}>
          <div style={{ fontSize: '24px', fontWeight: '700', color: '#2c3e50' }}>
            {formatAmount(amounts.total)}
          </div>
          <div style={{ fontSize: '14px', color: '#666' }}>Total Amount</div>
        </div>

        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '15px', fontSize: '14px' }}>
          <div style={{ padding: '10px', background: '#e8f5e8', borderRadius: '8px' }}>
            <div style={{ fontWeight: '700', color: '#28a745' }}>{formatAmount(amounts.owner)}</div>
            <div style={{ color: '#666' }}>To Owner</div>
          </div>
          <div style={{ padding: '10px', background: '#fff3cd', borderRadius: '8px' }}>
            <div style={{ fontWeight: '700', color: '#856404' }}>{formatAmount(amounts.admin)}</div>
            <div style={{ color: '#666' }}>Platform Fee (15%)</div>
          </div>
        </div>
      </div>

      {/* Payment Instructions */}
      {selectedMethod === 'phonepe' && parkingSpot?.paymentDetails?.phonepeNumber && (
        <div style={{
          background: '#f8f9ff',
          padding: '20px',
          borderRadius: '12px',
          marginBottom: '20px',
          border: '2px solid #5f27cd'
        }}>
          <h4 style={{ color: '#5f27cd', marginBottom: '15px' }}>📱 PhonePe Payment</h4>
          <div style={{ fontSize: '18px', fontWeight: '700', color: '#2c3e50', marginBottom: '10px' }}>
            Pay to: {parkingSpot.paymentDetails.phonepeNumber}
          </div>
          <div style={{ fontSize: '14px', color: '#666', lineHeight: '1.5' }}>
            1. Open PhonePe app<br/>
            2. Select "Send Money"<br/>
            3. Enter mobile number: {parkingSpot.paymentDetails.phonepeNumber}<br/>
            4. Enter amount: ₹{amounts.total}<br/>
            5. Complete payment and note transaction ID
          </div>
        </div>
      )}

      {selectedMethod === 'upi' && parkingSpot?.paymentDetails?.upiId && (
        <div style={{
          background: '#f0fff8',
          padding: '20px',
          borderRadius: '12px',
          marginBottom: '20px',
          border: '2px solid #00b894'
        }}>
          <h4 style={{ color: '#00b894', marginBottom: '15px' }}>💳 UPI Payment</h4>
          <div style={{ fontSize: '18px', fontWeight: '700', color: '#2c3e50', marginBottom: '10px' }}>
            Pay to: {parkingSpot.paymentDetails.upiId}
          </div>
          <div style={{ fontSize: '14px', color: '#666', lineHeight: '1.5' }}>
            1. Open any UPI app (Google Pay, PhonePe, Paytm, etc.)<br/>
            2. Select "Send Money" or "Pay to UPI ID"<br/>
            3. Enter UPI ID: {parkingSpot.paymentDetails.upiId}<br/>
            4. Enter amount: ₹{amounts.total}<br/>
            5. Complete payment and note transaction ID
          </div>
        </div>
      )}

      {selectedMethod === 'qr_code' && parkingSpot?.paymentDetails?.qrCodeImage?.url && (
        <div style={{
          background: '#fff5f3',
          padding: '20px',
          borderRadius: '12px',
          marginBottom: '20px',
          border: '2px solid #e17055'
        }}>
          <h4 style={{ color: '#e17055', marginBottom: '15px' }}>📷 QR Code Payment</h4>
          <div style={{ marginBottom: '15px' }}>
            <img
              src={parkingSpot.paymentDetails.qrCodeImage.url}
              alt="Payment QR Code"
              style={{
                maxWidth: '200px',
                height: 'auto',
                border: '2px solid #e17055',
                borderRadius: '8px'
              }}
            />
          </div>
          <div style={{ fontSize: '14px', color: '#666', lineHeight: '1.5' }}>
            1. Scan QR code with any UPI app<br/>
            2. Verify amount: ₹{amounts.total}<br/>
            3. Complete payment and note transaction ID
          </div>
        </div>
      )}

      {/* Transaction ID Input */}
      <div style={{ marginBottom: '20px' }}>
        <label style={{
          display: 'block',
          marginBottom: '10px',
          fontWeight: '600',
          color: '#2c3e50'
        }}>
          Transaction ID <span style={{ color: '#e74c3c' }}>*</span>
        </label>
        <input
          type="text"
          value={transactionId}
          onChange={(e) => setTransactionId(e.target.value)}
          placeholder="Enter transaction ID from payment app"
          style={{
            width: '100%',
            maxWidth: '300px',
            padding: '12px',
            border: '2px solid #e9ecef',
            borderRadius: '8px',
            fontSize: '16px'
          }}
        />
      </div>

      {/* Payment Proof Upload */}
      <div style={{ marginBottom: '25px' }}>
        <label style={{
          display: 'block',
          marginBottom: '10px',
          fontWeight: '600',
          color: '#2c3e50'
        }}>
          Payment Screenshot (Optional)
        </label>
        <input
          type="file"
          accept="image/*"
          onChange={handlePaymentProofUpload}
          style={{
            width: '100%',
            maxWidth: '300px',
            padding: '10px',
            border: '2px solid #e9ecef',
            borderRadius: '8px'
          }}
        />
        {paymentProof && (
          <div style={{ marginTop: '10px' }}>
            <img
              src={paymentProof}
              alt="Payment proof"
              style={{
                maxWidth: '200px',
                height: 'auto',
                border: '2px solid #28a745',
                borderRadius: '8px'
              }}
            />
          </div>
        )}
      </div>

      {/* Submit Button */}
      <button
        onClick={handlePaymentSubmit}
        disabled={loading || !transactionId.trim()}
        style={{
          background: loading || !transactionId.trim()
            ? '#95a5a6'
            : 'linear-gradient(135deg, #28a745 0%, #20c997 100%)',
          color: 'white',
          border: 'none',
          padding: '15px 30px',
          borderRadius: '10px',
          fontSize: '16px',
          fontWeight: '600',
          cursor: loading || !transactionId.trim() ? 'not-allowed' : 'pointer',
          marginRight: '10px'
        }}
      >
        {loading ? 'Processing...' : 'Submit Payment'}
      </button>

      <button
        onClick={() => setPaymentStep('method')}
        style={{
          background: 'transparent',
          color: '#6c757d',
          border: '2px solid #e9ecef',
          padding: '15px 30px',
          borderRadius: '10px',
          fontSize: '16px',
          fontWeight: '600',
          cursor: 'pointer'
        }}
      >
        Back
      </button>
    </div>
  );

  if (!booking || !parkingSpot) {
    return (
      <div style={{ padding: '20px', textAlign: 'center', color: '#e74c3c' }}>
        ❌ Missing booking or parking spot information
      </div>
    );
  }

  return (
    <div style={{
      background: 'white',
      borderRadius: '16px',
      padding: '30px',
      boxShadow: '0 25px 50px rgba(0,0,0,0.25)',
      maxWidth: '600px',
      margin: '0 auto',
      maxHeight: '90vh',
      overflowY: 'auto'
    }}>
      {/* Header */}
      <div style={{
        textAlign: 'center',
        marginBottom: '30px',
        paddingBottom: '20px',
        borderBottom: '2px solid #f8f9fa'
      }}>
        <div style={{ fontSize: '40px', marginBottom: '10px' }}>💸</div>
        <h2 style={{
          color: '#2c3e50',
          margin: '0 0 10px 0',
          fontSize: '24px',
          fontWeight: '700'
        }}>
          PhonePe Payment
        </h2>
        <p style={{
          color: '#7f8c8d',
          margin: 0,
          fontSize: '16px'
        }}>
          Booking: {booking.bookingId}
        </p>
      </div>

      {paymentStep === 'method' && renderPaymentMethods()}
      {paymentStep === 'payment' && renderPaymentScreen()}

      {/* Cancel Button */}
      <div style={{ textAlign: 'center', marginTop: '20px' }}>
        <button
          onClick={onCancel}
          style={{
            background: 'transparent',
            color: '#dc3545',
            border: '1px solid #dc3545',
            padding: '10px 20px',
            borderRadius: '8px',
            fontSize: '14px',
            fontWeight: '500',
            cursor: 'pointer'
          }}
        >
          Cancel Payment
        </button>
      </div>
    </div>
  );
}

export default PhonePePayment;