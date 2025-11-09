require('dotenv').config();
const express = require('express');
const session = require('express-session');
const path = require('path');

const app = express();
const port = process.env.PORT || 3000;

// Import routes
const indexRoutes = require('./src/routes/index');
const cartRoutes = require('./src/routes/cart');
const checkoutRoutes = require('./src/routes/checkout');

// View engine setup
app.set('view engine', 'ejs');
app.set('views', path.join(__dirname, 'views'));

// Middleware
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Session configuration
app.use(session({
  secret: process.env.SESSION_SECRET || 'november-wine-tasting-secret',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 1000 * 60 * 60 * 24 * 7 // 7 days
  }
}));

// Routes
app.use('/', indexRoutes);
app.use('/cart', cartRoutes);
app.use('/checkout', checkoutRoutes);

// Error handling middleware
app.use((err, req, res, next) => {
  console.error('Error:', err.stack);
  res.status(500).send('Something went wrong!');
});

// 404 handler
app.use((req, res) => {
  res.status(404).send('Page not found');
});

// Start server
app.listen(port, () => {
  console.log('='.repeat(60));
  console.log('November Wine Tasting E-commerce Website');
  console.log('='.repeat(60));
  console.log(`Server running at http://localhost:${port}`);
  console.log(`Environment: ${process.env.ENVIRONMENT || 'development'}`);
  console.log(`Brand: ${process.env.BRAND_KEY}`);
  console.log(`API: ${process.env.API_BASE_URL}`);
  console.log('='.repeat(60));
  console.log('Press Ctrl+C to stop the server');
  console.log('='.repeat(60));
});
