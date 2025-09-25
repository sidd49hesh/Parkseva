// utils/notifications.js
// const nodemailer = require('nodemailer'); // Temporarily disabled for testing

// Email configuration (temporarily simplified for testing)
const createEmailTransporter = () => {
  // Temporarily disabled - just return mock transporter
  return {
    sendMail: async (options) => {
      console.log('📧 Mock email sent:', {
        to: options.to,
        subject: options.subject,
        messageId: 'mock-' + Date.now()
      });
      return { messageId: 'mock-' + Date.now() };
    }
  };
};

// Send cancellation notification to user
const sendCancellationNotification = async (booking, cancellationDetails) => {
  try {
    const transporter = createEmailTransporter();

    const { reason, category, cancelledBy, refundAmount, refundStatus } = cancellationDetails;

    // Prepare email content
    let subject, htmlContent;

    if (cancelledBy === 'user') {
      subject = `Booking Cancellation Confirmed - ${booking.bookingId}`;
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #e74c3c;">🚫 Booking Cancelled</h2>
          <p>Dear ${booking.user?.name || 'Customer'},</p>

          <p>Your booking cancellation has been confirmed.</p>

          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #495057; margin-top: 0;">Booking Details:</h3>
            <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
            <p><strong>Parking Spot:</strong> ${booking.parkingSpot?.title || 'N/A'}</p>
            <p><strong>Original Date:</strong> ${new Date(booking.startDate).toLocaleDateString('en-IN')}</p>
            <p><strong>Cancellation Reason:</strong> ${reason}</p>
          </div>

          ${refundAmount > 0 ? `
            <div style="background: #d4edda; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #28a745;">
              <h3 style="color: #155724; margin-top: 0;">💰 Refund Information:</h3>
              <p><strong>Refund Amount:</strong> ₹${refundAmount}</p>
              <p><strong>Status:</strong> ${refundStatus}</p>
              <p><em>Your refund will be processed within 3-7 business days.</em></p>
            </div>
          ` : `
            <div style="background: #fff3cd; padding: 15px; border-radius: 8px; margin: 20px 0;">
              <p style="color: #856404; margin: 0;">No refund applicable for this cancellation.</p>
            </div>
          `}

          <p>If you have any questions, please contact our support team.</p>

          <hr style="border: none; border-top: 1px solid #e9ecef; margin: 30px 0;">
          <p style="color: #6c757d; font-size: 12px;">
            This is an automated message from ParkSeva. Please do not reply to this email.
          </p>
        </div>
      `;
    } else {
      subject = `Booking Cancelled by ${cancelledBy === 'owner' ? 'Parking Owner' : 'Admin'} - ${booking.bookingId}`;
      htmlContent = `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
          <h2 style="color: #e74c3c;">🚫 Booking Cancelled</h2>
          <p>Dear ${booking.user?.name || 'Customer'},</p>

          <p>Your booking has been cancelled by the ${cancelledBy === 'owner' ? 'parking spot owner' : 'system administrator'}.</p>

          <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
            <h3 style="color: #495057; margin-top: 0;">Booking Details:</h3>
            <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
            <p><strong>Parking Spot:</strong> ${booking.parkingSpot?.title || 'N/A'}</p>
            <p><strong>Original Date:</strong> ${new Date(booking.startDate).toLocaleDateString('en-IN')}</p>
            <p><strong>Reason:</strong> ${reason}</p>
            <p><strong>Category:</strong> ${category?.replace('_', ' ').replace(/\b\w/g, l => l.toUpperCase())}</p>
          </div>

          ${refundAmount > 0 ? `
            <div style="background: #d4edda; padding: 20px; border-radius: 8px; margin: 20px 0; border-left: 4px solid #28a745;">
              <h3 style="color: #155724; margin-top: 0;">💰 Full Refund Authorized:</h3>
              <p><strong>Refund Amount:</strong> ₹${refundAmount}</p>
              <p><strong>Status:</strong> ${refundStatus}</p>
              <p><em>Your refund will be processed within 3-7 business days.</em></p>
            </div>
          ` : ''}

          <p>We apologize for any inconvenience caused. Please feel free to book another parking spot or contact our support team if you need assistance.</p>

          <hr style="border: none; border-top: 1px solid #e9ecef; margin: 30px 0;">
          <p style="color: #6c757d; font-size: 12px;">
            This is an automated message from ParkSeva. Please do not reply to this email.
          </p>
        </div>
      `;
    }

    // Send email
    const mailOptions = {
      from: process.env.EMAIL_FROM || 'ParkSeva <noreply@parkseva.com>',
      to: booking.user?.email,
      subject: subject,
      html: htmlContent
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('📧 Cancellation notification sent:', result.messageId);

    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Failed to send cancellation notification:', error);
    return { success: false, error: error.message };
  }
};

// Send notification to owner when user cancels
const sendOwnerCancellationNotification = async (booking, cancellationDetails) => {
  try {
    const transporter = createEmailTransporter();

    const { reason, cancelledBy } = cancellationDetails;

    if (cancelledBy !== 'user' || !booking.owner?.email) return;

    const subject = `User Cancelled Booking - ${booking.bookingId}`;
    const htmlContent = `
      <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto;">
        <h2 style="color: #f39c12;">📋 Booking Cancellation Notice</h2>
        <p>Dear ${booking.owner?.name || 'Parking Owner'},</p>

        <p>A customer has cancelled their booking for your parking spot.</p>

        <div style="background: #f8f9fa; padding: 20px; border-radius: 8px; margin: 20px 0;">
          <h3 style="color: #495057; margin-top: 0;">Booking Details:</h3>
          <p><strong>Booking ID:</strong> ${booking.bookingId}</p>
          <p><strong>Customer:</strong> ${booking.user?.name || 'N/A'}</p>
          <p><strong>Parking Spot:</strong> ${booking.parkingSpot?.title || 'N/A'}</p>
          <p><strong>Date:</strong> ${new Date(booking.startDate).toLocaleDateString('en-IN')}</p>
          <p><strong>Cancellation Reason:</strong> ${reason}</p>
        </div>

        <p>The parking spot is now available for new bookings on the cancelled date.</p>

        <hr style="border: none; border-top: 1px solid #e9ecef; margin: 30px 0;">
        <p style="color: #6c757d; font-size: 12px;">
          This is an automated message from ParkSeva. Please do not reply to this email.
        </p>
      </div>
    `;

    const mailOptions = {
      from: process.env.EMAIL_FROM || 'ParkSeva <noreply@parkseva.com>',
      to: booking.owner.email,
      subject: subject,
      html: htmlContent
    };

    const result = await transporter.sendMail(mailOptions);
    console.log('📧 Owner cancellation notification sent:', result.messageId);

    return { success: true, messageId: result.messageId };
  } catch (error) {
    console.error('❌ Failed to send owner notification:', error);
    return { success: false, error: error.message };
  }
};

// Create in-app notification record
const createInAppNotification = async (userId, title, message, type = 'cancellation') => {
  // This would integrate with a notifications collection in your database
  // For now, just log it
  console.log('📱 In-app notification:', {
    userId,
    type,
    title,
    message,
    createdAt: new Date()
  });

  return { success: true };
};

module.exports = {
  sendCancellationNotification,
  sendOwnerCancellationNotification,
  createInAppNotification
};