const express = require('express');
const Payment = require('../models/Payment');
const Booking = require('../models/Booking');
const RazorpayService = require('../utils/razorpay');

const router = express.Router();

// @desc    Handle Razorpay webhooks
// @route   POST /api/webhooks/razorpay
// @access  Public (but verified)
router.post('/razorpay', express.raw({ type: 'application/json' }), async (req, res) => {
  try {
    const signature = req.get('X-Razorpay-Signature');
    const body = req.body;

    console.log('🔗 Razorpay webhook received:', {
      signature: signature ? 'Present' : 'Missing',
      bodySize: body.length
    });

    // Verify webhook signature
    const isValidSignature = RazorpayService.validateWebhookSignature(body.toString(), signature);

    if (!isValidSignature) {
      console.error('❌ Invalid webhook signature');
      return res.status(400).json({
        success: false,
        message: 'Invalid webhook signature'
      });
    }

    // Parse webhook payload
    const event = JSON.parse(body.toString());
    const { event: eventType, payload } = event;

    console.log('📨 Webhook event:', {
      type: eventType,
      entityId: payload?.payment?.entity?.id || payload?.order?.entity?.id
    });

    // Handle different event types
    switch (eventType) {
      case 'payment.captured':
        await handlePaymentCaptured(payload.payment.entity);
        break;

      case 'payment.failed':
        await handlePaymentFailed(payload.payment.entity);
        break;

      case 'refund.created':
        await handleRefundCreated(payload.refund.entity);
        break;

      case 'refund.processed':
        await handleRefundProcessed(payload.refund.entity);
        break;

      case 'order.paid':
        await handleOrderPaid(payload.order.entity);
        break;

      default:
        console.log(`ℹ️ Unhandled webhook event: ${eventType}`);
    }

    res.status(200).json({
      success: true,
      message: 'Webhook processed successfully'
    });

  } catch (error) {
    console.error('❌ Webhook processing error:', error);
    res.status(500).json({
      success: false,
      message: 'Webhook processing failed',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

// Handle payment captured event
async function handlePaymentCaptured(paymentEntity) {
  try {
    console.log('✅ Processing payment.captured:', paymentEntity.id);

    const payment = await Payment.findOne({
      gatewayPaymentId: paymentEntity.id
    }).populate('booking');

    if (!payment) {
      console.error('❌ Payment not found for captured event:', paymentEntity.id);
      return;
    }

    if (payment.status === 'completed') {
      console.log('ℹ️ Payment already completed:', payment._id);
      return;
    }

    // Update payment status
    await payment.updateStatus('completed', {
      gatewayResponse: paymentEntity
    });

    // Update booking status
    const booking = payment.booking;
    booking.paymentStatus = 'paid';
    booking.status = 'confirmed';
    await booking.save();

    console.log('✅ Payment captured processed:', {
      paymentId: payment._id,
      bookingId: booking.bookingId,
      amount: paymentEntity.amount / 100
    });

  } catch (error) {
    console.error('❌ Error processing payment.captured:', error);
  }
}

// Handle payment failed event
async function handlePaymentFailed(paymentEntity) {
  try {
    console.log('❌ Processing payment.failed:', paymentEntity.id);

    const payment = await Payment.findOne({
      $or: [
        { gatewayPaymentId: paymentEntity.id },
        { gatewayOrderId: paymentEntity.order_id }
      ]
    });

    if (!payment) {
      console.error('❌ Payment not found for failed event:', paymentEntity.id);
      return;
    }

    if (payment.status === 'failed') {
      console.log('ℹ️ Payment already marked as failed:', payment._id);
      return;
    }

    // Update payment status
    await payment.updateStatus('failed', {
      failureReason: {
        code: paymentEntity.error_code || 'PAYMENT_FAILED',
        description: paymentEntity.error_description || 'Payment failed',
        source: 'gateway'
      },
      gatewayResponse: paymentEntity
    });

    console.log('❌ Payment failure processed:', {
      paymentId: payment._id,
      errorCode: paymentEntity.error_code,
      errorDescription: paymentEntity.error_description
    });

  } catch (error) {
    console.error('❌ Error processing payment.failed:', error);
  }
}

// Handle refund created event
async function handleRefundCreated(refundEntity) {
  try {
    console.log('💸 Processing refund.created:', refundEntity.id);

    const payment = await Payment.findOne({
      gatewayPaymentId: refundEntity.payment_id
    });

    if (!payment) {
      console.error('❌ Payment not found for refund event:', refundEntity.payment_id);
      return;
    }

    // Find the refund in payment.refunds array
    const refundIndex = payment.refunds.findIndex(
      r => r.amount === refundEntity.amount / 100 && r.status === 'pending'
    );

    if (refundIndex !== -1) {
      payment.refunds[refundIndex].gatewayRefundId = refundEntity.id;
      payment.refunds[refundIndex].status = 'pending';
      await payment.save();
    }

    console.log('💸 Refund created processed:', {
      paymentId: payment._id,
      refundId: refundEntity.id,
      amount: refundEntity.amount / 100
    });

  } catch (error) {
    console.error('❌ Error processing refund.created:', error);
  }
}

// Handle refund processed event
async function handleRefundProcessed(refundEntity) {
  try {
    console.log('✅ Processing refund.processed:', refundEntity.id);

    const payment = await Payment.findOne({
      'refunds.gatewayRefundId': refundEntity.id
    }).populate('booking');

    if (!payment) {
      console.error('❌ Payment not found for refund processed event:', refundEntity.id);
      return;
    }

    // Update refund status
    const refund = payment.refunds.find(r => r.gatewayRefundId === refundEntity.id);
    if (refund) {
      refund.status = 'processed';
      refund.processedAt = new Date();
      await payment.save();

      // Check if payment should be marked as refunded
      const totalRefunded = payment.totalRefunded;
      if (totalRefunded >= payment.amount.totalAmount) {
        payment.status = 'refunded';
        await payment.save();

        // Update booking status
        const booking = payment.booking;
        booking.paymentStatus = 'refunded';
        await booking.save();
      }
    }

    console.log('✅ Refund processed:', {
      paymentId: payment._id,
      refundId: refundEntity.id,
      amount: refundEntity.amount / 100,
      totalRefunded: payment.totalRefunded
    });

  } catch (error) {
    console.error('❌ Error processing refund.processed:', error);
  }
}

// Handle order paid event
async function handleOrderPaid(orderEntity) {
  try {
    console.log('💰 Processing order.paid:', orderEntity.id);

    const payment = await Payment.findByGatewayOrderId('razorpay', orderEntity.id)
      .populate('booking');

    if (!payment) {
      console.error('❌ Payment not found for order paid event:', orderEntity.id);
      return;
    }

    if (payment.status === 'completed') {
      console.log('ℹ️ Payment already completed:', payment._id);
      return;
    }

    // This event usually comes before payment.captured
    // We can mark it as processing
    if (payment.status === 'pending') {
      payment.status = 'processing';
      await payment.save();
    }

    console.log('💰 Order paid processed:', {
      paymentId: payment._id,
      orderId: orderEntity.id,
      amount: orderEntity.amount / 100
    });

  } catch (error) {
    console.error('❌ Error processing order.paid:', error);
  }
}

module.exports = router;