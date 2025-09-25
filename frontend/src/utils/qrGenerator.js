import QRCode from 'qrcode';

// Generate QR code with payment amount
export const generatePaymentQR = async (amount, format = 'upi') => {
  try {
    let qrData = '';

    switch (format) {
      case 'upi':
        // UPI payment format
        qrData = `upi://pay?pa=merchant@paytm&pn=ParkSeva&am=${amount}&cu=INR&tn=Parking Payment`;
        break;

      case 'json':
        // JSON format
        qrData = JSON.stringify({
          amount: amount,
          currency: 'INR',
          merchant: 'ParkSeva',
          description: 'Parking Payment'
        });
        break;

      case 'simple':
        // Simple amount-only format
        qrData = amount.toString();
        break;

      case 'custom':
        // Custom format
        qrData = `AMOUNT:${amount}`;
        break;

      default:
        qrData = amount.toString();
    }

    // Generate QR code as data URL
    const qrCodeDataURL = await QRCode.toDataURL(qrData, {
      width: 300,
      margin: 2,
      color: {
        dark: '#000000',
        light: '#FFFFFF'
      }
    });

    return {
      success: true,
      qrCode: qrCodeDataURL,
      data: qrData,
      format: format
    };

  } catch (error) {
    console.error('QR Generation Error:', error);
    return {
      success: false,
      error: error.message
    };
  }
};

// Generate test QR codes for different formats
export const generateTestQRCodes = async (amount) => {
  const formats = ['upi', 'json', 'simple', 'custom'];
  const results = {};

  for (const format of formats) {
    results[format] = await generatePaymentQR(amount, format);
  }

  return results;
};