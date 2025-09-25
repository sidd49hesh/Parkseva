const express = require('express');
const { protect } = require('../middleware/auth');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const RazorpayService = require('../utils/razorpay');

const router = express.Router();

// @desc    Create payment order
// @route   POST /api/payments/create-order
// @access  Private
router.post('/create-order', protect, async (req, res) => {
  try {
    const { bookingId } = req.body;

    if (!bookingId) {
      return res.status(400).json({
        success: false,
        message: 'Booking ID is required'
      });
    }

    // Find the booking
    const booking = await Booking.findById(bookingId)
      .populate('parkingSpot', 'title')
      .populate('user', 'name email phone');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Verify user owns this booking
    if (booking.user._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only pay for your own bookings'
      });
    }

    // Check if booking is in pending status
    if (booking.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot process payment for ${booking.status} booking`
      });
    }

    // Check if payment already exists
    const existingPayment = await Payment.findByBooking(bookingId);
    if (existingPayment && existingPayment.status !== 'failed') {
      return res.status(400).json({
        success: false,
        message: 'Payment already exists for this booking',
        data: {
          paymentId: existingPayment._id,
          status: existingPayment.status
        }
      });
    }

    // Calculate total amount (including platform fee if any)
    const baseAmount = booking.pricing.totalAmount;
    const platformFee = Math.round(baseAmount * 0.02); // 2% platform fee
    const taxes = Math.round((baseAmount + platformFee) * 0.18); // 18% GST
    const totalAmount = baseAmount + platformFee + taxes;

    // Generate receipt number
    const receiptNumber = RazorpayService.generateReceiptNumber('PKS');

    // Create Razorpay order
    const orderResult = await RazorpayService.createOrder({
      amount: totalAmount,
      currency: 'INR',
      receipt: receiptNumber,
      notes: {
        booking_id: booking.bookingId,
        user_id: booking.user._id.toString(),
        parking_spot: booking.parkingSpot.title
      }
    });

    if (!orderResult.success) {
      return res.status(500).json({
        success: false,
        message: 'Failed to create payment order',
        error: orderResult.error
      });
    }

    // Create Payment record
    const paymentData = {
      booking: booking._id,
      user: booking.user._id,
      parkingSpot: booking.parkingSpot._id,
      gateway: 'razorpay',
      gatewayOrderId: orderResult.order.id,
      amount: {
        baseAmount,
        platformFee,
        taxes,
        totalAmount,
        currency: 'INR'
      },
      method: 'card', // Will be updated when payment is completed
      description: `Payment for parking booking ${booking.bookingId}`
    };

    let payment;
    if (existingPayment && existingPayment.status === 'failed') {
      // Update existing failed payment
      Object.assign(existingPayment, paymentData);
      existingPayment.status = 'pending';
      existingPayment.initiatedAt = new Date();
      payment = await existingPayment.save();
    } else {
      // Create new payment
      payment = new Payment(paymentData);
      await payment.save();
    }

    console.log('💳 Payment order created:', {
      bookingId: booking.bookingId,
      paymentId: payment._id,
      razorpayOrderId: orderResult.order.id,
      amount: totalAmount
    });

    res.status(201).json({
      success: true,
      message: 'Payment order created successfully',
      data: {
        payment: {
          id: payment._id,
          status: payment.status,
          amount: payment.amount
        },
        razorpay: {
          orderId: orderResult.order.id,
          amount: orderResult.order.amountPaise, // In paise for Razorpay
          currency: orderResult.order.currency,
          key: process.env.RAZORPAY_KEY_ID
        },
        booking: {
          id: booking._id,
          bookingId: booking.bookingId,
          parkingSpot: booking.parkingSpot.title,
          startDate: booking.startDate,
          endDate: booking.endDate
        },
        user: {
          name: booking.user.name,
          email: booking.user.email,
          contact: booking.user.phone
        }
      }
    });

  } catch (error) {
    console.error('❌ Payment order creation error:', error);
    res.status(500).json({
      success: false,
      message: 'Error creating payment order',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Verify payment
// @route   POST /api/payments/verify
// @access  Private
router.post('/verify', protect, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    } = req.body;

    if (!razorpay_order_id || !razorpay_payment_id || !razorpay_signature) {
      return res.status(400).json({
        success: false,
        message: 'Missing payment verification data'
      });
    }

    // Find payment by gateway order ID
    const payment = await Payment.findByGatewayOrderId('razorpay', razorpay_order_id)
      .populate('booking');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // Verify user owns this payment
    if (payment.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized payment verification'
      });
    }

    // Verify payment signature
    const isValidSignature = RazorpayService.verifyPaymentSignature({
      razorpay_order_id,
      razorpay_payment_id,
      razorpay_signature
    });

    if (!isValidSignature) {
      // Mark payment as failed
      await payment.updateStatus('failed', {
        failureReason: {
          code: 'SIGNATURE_VERIFICATION_FAILED',
          description: 'Payment signature verification failed',
          source: 'internal'
        }
      });

      return res.status(400).json({
        success: false,
        message: 'Payment signature verification failed'
      });
    }

    // Fetch payment details from Razorpay
    const paymentResult = await RazorpayService.fetchPayment(razorpay_payment_id);

    if (!paymentResult.success) {
      await payment.updateStatus('failed', {
        failureReason: {
          code: 'PAYMENT_FETCH_FAILED',
          description: 'Could not fetch payment details from gateway',
          source: 'gateway'
        }
      });

      return res.status(500).json({
        success: false,
        message: 'Failed to verify payment with gateway',
        error: paymentResult.error
      });
    }

    const razorpayPayment = paymentResult.payment;

    // Update payment record
    payment.gatewayPaymentId = razorpay_payment_id;
    payment.gatewaySignature = razorpay_signature;
    payment.method = razorpayPayment.method;

    await payment.updateStatus('completed', {
      gatewayResponse: razorpayPayment
    });

    // Update booking status and payment status
    const booking = payment.booking;
    booking.paymentStatus = 'paid';
    booking.status = 'confirmed';
    booking.payment = payment._id;
    await booking.save();

    console.log('✅ Payment verified successfully:', {
      paymentId: payment._id,
      bookingId: booking.bookingId,
      razorpayPaymentId: razorpay_payment_id,
      amount: payment.amount.totalAmount
    });

    res.json({
      success: true,
      message: 'Payment verified successfully',
      data: {
        payment: {
          id: payment._id,
          status: payment.status,
          amount: payment.amount,
          method: payment.method,
          completedAt: payment.completedAt,
          receipt: payment.receipt
        },
        booking: {
          id: booking._id,
          bookingId: booking.bookingId,
          status: booking.status,
          paymentStatus: booking.paymentStatus
        }
      }
    });

  } catch (error) {
    console.error('❌ Payment verification error:', error);
    res.status(500).json({
      success: false,
      message: 'Error verifying payment',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Handle payment failure
// @route   POST /api/payments/failure
// @access  Private
router.post('/failure', protect, async (req, res) => {
  try {
    const {
      razorpay_order_id,
      error_code,
      error_description,
      error_source
    } = req.body;

    if (!razorpay_order_id) {
      return res.status(400).json({
        success: false,
        message: 'Order ID is required'
      });
    }

    // Find payment by gateway order ID
    const payment = await Payment.findByGatewayOrderId('razorpay', razorpay_order_id);

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // Verify user owns this payment
    if (payment.user.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'Unauthorized'
      });
    }

    // Update payment status to failed
    await payment.updateStatus('failed', {
      failureReason: {
        code: error_code || 'PAYMENT_FAILED',
        description: error_description || 'Payment failed',
        source: error_source || 'gateway'
      }
    });

    console.log('❌ Payment failed:', {
      paymentId: payment._id,
      orderId: razorpay_order_id,
      errorCode: error_code,
      errorDescription: error_description
    });

    res.json({
      success: true,
      message: 'Payment failure recorded',
      data: {
        payment: {
          id: payment._id,
          status: payment.status,
          failureReason: payment.failureReason
        }
      }
    });

  } catch (error) {
    console.error('❌ Payment failure handling error:', error);
    res.status(500).json({
      success: false,
      message: 'Error handling payment failure',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Get payment details
// @route   GET /api/payments/:id
// @access  Private
router.get('/:id', protect, async (req, res) => {
  try {
    const payment = await Payment.findById(req.params.id)
      .populate('booking', 'bookingId status startDate endDate')
      .populate('parkingSpot', 'title location')
      .populate('user', 'name email phone');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    // Check if user owns this payment or is admin
    if (payment.user._id.toString() !== req.user.id && req.user.role !== 'admin') {
      return res.status(403).json({
        success: false,
        message: 'Access denied'
      });
    }

    res.json({
      success: true,
      data: { payment }
    });

  } catch (error) {
    console.error('❌ Get payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payment details',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Get user's payment history
// @route   GET /api/payments/my/history
// @access  Private
router.get('/my/history', protect, async (req, res) => {
  try {
    const {
      page = 1,
      limit = 10,
      status,
      startDate,
      endDate
    } = req.query;

    // Build query
    const query = { user: req.user.id };

    if (status) {
      query.status = status;
    }

    if (startDate || endDate) {
      query.createdAt = {};
      if (startDate) query.createdAt.$gte = new Date(startDate);
      if (endDate) query.createdAt.$lte = new Date(endDate);
    }

    // Get payments with pagination
    const payments = await Payment.find(query)
      .populate('booking', 'bookingId status startDate endDate')
      .populate('parkingSpot', 'title location')
      .sort({ createdAt: -1 })
      .limit(limit * 1)
      .skip((page - 1) * limit);

    const total = await Payment.countDocuments(query);

    res.json({
      success: true,
      data: {
        payments,
        pagination: {
          page: parseInt(page),
          limit: parseInt(limit),
          total,
          pages: Math.ceil(total / limit)
        }
      }
    });

  } catch (error) {
    console.error('❌ Get payment history error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payment history',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Get payment methods
// @route   GET /api/payments/methods
// @access  Private
router.get('/methods', protect, async (req, res) => {
  try {
    const { amount } = req.query;

    const paymentMethods = RazorpayService.getPaymentMethods({ amount });

    res.json({
      success: true,
      data: {
        methods: paymentMethods,
        gateway: 'razorpay',
        currency: 'INR'
      }
    });

  } catch (error) {
    console.error('❌ Get payment methods error:', error);
    res.status(500).json({
      success: false,
      message: 'Error fetching payment methods',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Submit payment with screenshot
// @route   POST /api/payments/screenshot
// @access  Private
router.post('/screenshot', protect, async (req, res) => {
  try {
    const { bookingId, amount, paymentMethod, screenshot, notes } = req.body;

    if (!bookingId || !amount || !screenshot) {
      return res.status(400).json({
        success: false,
        message: 'Booking ID, amount and payment screenshot are required'
      });
    }

    // Find the booking
    const booking = await Booking.findById(bookingId)
      .populate('parkingSpot', 'title')
      .populate('user', 'name email phone');

    if (!booking) {
      return res.status(404).json({
        success: false,
        message: 'Booking not found'
      });
    }

    // Verify user owns this booking
    if (booking.user._id.toString() !== req.user.id) {
      return res.status(403).json({
        success: false,
        message: 'You can only pay for your own bookings'
      });
    }

    // Check if booking is in pending status
    if (booking.status !== 'pending') {
      return res.status(400).json({
        success: false,
        message: `Cannot process payment for ${booking.status} booking`
      });
    }

    // Check if payment already exists and is not failed
    const existingPayment = await Payment.findByBooking(bookingId);
    if (existingPayment && existingPayment.status !== 'failed') {
      return res.status(400).json({
        success: false,
        message: 'Payment already exists for this booking',
        data: {
          paymentId: existingPayment._id,
          status: existingPayment.status
        }
      });
    }

    // Create Payment record with screenshot
    const paymentData = {
      booking: booking._id,
      user: booking.user._id,
      parkingSpot: booking.parkingSpot._id,
      gateway: 'cash', // Using 'cash' for manual/screenshot payments
      amount: {
        baseAmount: parseFloat(amount),
        platformFee: 0,
        taxes: 0,
        totalAmount: parseFloat(amount),
        currency: 'INR'
      },
      method: paymentMethod || 'upi',
      status: 'processing', // Set to processing for manual review
      description: `Payment for parking booking ${booking.bookingId}`,
      gatewayResponse: {
        screenshot: screenshot,
        submittedAt: new Date(),
        notes: notes || ''
      }
    };

    let payment;
    if (existingPayment && existingPayment.status === 'failed') {
      // Update existing failed payment
      Object.assign(existingPayment, paymentData);
      existingPayment.status = 'processing';
      existingPayment.initiatedAt = new Date();
      payment = await existingPayment.save();
    } else {
      // Create new payment
      payment = new Payment(paymentData);
      await payment.save();
    }

    // Update booking status to processing
    booking.paymentStatus = 'processing';
    booking.status = 'processing';
    booking.payment = payment._id;
    await booking.save();

    console.log('📱 Screenshot payment submitted:', {
      bookingId: booking.bookingId,
      paymentId: payment._id,
      amount: payment.amount.totalAmount,
      method: payment.method
    });

    res.status(201).json({
      success: true,
      message: 'Payment screenshot submitted successfully. Your payment is being reviewed.',
      data: {
        payment: {
          id: payment._id,
          status: payment.status,
          amount: payment.amount,
          method: payment.method
        },
        booking: {
          id: booking._id,
          bookingId: booking.bookingId,
          status: booking.status,
          paymentStatus: booking.paymentStatus
        }
      }
    });

  } catch (error) {
    console.error('❌ Screenshot payment error:', error);
    res.status(500).json({
      success: false,
      message: 'Error processing screenshot payment',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// @desc    Approve screenshot payment (Admin only)
// @route   PUT /api/payments/screenshot/:id/approve
// @access  Private (Admin)
router.put('/screenshot/:id/approve', protect, async (req, res) => {
  try {
    // Check if user is admin/owner (you might need to adjust this based on your role system)
    if (req.user.role !== 'admin' && req.user.role !== 'owner') {
      return res.status(403).json({
        success: false,
        message: 'Access denied. Admin or owner access required.'
      });
    }

    const payment = await Payment.findById(req.params.id)
      .populate('booking');

    if (!payment) {
      return res.status(404).json({
        success: false,
        message: 'Payment not found'
      });
    }

    if (payment.status !== 'processing') {
      return res.status(400).json({
        success: false,
        message: 'Payment is not in processing status'
      });
    }

    // Approve the payment
    await payment.updateStatus('completed');

    // Update booking status
    const booking = payment.booking;
    booking.paymentStatus = 'paid';
    booking.status = 'confirmed';
    await booking.save();

    console.log('✅ Screenshot payment approved:', {
      paymentId: payment._id,
      bookingId: booking.bookingId,
      approvedBy: req.user.id
    });

    res.json({
      success: true,
      message: 'Payment approved successfully',
      data: {
        payment: {
          id: payment._id,
          status: payment.status,
          completedAt: payment.completedAt
        },
        booking: {
          id: booking._id,
          status: booking.status,
          paymentStatus: booking.paymentStatus
        }
      }
    });

  } catch (error) {
    console.error('❌ Payment approval error:', error);
    res.status(500).json({
      success: false,
      message: 'Error approving payment',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

module.exports = router;