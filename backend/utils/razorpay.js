const Razorpay = require('razorpay');
const crypto = require('crypto');

// Initialize Razorpay instance
const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID || 'rzp_test_key_placeholder',
  key_secret: process.env.RAZORPAY_KEY_SECRET || 'secret_placeholder'
});

class RazorpayService {

  /**
   * Create a payment order
   * @param {Object} orderData - Order creation data
   * @returns {Promise<Object>} - Razorpay order object
   */
  static async createOrder(orderData) {
    try {
      const {
        amount, // Amount in paise (₹1 = 100 paise)
        currency = 'INR',
        receipt,
        notes = {}
      } = orderData;

      const order = await razorpay.orders.create({
        amount: Math.round(amount * 100), // Convert to paise
        currency,
        receipt,
        notes,
        payment_capture: 1 // Auto capture payment
      });

      console.log('🎯 Razorpay order created:', {
        orderId: order.id,
        amount: order.amount / 100,
        currency: order.currency,
        receipt: order.receipt
      });

      return {
        success: true,
        order: {
          id: order.id,
          amount: order.amount / 100, // Convert back to rupees for frontend
          amountPaise: order.amount,
          currency: order.currency,
          receipt: order.receipt,
          status: order.status,
          created_at: order.created_at,
          notes: order.notes
        }
      };

    } catch (error) {
      console.error('❌ Razorpay order creation failed:', error);
      return {
        success: false,
        error: {
          code: error.error?.code || 'ORDER_CREATION_FAILED',
          description: error.error?.description || error.message,
          source: 'razorpay'
        }
      };
    }
  }

  /**
   * Verify payment signature
   * @param {Object} paymentData - Payment verification data
   * @returns {Boolean} - Verification result
   */
  static verifyPaymentSignature(paymentData) {
    try {
      const {
        razorpay_order_id,
        razorpay_payment_id,
        razorpay_signature
      } = paymentData;

      const body = razorpay_order_id + '|' + razorpay_payment_id;
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET || 'secret_placeholder')
        .update(body.toString())
        .digest('hex');

      const isValid = expectedSignature === razorpay_signature;

      console.log('🔐 Payment signature verification:', {
        orderId: razorpay_order_id,
        paymentId: razorpay_payment_id,
        isValid
      });

      return isValid;

    } catch (error) {
      console.error('❌ Payment signature verification failed:', error);
      return false;
    }
  }

  /**
   * Fetch payment details
   * @param {String} paymentId - Razorpay payment ID
   * @returns {Promise<Object>} - Payment details
   */
  static async fetchPayment(paymentId) {
    try {
      const payment = await razorpay.payments.fetch(paymentId);

      return {
        success: true,
        payment: {
          id: payment.id,
          amount: payment.amount / 100,
          amountPaise: payment.amount,
          currency: payment.currency,
          status: payment.status,
          order_id: payment.order_id,
          method: payment.method,
          captured: payment.captured,
          created_at: payment.created_at,
          email: payment.email,
          contact: payment.contact,
          notes: payment.notes,
          fee: payment.fee ? payment.fee / 100 : 0,
          tax: payment.tax ? payment.tax / 100 : 0
        }
      };

    } catch (error) {
      console.error('❌ Failed to fetch payment:', error);
      return {
        success: false,
        error: {
          code: error.error?.code || 'PAYMENT_FETCH_FAILED',
          description: error.error?.description || error.message,
          source: 'razorpay'
        }
      };
    }
  }

  /**
   * Create a refund
   * @param {String} paymentId - Payment ID to refund
   * @param {Object} refundData - Refund details
   * @returns {Promise<Object>} - Refund result
   */
  static async createRefund(paymentId, refundData) {
    try {
      const {
        amount, // Amount in rupees
        speed = 'normal', // normal or optimum
        notes = {},
        receipt
      } = refundData;

      const refundOptions = {
        amount: Math.round(amount * 100), // Convert to paise
        speed,
        notes
      };

      if (receipt) {
        refundOptions.receipt = receipt;
      }

      const refund = await razorpay.payments.refund(paymentId, refundOptions);

      console.log('💸 Refund created:', {
        refundId: refund.id,
        paymentId: refund.payment_id,
        amount: refund.amount / 100,
        status: refund.status
      });

      return {
        success: true,
        refund: {
          id: refund.id,
          payment_id: refund.payment_id,
          amount: refund.amount / 100,
          amountPaise: refund.amount,
          currency: refund.currency,
          status: refund.status,
          speed: refund.speed,
          created_at: refund.created_at,
          notes: refund.notes
        }
      };

    } catch (error) {
      console.error('❌ Refund creation failed:', error);
      return {
        success: false,
        error: {
          code: error.error?.code || 'REFUND_CREATION_FAILED',
          description: error.error?.description || error.message,
          source: 'razorpay'
        }
      };
    }
  }

  /**
   * Fetch refund details
   * @param {String} paymentId - Payment ID
   * @param {String} refundId - Refund ID
   * @returns {Promise<Object>} - Refund details
   */
  static async fetchRefund(paymentId, refundId) {
    try {
      const refund = await razorpay.payments.fetchRefund(paymentId, refundId);

      return {
        success: true,
        refund: {
          id: refund.id,
          payment_id: refund.payment_id,
          amount: refund.amount / 100,
          amountPaise: refund.amount,
          currency: refund.currency,
          status: refund.status,
          speed: refund.speed,
          created_at: refund.created_at,
          notes: refund.notes
        }
      };

    } catch (error) {
      console.error('❌ Failed to fetch refund:', error);
      return {
        success: false,
        error: {
          code: error.error?.code || 'REFUND_FETCH_FAILED',
          description: error.error?.description || error.message,
          source: 'razorpay'
        }
      };
    }
  }

  /**
   * Validate webhook signature
   * @param {String} body - Webhook payload
   * @param {String} signature - Webhook signature
   * @returns {Boolean} - Validation result
   */
  static validateWebhookSignature(body, signature) {
    try {
      const expectedSignature = crypto
        .createHmac('sha256', process.env.RAZORPAY_WEBHOOK_SECRET || 'webhook_secret_placeholder')
        .update(body)
        .digest('hex');

      const isValid = expectedSignature === signature;

      console.log('🔗 Webhook signature validation:', { isValid });
      return isValid;

    } catch (error) {
      console.error('❌ Webhook signature validation failed:', error);
      return false;
    }
  }

  /**
   * Get payment methods available for an order
   * @param {Object} options - Options for payment methods
   * @returns {Object} - Available payment methods
   */
  static getPaymentMethods(options = {}) {
    const { amount = 0 } = options;

    return {
      card: {
        enabled: true,
        types: ['credit', 'debit'],
        networks: ['Visa', 'MasterCard', 'Maestro', 'RuPay']
      },
      netbanking: {
        enabled: true,
        banks: ['SBI', 'HDFC', 'ICICI', 'Axis', 'Kotak', 'Yes Bank', 'IDFC', 'Federal Bank']
      },
      wallet: {
        enabled: true,
        providers: ['Paytm', 'MobiKwik', 'Ola Money', 'PhonePe', 'Amazon Pay']
      },
      upi: {
        enabled: true,
        apps: ['Google Pay', 'PhonePe', 'Paytm', 'BHIM', 'Amazon Pay']
      }
    };
  }

  /**
   * Generate receipt number
   * @param {String} prefix - Receipt prefix
   * @returns {String} - Receipt number
   */
  static generateReceiptNumber(prefix = 'PKS') {
    const timestamp = Date.now();
    const random = Math.floor(Math.random() * 1000).toString().padStart(3, '0');
    return `${prefix}_${timestamp}_${random}`;
  }
}

module.exports = RazorpayService;