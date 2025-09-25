import React, { useState, useRef } from 'react';
import { Scanner } from '@yudiel/react-qr-scanner';

function QRPaymentScanner({ booking, onAmountDetected, onClose, onPaymentInitiated }) {
  const [scanning, setScanning] = useState(false);
  const [error, setError] = useState('');
  const [detectedAmount, setDetectedAmount] = useState(null);
  const [manualAmount, setManualAmount] = useState('');
  const scannerRef = useRef(null);

  const expectedAmount = booking?.pricing?.totalAmount || 0;

  const handleScanResult = (result) => {
    if (!result) return;

    try {
      console.log('QR Scan Result:', result);

      // Parse different QR code formats that might contain payment amount
      let extractedAmount = null;

      // Format 1: UPI payment URL (upi://pay?...)
      if (result.includes('upi://pay')) {
        const urlParams = new URLSearchParams(result.split('?')[1]);
        const amount = urlParams.get('am');
        if (amount) {
          extractedAmount = parseFloat(amount);
        }
      }

      // Format 2: JSON format with amount field
      else if (result.startsWith('{') && result.includes('amount')) {
        try {
          const data = JSON.parse(result);
          if (data.amount) {
            extractedAmount = parseFloat(data.amount);
          }
        } catch (e) {
          console.log('Not a JSON format');
        }
      }

      // Format 3: Simple amount-only QR code
      else if (!isNaN(result) && parseFloat(result) > 0) {
        extractedAmount = parseFloat(result);
      }

      // Format 4: Custom format like "AMOUNT:500"
      else if (result.toUpperCase().includes('AMOUNT:')) {
        const match = result.match(/AMOUNT:\s*(\d+(?:\.\d+)?)/i);
        if (match) {
          extractedAmount = parseFloat(match[1]);
        }
      }

      if (extractedAmount && extractedAmount > 0) {
        setDetectedAmount(extractedAmount);
        setError('');
        setScanning(false);

        // Check if the detected amount matches the expected booking amount
        if (Math.abs(extractedAmount - expectedAmount) < 0.01) {
          // Perfect match - proceed with payment
          onAmountDetected(extractedAmount);
          setTimeout(() => {
            onPaymentInitiated(extractedAmount);
          }, 500);
        } else {
          // Amount mismatch - let user decide
          setError(`QR code amount (₹${extractedAmount}) doesn't match booking amount (₹${expectedAmount}). Do you want to proceed with the detected amount?`);
        }
      } else {
        setError('No payment amount found in QR code. Please scan a payment QR code or enter amount manually.');
      }
    } catch (error) {
      console.error('QR scan parsing error:', error);
      setError('Failed to process QR code. Please try again or enter amount manually.');
    }
  };

  const handleManualAmountSubmit = () => {
    const amount = parseFloat(manualAmount);
    if (isNaN(amount) || amount <= 0) {
      setError('Please enter a valid amount');
      return;
    }

    if (Math.abs(amount - expectedAmount) < 0.01) {
      onAmountDetected(amount);
      onPaymentInitiated(amount);
    } else {
      setError(`Manual amount (₹${amount}) doesn't match booking amount (₹${expectedAmount}). Please check the amount.`);
    }
  };

  const handleProceedWithDetectedAmount = () => {
    if (detectedAmount) {
      onAmountDetected(detectedAmount);
      onPaymentInitiated(detectedAmount);
    }
  };

  const handleUseCorrectAmount = () => {
    onAmountDetected(expectedAmount);
    onPaymentInitiated(expectedAmount);
  };

  const startScanning = () => {
    setScanning(true);
    setError('');
    setDetectedAmount(null);
  };

  const stopScanning = () => {
    setScanning(false);
  };

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      backgroundColor: 'rgba(0,0,0,0.8)',
      display: 'flex',
      justifyContent: 'center',
      alignItems: 'center',
      zIndex: 1000,
      padding: '20px'
    }}>
      <div style={{
        backgroundColor: 'white',
        borderRadius: '12px',
        padding: '30px',
        maxWidth: '500px',
        width: '100%',
        maxHeight: '90vh',
        overflowY: 'auto'
      }}>
        {/* Header */}
        <div style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          marginBottom: '20px'
        }}>
          <h2 style={{ color: '#2c3e50', margin: 0, fontSize: '20px' }}>
            📱 QR Payment Scanner
          </h2>
          <button
            onClick={onClose}
            style={{
              background: 'none',
              border: 'none',
              fontSize: '24px',
              cursor: 'pointer',
              color: '#6c757d'
            }}
          >
            ×
          </button>
        </div>

        {/* Booking Info */}
        <div style={{
          backgroundColor: '#f8f9fa',
          borderRadius: '8px',
          padding: '15px',
          marginBottom: '20px',
          textAlign: 'center'
        }}>
          <div style={{ fontSize: '14px', color: '#6c757d', marginBottom: '5px' }}>
            Expected Payment Amount
          </div>
          <div style={{ fontSize: '24px', fontWeight: 'bold', color: '#2c3e50' }}>
            ₹{expectedAmount}
          </div>
          <div style={{ fontSize: '12px', color: '#6c757d', marginTop: '5px' }}>
            Booking ID: {booking?.bookingId}
          </div>
        </div>

        {/* QR Scanner */}
        {scanning && (
          <div style={{
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            <div style={{
              border: '2px dashed #007bff',
              borderRadius: '8px',
              padding: '20px',
              marginBottom: '15px'
            }}>
              <Scanner
                ref={scannerRef}
                onScan={(result) => {
                  if (result && result[0]) {
                    handleScanResult(result[0].rawValue);
                  }
                }}
                onError={(error) => {
                  console.error('QR Scanner error:', error);
                  setError('Camera access failed. Please allow camera permission.');
                }}
                constraints={{
                  facingMode: 'environment'
                }}
                styles={{
                  container: {
                    width: '100%',
                    height: '250px'
                  },
                  video: {
                    width: '100%',
                    height: '100%',
                    objectFit: 'cover'
                  }
                }}
              />
            </div>
            <button
              onClick={stopScanning}
              style={{
                backgroundColor: '#dc3545',
                color: 'white',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px'
              }}
            >
              Stop Scanning
            </button>
          </div>
        )}

        {/* Start Scanning Button */}
        {!scanning && !detectedAmount && (
          <button
            onClick={startScanning}
            style={{
              width: '100%',
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              padding: '15px 20px',
              borderRadius: '8px',
              cursor: 'pointer',
              fontSize: '16px',
              fontWeight: '600',
              marginBottom: '20px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '10px'
            }}
          >
            📷 Start QR Scanner
          </button>
        )}

        {/* Detected Amount */}
        {detectedAmount && (
          <div style={{
            backgroundColor: '#e8f5e8',
            border: '1px solid #c3e6cb',
            borderRadius: '8px',
            padding: '15px',
            marginBottom: '20px',
            textAlign: 'center'
          }}>
            <div style={{ fontSize: '14px', color: '#155724', marginBottom: '5px' }}>
              Detected Amount from QR Code
            </div>
            <div style={{ fontSize: '20px', fontWeight: 'bold', color: '#155724' }}>
              ₹{detectedAmount}
            </div>
          </div>
        )}

        {/* Error Message */}
        {error && (
          <div style={{
            backgroundColor: '#f8d7da',
            border: '1px solid #f5c6cb',
            color: '#721c24',
            padding: '15px',
            borderRadius: '8px',
            marginBottom: '20px',
            fontSize: '14px'
          }}>
            {error}
          </div>
        )}

        {/* Amount Mismatch Options */}
        {detectedAmount && error.includes("doesn't match") && (
          <div style={{ display: 'flex', gap: '10px', marginBottom: '20px' }}>
            <button
              onClick={handleProceedWithDetectedAmount}
              style={{
                flex: 1,
                backgroundColor: '#ffc107',
                color: '#212529',
                border: 'none',
                padding: '12px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600'
              }}
            >
              Use QR Amount (₹{detectedAmount})
            </button>
            <button
              onClick={handleUseCorrectAmount}
              style={{
                flex: 1,
                backgroundColor: '#28a745',
                color: 'white',
                border: 'none',
                padding: '12px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600'
              }}
            >
              Use Booking Amount (₹{expectedAmount})
            </button>
          </div>
        )}

        {/* Manual Amount Entry */}
        <div style={{
          borderTop: '1px solid #e9ecef',
          paddingTop: '20px'
        }}>
          <h4 style={{ color: '#495057', marginBottom: '15px' }}>
            Or enter amount manually:
          </h4>
          <div style={{ display: 'flex', gap: '10px' }}>
            <input
              type="number"
              placeholder="Enter amount"
              value={manualAmount}
              onChange={(e) => setManualAmount(e.target.value)}
              style={{
                flex: 1,
                padding: '10px',
                border: '2px solid #ddd',
                borderRadius: '6px',
                fontSize: '14px',
                outline: 'none'
              }}
            />
            <button
              onClick={handleManualAmountSubmit}
              style={{
                backgroundColor: '#17a2b8',
                color: 'white',
                border: 'none',
                padding: '10px 20px',
                borderRadius: '6px',
                cursor: 'pointer',
                fontSize: '14px',
                fontWeight: '600'
              }}
            >
              Submit
            </button>
          </div>
        </div>

        {/* Instructions */}
        <div style={{
          backgroundColor: '#e3f2fd',
          border: '1px solid #bbdefb',
          borderRadius: '8px',
          padding: '15px',
          marginTop: '20px',
          fontSize: '12px',
          color: '#1976d2'
        }}>
          <strong>Instructions:</strong>
          <ul style={{ margin: '5px 0 0 20px', paddingLeft: 0 }}>
            <li>Scan QR codes with payment amounts (UPI, payment apps)</li>
            <li>QR code should contain amount information</li>
            <li>Amount will be automatically detected and filled</li>
            <li>You can also enter the amount manually if scanning fails</li>
          </ul>
        </div>
      </div>
    </div>
  );
}

export default QRPaymentScanner;