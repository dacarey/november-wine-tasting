const cartService = require('../services/cartService');

/**
 * Middleware to ensure user has a cart and load cart data
 */
async function ensureCart(req, res, next) {
  try {
    // Check if cart exists in session
    if (!req.session.cartId) {
      // Create new cart
      const cart = await cartService.createCart();
      req.session.cartId = cart.id;
      req.session.cartVersion = cart.version;
      console.log('Created new cart:', cart.id);
    }

    // Load cart data
    const cart = await cartService.getCart(req.session.cartId);

    if (!cart) {
      // Cart not found, create a new one
      console.log('Cart not found, creating new cart');
      const newCart = await cartService.createCart();
      req.session.cartId = newCart.id;
      req.session.cartVersion = newCart.version;
      req.cart = cartService.getCartSummary(newCart);
    } else {
      // Update session version to match current cart version
      req.session.cartVersion = cart.version;
      req.cart = cartService.getCartSummary(cart);
    }

    next();
  } catch (error) {
    console.error('Error in ensureCart middleware:', error.message);
    // Continue with empty cart on error
    req.cart = {
      itemCount: 0,
      subtotal: 0,
      shipping: 0,
      total: 0,
      items: []
    };
    next();
  }
}

/**
 * Middleware to load cart summary for display (non-blocking)
 */
async function loadCartSummary(req, res, next) {
  // Initialize empty cart object as default
  req.cart = {
    itemCount: 0,
    subtotal: 0,
    shipping: 0,
    total: 0,
    items: []
  };

  try {
    if (req.session && req.session.cartId) {
      const cart = await cartService.getCart(req.session.cartId);
      if (cart) {
        req.session.cartVersion = cart.version;
        req.cart = cartService.getCartSummary(cart);
      }
    }
  } catch (error) {
    console.error('Error loading cart summary:', error.message);
    // req.cart already set to empty cart above
  }

  next();
}

module.exports = {
  ensureCart,
  loadCartSummary
};
