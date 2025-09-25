import React, { useState } from 'react';
import { generateTestQRCodes } from '../utils/qrGenerator';
import QRPaymentScanner from './QRPaymentScanner';

function QRTestPage() {
  const [amount, setAmount] = useState('500');
  const [qrCodes, setQRCodes] = useState({});
  const [loading, setLoading] = useState(false);
  const [showScanner, setShowScanner] = useState(false);
  const [scanResult, setScanResult] = useState(null);

  // Mock booking object for testing
  const mockBooking = {
    bookingId: 'TEST-' + Date.now(),
    pricing: {
      totalAmount: parseFloat(amount) || 0
    }
  };

  const generateQRCodes = async () => {
    setLoading(true);
    try {
      const results = await generateTestQRCodes(parseFloat(amount));
      setQRCodes(results);
    } catch (error) {
      console.error('Error generating QR codes:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleAmountDetected = (detectedAmount) => {
    setScanResult({
      type: 'amount_detected',
      amount: detectedAmount,
      timestamp: new Date().toLocaleTimeString()
    });
  };

  const handlePaymentInitiated = (amount) => {
    setScanResult({
      type: 'payment_initiated',
      amount: amount,
      timestamp: new Date().toLocaleTimeString()
    });
    setShowScanner(false);
  };

  const handleScannerClose = () => {
    setShowScanner(false);
  };

  return (
    <div style={{
      maxWidth: '800px',
      margin: '20px auto',
      padding: '20px',
      backgroundColor: '#f8f9fa'
    }}>
      <h1 style={{ textAlign: 'center', color: '#2c3e50', marginBottom: '30px' }}>
        QR Payment Scanner Test
      </h1>

      {/* Amount Input */}
      <div style={{
        backgroundColor: 'white',
        padding: '20px',
        borderRadius: '8px',
        marginBottom: '20px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <h3 style={{ marginTop: 0, color: '#495057' }}>Test Configuration</h3>

        <div style={{ display: 'flex', gap: '15px', alignItems: 'end', marginBottom: '15px' }}>
          <div style={{ flex: 1 }}>
            <label style={{ display: 'block', marginBottom: '5px', fontWeight: '500' }}>
              Amount (₹)
            </label>
            <input
              type="number"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              style={{
                width: '100%',
                padding: '10px',
                border: '2px solid #ddd',
                borderRadius: '6px',
                fontSize: '16px'
              }}
            />
          </div>

          <button
            onClick={generateQRCodes}
            disabled={loading}
            style={{
              backgroundColor: '#007bff',
              color: 'white',
              border: 'none',
              padding: '10px 20px',
              borderRadius: '6px',
              cursor: loading ? 'not-allowed' : 'pointer',
              fontWeight: '600'
            }}
          >
            {loading ? 'Generating...' : 'Generate QR Codes'}
          </button>
        </div>

        <button
          onClick={() => setShowScanner(true)}
          style={{
            backgroundColor: '#6f42c1',
            color: 'white',
            border: 'none',
            padding: '12px 20px',
            borderRadius: '6px',
            cursor: 'pointer',
            fontWeight: '600'
          }}
        >
          📱 Test QR Scanner
        </button>
      </div>

      {/* Generated QR Codes */}
      {Object.keys(qrCodes).length > 0 && (
        <div style={{
          backgroundColor: 'white',
          padding: '20px',
          borderRadius: '8px',
          marginBottom: '20px',
          boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
        }}>
          <h3 style={{ marginTop: 0, color: '#495057' }}>Generated QR Codes (Amount: ₹{amount})</h3>

          <div style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))',
            gap: '20px'
          }}>
            {Object.entries(qrCodes).map(([format, result]) => (
              <div key={format} style={{
                border: '1px solid #e9ecef',
                borderRadius: '8px',
                padding: '15px',
                textAlign: 'center'
              }}>
                <h4 style={{ color: '#2c3e50', textTransform: 'uppercase', marginBottom: '15px' }}>
                  {format} Format
                </h4>

                {result.success ? (
                  <>
                    <img
                      src={result.qrCode}
                      alt={`${format} QR Code`}
                      style={{
                        maxWidth: '200px',
                        border: '1px solid #ddd',
                        borderRadius: '4px',
                        marginBottom: '10px'
                      }}
                    />
                    <div style={{
                      backgroundColor: '#f8f9fa',
                      padding: '8px',
                      borderRadius: '4px',
                      fontSize: '12px',
                      fontFamily: 'monospace',
                      wordBreak: 'break-all',
                      color: '#6c757d'
                    }}>
                      {result.data}
                    </div>
                  </>
                ) : (
                  <div style={{ color: '#dc3545', fontSize: '14px' }}>
                    Error: {result.error}
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Scan Results */}
      {scanResult && (
        <div style={{
          backgroundColor: scanResult.type === 'payment_initiated' ? '#e8f5e8' : '#e3f2fd',
          border: `1px solid ${scanResult.type === 'payment_initiated' ? '#c3e6cb' : '#bbdefb'}`,
          borderRadius: '8px',
          padding: '15px',
          marginBottom: '20px'
        }}>
          <h3 style={{
            marginTop: 0,
            color: scanResult.type === 'payment_initiated' ? '#155724' : '#1976d2'
          }}>
            Scan Result
          </h3>
          <div style={{ fontSize: '14px' }}>
            <div><strong>Type:</strong> {scanResult.type.replace('_', ' ').toUpperCase()}</div>
            <div><strong>Amount:</strong> ₹{scanResult.amount}</div>
            <div><strong>Time:</strong> {scanResult.timestamp}</div>
          </div>
        </div>
      )}

      {/* Instructions */}
      <div style={{
        backgroundColor: 'white',
        padding: '20px',
        borderRadius: '8px',
        boxShadow: '0 2px 4px rgba(0,0,0,0.1)'
      }}>
        <h3 style={{ marginTop: 0, color: '#495057' }}>How to Test</h3>
        <ol style={{ color: '#6c757d', lineHeight: '1.6' }}>
          <li>Enter the amount you want to test with</li>
          <li>Click "Generate QR Codes" to create test QR codes in different formats</li>
          <li>Click "Test QR Scanner" to open the scanner</li>
          <li>Point your camera at one of the generated QR codes</li>
          <li>The scanner should automatically detect the amount and fill it in</li>
          <li>You can also test with QR codes from payment apps like PhonePe, Google Pay, etc.</li>
        </ol>

        <div style={{
          backgroundColor: '#fff3cd',
          border: '1px solid #ffeaa7',
          borderRadius: '6px',
          padding: '10px',
          marginTop: '15px',
          fontSize: '14px',
          color: '#856404'
        }}>
          <strong>Note:</strong> Make sure to allow camera permissions when prompted.
          The scanner works best in good lighting conditions.
        </div>
      </div>

      {/* QR Scanner Modal */}
      {showScanner && (
        <QRPaymentScanner
          booking={mockBooking}
          onAmountDetected={handleAmountDetected}
          onClose={handleScannerClose}
          onPaymentInitiated={handlePaymentInitiated}
        />
      )}
    </div>
  );
}

export default QRTestPage;