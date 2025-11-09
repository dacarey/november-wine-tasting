const express = require('express');
const router = express.Router();
const cartService = require('../services/cartService');
const { ensureCart } = require('../middleware/cartMiddleware');

/**
 * View cart page
 */
router.get('/', ensureCart, async (req, res) => {
  res.render('pages/cart', {
    cart: req.cart,
    error: req.query.error,
    success: req.query.success
  });
});

/**
 * Add item to cart
 */
router.post('/add', ensureCart, async (req, res) => {
  try {
    const { itemCode, productName, price, imageUrl } = req.body;

    if (!itemCode) {
      return res.redirect('/?error=' + encodeURIComponent('Product code is required'));
    }

    console.log('Adding item to cart:', itemCode);

    // Add item to cart (quantity defaults to 1)
    const updatedCart = await cartService.addItems(
      req.session.cartId,
      req.session.cartVersion,
      [{ itemCode, quantity: 1 }]
    );

    // Update session with new version
    req.session.cartVersion = updatedCart.version;

    console.log('Item added successfully, new version:', updatedCart.version);

    res.redirect('/?success=' + encodeURIComponent(`${productName || 'Item'} added to cart`));
  } catch (error) {
    console.error('Error adding item to cart:', error.message);

    if (error.message === 'CART_VERSION_CONFLICT') {
      // Version conflict - retry by redirecting back (middleware will refresh cart)
      return res.redirect('/cart?error=' + encodeURIComponent('Cart was updated, please try again'));
    }

    res.redirect('/?error=' + encodeURIComponent('Failed to add item to cart'));
  }
});

/**
 * Update line item quantity
 */
router.post('/update', ensureCart, async (req, res) => {
  try {
    const { lineItemId, quantity } = req.body;

    if (!lineItemId || !quantity) {
      return res.redirect('/cart?error=' + encodeURIComponent('Invalid request'));
    }

    const qty = parseInt(quantity);
    if (qty < 1) {
      return res.redirect('/cart?error=' + encodeURIComponent('Quantity must be at least 1'));
    }

    console.log('Updating line item:', lineItemId, 'to quantity:', qty);

    const updatedCart = await cartService.updateLineItem(
      req.session.cartId,
      lineItemId,
      req.session.cartVersion,
      qty
    );

    req.session.cartVersion = updatedCart.version;

    console.log('Line item updated, new version:', updatedCart.version);

    res.redirect('/cart?success=' + encodeURIComponent('Cart updated'));
  } catch (error) {
    console.error('Error updating cart:', error.message);

    if (error.message === 'CART_VERSION_CONFLICT') {
      return res.redirect('/cart?error=' + encodeURIComponent('Cart was updated, please try again'));
    }

    res.redirect('/cart?error=' + encodeURIComponent('Failed to update cart'));
  }
});

/**
 * Remove line item from cart
 */
router.post('/remove', ensureCart, async (req, res) => {
  try {
    const { lineItemId } = req.body;

    if (!lineItemId) {
      return res.redirect('/cart?error=' + encodeURIComponent('Invalid request'));
    }

    console.log('Removing line item:', lineItemId);

    const updatedCart = await cartService.removeLineItem(
      req.session.cartId,
      lineItemId,
      req.session.cartVersion
    );

    req.session.cartVersion = updatedCart.version;

    console.log('Line item removed, new version:', updatedCart.version);

    res.redirect('/cart?success=' + encodeURIComponent('Item removed from cart'));
  } catch (error) {
    console.error('Error removing item:', error.message);

    if (error.message === 'CART_VERSION_CONFLICT') {
      return res.redirect('/cart?error=' + encodeURIComponent('Cart was updated, please try again'));
    }

    res.redirect('/cart?error=' + encodeURIComponent('Failed to remove item'));
  }
});

module.exports = router;
