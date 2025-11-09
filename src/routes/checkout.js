const express = require('express');
const router = express.Router();
const checkoutService = require('../services/checkoutService');
const { ensureCart } = require('../middleware/cartMiddleware');

/**
 * Checkout page
 */
router.get('/', ensureCart, async (req, res) => {
  res.render('pages/checkout', {
    cart: req.cart,
    error: req.query.error
  });
});

/**
 * Process checkout (simulate payment for SIT testing)
 */
router.post('/process', ensureCart, async (req, res) => {
  try {
    const { firstName, lastName, email, address, city, postcode } = req.body;

    // Validate required fields
    if (!firstName || !lastName || !email || !address || !city || !postcode) {
      return res.redirect('/checkout?error=' + encodeURIComponent('Please fill in all required fields'));
    }

    // Check if cart has items
    if (!req.cart.items || req.cart.items.length === 0) {
      return res.redirect('/checkout?error=' + encodeURIComponent('Your cart is empty'));
    }

    console.log('Processing checkout for cart:', req.session.cartId);
    console.log('Customer:', firstName, lastName, email);

    // For SIT testing, we'll simulate a successful order without actual payment processing
    // In production, you would integrate with a payment gateway here

    // Generate idempotency key for this checkout attempt
    let idempotencyKey = req.session.checkoutIdempotencyKey;
    if (!idempotencyKey) {
      idempotencyKey = checkoutService.generateIdempotencyKey();
      req.session.checkoutIdempotencyKey = idempotencyKey;
    }

    // Simulate payment method (for testing, use total amount as tokenised payment)
    // In production, you would get a real payment token from your payment gateway
    const payments = [
      checkoutService.createTokenisedPayment(req.cart.total, 'test-payment-token-123')
    ];

    // Attempt to capture order
    const result = await checkoutService.captureOrder(
      req.session.cartId,
      req.session.cartVersion,
      payments,
      idempotencyKey
    );

    console.log('Checkout result:', result);

    // Handle 3DS requirement
    if (result.requires3DS) {
      // In production, redirect user to 3DS URL
      // For SIT testing, this might not be triggered
      console.log('3DS authentication required:', result.threeDSUrl);
      return res.redirect('/checkout?error=' + encodeURIComponent('3D Secure authentication required (contact support)'));
    }

    // Handle validation errors
    if (result.error === 'VALIDATION_ERROR') {
      console.error('Validation errors:', result.validationErrors);
      let errorMessage = 'Checkout failed: ';

      if (result.validationErrors.orderLevel.length > 0) {
        errorMessage += result.validationErrors.orderLevel.map(e => e.message).join(', ');
      } else {
        errorMessage += 'Please check your cart and try again';
      }

      return res.redirect('/checkout?error=' + encodeURIComponent(errorMessage));
    }

    // Handle version conflict
    if (result.error === 'VERSION_CONFLICT') {
      return res.redirect('/checkout?error=' + encodeURIComponent('Cart was updated, please review and try again'));
    }

    // Handle other errors
    if (!result.success) {
      console.error('Checkout failed:', result);
      return res.redirect('/checkout?error=' + encodeURIComponent('Checkout failed, please try again'));
    }

    // Success! Clear cart session and redirect to success page
    console.log('Order completed successfully:', result.orderId, result.orderNumber);

    // Clear cart session
    delete req.session.cartId;
    delete req.session.cartVersion;
    delete req.session.checkoutIdempotencyKey;

    // Store order number for success page
    req.session.lastOrderNumber = result.orderNumber;

    res.redirect('/checkout/success');
  } catch (error) {
    console.error('Error processing checkout:', error.message);
    res.redirect('/checkout?error=' + encodeURIComponent('An error occurred during checkout'));
  }
});

/**
 * Order success page
 */
router.get('/success', (req, res) => {
  const orderNumber = req.session.lastOrderNumber;
  delete req.session.lastOrderNumber;

  res.render('pages/order-success', {
    orderNumber: orderNumber || null
  });
});

module.exports = router;
