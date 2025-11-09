const express = require('express');
const router = express.Router();
const productService = require('../services/productService');
const { loadCartSummary } = require('../middleware/cartMiddleware');

/**
 * Home page - Display featured wines from November tasting event
 */
router.get('/', loadCartSummary, async (req, res) => {
  try {
    const brandKey = process.env.BRAND_KEY;
    const featuredProductCodes = process.env.FEATURED_PRODUCTS.split(',').map(code => code.trim());

    console.log('Fetching featured products:', featuredProductCodes);

    // Fetch all featured products
    const products = await productService.getProducts(brandKey, featuredProductCodes);

    res.render('pages/home', {
      products,
      cartCount: req.cart.itemCount,
      error: req.query.error,
      success: req.query.success
    });
  } catch (error) {
    console.error('Error loading home page:', error.message);
    res.render('pages/home', {
      products: [],
      cartCount: 0,
      error: 'Failed to load products. Please try again later.',
      success: null
    });
  }
});

module.exports = router;
