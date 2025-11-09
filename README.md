# November Wine Tasting E-commerce Website

A modern, responsive e-commerce website built with Express.js and integrated with Direct Wines (Laithwaites) APIs. This site allows customers who attended the November Wine Tasting event to purchase featured wines from the collection.

## Features

- **Product Catalog**: Display wines from the November tasting event with detailed information
- **Shopping Cart**: Full cart management with Direct Wines Cart API integration
- **Responsive Design**: Modern UI built with Tailwind CSS
- **Single Wines & Mixed Cases**: Supports both individual bottles and wine cases
- **Session-based Cart**: Persistent shopping cart across page visits
- **Checkout Flow**: Complete checkout process with order confirmation

## Technology Stack

- **Backend**: Express.js (Node.js)
- **View Engine**: EJS templates
- **Styling**: Tailwind CSS
- **API Integration**: Direct Wines RESTful APIs (Product, Cart, Checkout)
- **Session Management**: express-session

## Project Structure

```
my-app-v1/
├── app.js                          # Main application entry point
├── package.json                    # Dependencies and scripts
├── .env                            # Environment configuration (not in git)
├── src/
│   ├── routes/                     # Express route handlers
│   │   ├── index.js               # Home page route
│   │   ├── cart.js                # Cart routes
│   │   └── checkout.js            # Checkout routes
│   ├── services/                   # API service layer
│   │   ├── productService.js      # Direct Wines Product API
│   │   ├── cartService.js         # Direct Wines Cart API
│   │   └── checkoutService.js     # Direct Wines Checkout API
│   └── middleware/                 # Express middleware
│       └── cartMiddleware.js      # Cart session management
├── views/                          # EJS templates
│   ├── partials/                   # Reusable components
│   │   ├── header.ejs
│   │   └── footer.ejs
│   └── pages/                      # Page templates
│       ├── home.ejs               # Product listing page
│       ├── cart.ejs               # Shopping cart page
│       ├── checkout.ejs           # Checkout form
│       └── order-success.ejs      # Order confirmation
└── public/                         # Static assets
    ├── css/
    │   ├── input.css              # Tailwind source
    │   └── styles.css             # Compiled CSS
    └── images/
```

## Setup Instructions

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Configuration

The `.env` file is already configured for the SIT testing environment:

```env
# Environment
API_BASE_URL=https://sit.api.directwines.com
ENVIRONMENT=sit

# Brand Configuration
BRAND_KEY=uklait

# API Credentials (SIT Testing)
PRODUCT_API_KEY=ueRb7NmDqv1Y5yCeSPrPe39TSkyAATvD9NsU0xD0
CART_CHECKOUT_TOKEN=checkoutSitUKLAITManageDeveloper_test

# Featured Products
FEATURED_PRODUCTS=8257323,8257724,M10511

# Session
SESSION_SECRET=november-wine-tasting-secret-2024
PORT=3000
```

### 3. Build Tailwind CSS

```bash
npm run build:css
```

### 4. Start the Server

```bash
npm start
```

Or for development with auto-reload:

```bash
npm run dev
```

The website will be available at: `http://localhost:3000`

## Available Scripts

- `npm start` - Start the production server
- `npm run dev` - Start development server with nodemon
- `npm run build:css` - Build Tailwind CSS (production)
- `npm run watch:css` - Watch and rebuild Tailwind CSS on changes

## API Integration

This website integrates with three Direct Wines APIs:

### Product API
- Fetches product details by SKU code
- Handles both single wines and mixed cases
- Parses localized product names and descriptions

### Cart API
- Creates anonymous shopping carts
- Adds/updates/removes line items
- Manages cart versions (optimistic concurrency control)
- Auto-calculates shipping costs

### Checkout API
- Processes payments and creates orders
- Supports multiple payment methods
- Handles 3D Secure authentication
- Provides idempotency for safe retries

## Featured Products

The website currently displays three sample products from the SIT environment:

1. **Cabalié** (SKU: 8257323) - Single wine
2. **The Black Stump Durif Shiraz** (SKU: 8257724) - Single wine
3. **Luxury Christmas Showcase** (SKU: M10511) - Mixed case with 12 wines

To change the featured products, update the `FEATURED_PRODUCTS` variable in `.env` with comma-separated SKU codes.

## Customization

### Adding Your Own Products

1. Obtain SKU codes for your wines from Direct Wines
2. Update `.env`:
   ```env
   FEATURED_PRODUCTS=YOUR_SKU1,YOUR_SKU2,YOUR_SKU3
   ```
3. Restart the server

### Changing Brand

To use a different Direct Wines brand:

1. Update `BRAND_KEY` in `.env`:
   - `uklait` - UK Laithwaites
   - `us4s` - US Firstleaf
   - `auwp` - Australia Wine People

2. Ensure you have the correct API credentials for that brand

### Styling Customization

The site uses a custom burgundy color scheme defined in `tailwind.config.js`. To customize:

1. Edit `tailwind.config.js` to change colors
2. Modify `public/css/input.css` for custom CSS
3. Run `npm run build:css` to rebuild

## Important Notes

### SIT Testing Environment

- This is configured for the **SIT (testing) environment**
- Uses static test credentials (not for production)
- Some features may behave differently than production

### Cart Version Management

The Direct Wines Cart API uses optimistic concurrency control:

- Every cart operation requires the current version number
- Version numbers increment unpredictably (not sequentially)
- Always use the version from the most recent API response
- Version conflicts trigger a retry mechanism

### Payment Processing

The current checkout implementation simulates payment processing:

- For production, integrate with a real payment gateway
- Obtain payment tokens before calling the Checkout API
- The Checkout API expects tokenized payment methods

## Production Deployment

To deploy to production:

1. **Update Environment**:
   - Change `API_BASE_URL` to `https://prod.api.directwines.com`
   - Set `ENVIRONMENT=production`

2. **OAuth Integration**:
   - Production requires OAuth 2.0 authentication
   - Contact Direct Wines API team for OAuth credentials
   - Implement token refresh logic (tokens expire in 5-10 minutes)

3. **Payment Gateway**:
   - Integrate with a PCI-compliant payment gateway
   - Obtain real payment tokens for checkout
   - Implement 3D Secure authentication flow

4. **Security**:
   - Use a strong `SESSION_SECRET`
   - Enable HTTPS (`cookie.secure = true`)
   - Remove WAF bypass header (SIT testing only)

5. **Get Production Credentials**:
   - Contact Direct Wines API team for production API keys
   - Obtain OAuth client ID and secret from Curity team

## Troubleshooting

### Products Not Loading

- Check that `FEATURED_PRODUCTS` in `.env` contains valid SKU codes
- Verify `PRODUCT_API_KEY` is correct
- Check server logs for API errors

### Cart Errors

- Cart version conflicts are normal - the middleware handles retries
- If persistent issues, clear browser cookies to reset session

### Styling Issues

- Run `npm run build:css` to rebuild Tailwind CSS
- Check that `/css/styles.css` is being served correctly
- Clear browser cache

## Support & Documentation

- **Direct Wines API Documentation**: See `references/api-documentation.md` in the laithwaites-wine-builder skill
- **Swagger Specs**:
  - [Product API](https://app.swaggerhub.com/apis-docs/Direct_Wines/digital-commerce_product_api/)
  - [Cart API](https://app.swaggerhub.com/apis-docs/Direct_Wines/cart-api/)
  - [Checkout API v0.3.0](https://app.swaggerhub.com/apis-docs/Direct_Wines/checkout-api/0.3.0)

## License

ISC
