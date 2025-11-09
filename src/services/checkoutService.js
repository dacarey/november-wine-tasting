const fetch = require('node-fetch');
const { v4: uuidv4 } = require('uuid');

class CheckoutService {
  constructor() {
    this.baseUrl = process.env.API_BASE_URL;
    this.token = process.env.CART_CHECKOUT_TOKEN;
    this.wafBypassSecret = process.env.WAF_BYPASS_SECRET;
  }

  /**
   * Get headers for Checkout API requests
   * @param {string} idempotencyKey - Unique key for idempotent requests
   * @returns {Object} Headers object
   */
  getHeaders(idempotencyKey) {
    const headers = {
      'Authorization': `Bearer ${this.token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'application/json',
      'Idempotency-Key': idempotencyKey
    };

    if (this.wafBypassSecret) {
      headers['x-dw-trust-ip-header-shared-secret'] = this.wafBypassSecret;
    }

    return headers;
  }

  /**
   * Generate a new idempotency key
   * @returns {string} UUID v4 idempotency key
   */
  generateIdempotencyKey() {
    return uuidv4();
  }

  /**
   * Capture order (process payment and create order)
   * @param {string} cartId - Cart identifier
   * @param {number} version - Current cart version
   * @param {Array} payments - Payment methods [{type, amount, token?, voucherCode?}]
   * @param {string} idempotencyKey - Idempotency key (reuse for retries)
   * @returns {Promise<Object>} Order result
   */
  async captureOrder(cartId, version, payments, idempotencyKey) {
    const url = `${this.baseUrl}/checkout/me/${cartId}/capture`;

    if (!idempotencyKey) {
      idempotencyKey = this.generateIdempotencyKey();
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(idempotencyKey),
        body: JSON.stringify({
          version,
          payments: payments.map(p => this.formatPayment(p))
        })
      });

      const result = await response.json();

      if (!response.ok) {
        // Handle validation errors (422)
        if (response.status === 422) {
          return {
            success: false,
            error: 'VALIDATION_ERROR',
            validationErrors: this.parseValidationErrors(result),
            details: result
          };
        }

        // Handle version conflict (409)
        if (response.status === 409) {
          return {
            success: false,
            error: 'VERSION_CONFLICT',
            message: 'Cart was modified, please retry with latest version'
          };
        }

        throw new Error(`Checkout failed: ${response.status} - ${JSON.stringify(result)}`);
      }

      // Check for 3DS validation requirement
      if (result.status === 'REQUIRES_3DS_VALIDATION') {
        return {
          success: false,
          requires3DS: true,
          threeDSUrl: result.threeDSUrl,
          idempotencyKey, // Return key for retry after 3DS
          message: 'Payment requires 3D Secure authentication'
        };
      }

      // Successful order
      if (result.status === 'COMPLETED') {
        return {
          success: true,
          orderId: result.orderId,
          orderNumber: result.orderNumber,
          status: result.status,
          details: result
        };
      }

      // Unknown status
      return {
        success: false,
        error: 'UNKNOWN_STATUS',
        status: result.status,
        details: result
      };

    } catch (error) {
      console.error('Error capturing order:', error.message);
      throw error;
    }
  }

  /**
   * Format payment object for API
   * @param {Object} payment - Payment data
   * @returns {Object} Formatted payment
   */
  formatPayment(payment) {
    const formatted = {
      type: payment.type, // 'tokenised' or 'stored'
      amount: payment.amount
    };

    if (payment.type === 'tokenised' && payment.token) {
      formatted.token = payment.token;
    }

    if (payment.type === 'stored' && payment.voucherCode) {
      formatted.voucherCode = payment.voucherCode;
    }

    return formatted;
  }

  /**
   * Parse validation errors from 422 response
   * @param {Object} errorResponse - Error response from API
   * @returns {Object} Parsed validation errors
   */
  parseValidationErrors(errorResponse) {
    const errors = {
      orderLevel: [],
      lineItemLevel: {}
    };

    if (errorResponse.orderLevel && Array.isArray(errorResponse.orderLevel)) {
      errors.orderLevel = errorResponse.orderLevel.map(err => ({
        code: err.code,
        message: err.message
      }));
    }

    if (errorResponse.lineItemLevel && Array.isArray(errorResponse.lineItemLevel)) {
      errorResponse.lineItemLevel.forEach(err => {
        const lineItemId = err.lineItemId;
        if (!errors.lineItemLevel[lineItemId]) {
          errors.lineItemLevel[lineItemId] = [];
        }
        errors.lineItemLevel[lineItemId].push({
          code: err.code,
          message: err.message
        });
      });
    }

    return errors;
  }

  /**
   * Create a tokenised payment (credit card)
   * @param {number} amount - Payment amount
   * @param {string} token - Payment token from payment gateway
   * @returns {Object} Payment object
   */
  createTokenisedPayment(amount, token) {
    return {
      type: 'tokenised',
      amount,
      token
    };
  }

  /**
   * Create a stored payment (gift voucher)
   * @param {number} amount - Payment amount
   * @param {string} voucherCode - Voucher code
   * @returns {Object} Payment object
   */
  createStoredPayment(amount, voucherCode) {
    return {
      type: 'stored',
      amount,
      voucherCode
    };
  }

  /**
   * Handle 3DS authentication flow
   * After user completes 3DS, retry checkout with same idempotency key
   * @param {string} cartId - Cart identifier
   * @param {number} version - Current cart version
   * @param {Array} payments - Original payment methods
   * @param {string} idempotencyKey - Same key from initial request
   * @returns {Promise<Object>} Order result
   */
  async retryAfter3DS(cartId, version, payments, idempotencyKey) {
    console.log('Retrying checkout after 3DS authentication...');
    return await this.captureOrder(cartId, version, payments, idempotencyKey);
  }
}

module.exports = new CheckoutService();
