const fetch = require('node-fetch');

class CartService {
  constructor() {
    this.baseUrl = process.env.API_BASE_URL;
    this.token = process.env.CART_CHECKOUT_TOKEN;
    this.wafBypassSecret = process.env.WAF_BYPASS_SECRET;
  }

  /**
   * Get headers for Cart API requests
   * @returns {Object} Headers object
   */
  getHeaders() {
    const headers = {
      'Authorization': `Bearer ${this.token}`,
      'Content-Type': 'application/json',
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'application/json'
    };

    if (this.wafBypassSecret) {
      headers['x-dw-trust-ip-header-shared-secret'] = this.wafBypassSecret;
    }

    return headers;
  }

  /**
   * Create a new cart
   * @returns {Promise<Object>} Cart data with cartId and version
   */
  async createCart() {
    const url = `${this.baseUrl}/carts/me`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({}) // SIT environment requires empty body
      });

      if (!response.ok) {
        const errorText = await response.text();
        throw new Error(`Cart creation failed: ${response.status} - ${errorText}`);
      }

      const cart = await response.json();
      console.log('Cart created:', cart.id, 'version:', cart.version);
      return cart;
    } catch (error) {
      console.error('Error creating cart:', error.message);
      throw error;
    }
  }

  /**
   * Get cart by ID
   * @param {string} cartId - Cart identifier
   * @returns {Promise<Object>} Cart data
   */
  async getCart(cartId) {
    const url = `${this.baseUrl}/carts/me/${cartId}`;

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers: this.getHeaders()
      });

      if (!response.ok) {
        if (response.status === 404) {
          return null; // Cart not found
        }
        throw new Error(`Get cart failed: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('Error getting cart:', error.message);
      throw error;
    }
  }

  /**
   * Add items to cart
   * @param {string} cartId - Cart identifier
   * @param {number} version - Current cart version
   * @param {Array} items - Items to add [{itemCode, quantity}]
   * @returns {Promise<Object>} Updated cart data
   */
  async addItems(cartId, version, items) {
    const url = `${this.baseUrl}/carts/me/${cartId}/items`;

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify({
          version,
          items: items.map(item => ({
            itemCode: item.itemCode,
            quantity: item.quantity || 1
          }))
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));

        // Handle version conflict - need to retry with latest version
        if (response.status === 409) {
          console.warn('Version conflict detected, please retry with latest cart version');
          throw new Error('CART_VERSION_CONFLICT');
        }

        throw new Error(`Add items failed: ${response.status} - ${JSON.stringify(errorData)}`);
      }

      const cart = await response.json();
      console.log('Items added, new version:', cart.version);
      return cart;
    } catch (error) {
      console.error('Error adding items to cart:', error.message);
      throw error;
    }
  }

  /**
   * Update line item quantity
   * @param {string} cartId - Cart identifier
   * @param {string} lineItemId - Line item identifier
   * @param {number} version - Current cart version
   * @param {number} quantity - New quantity
   * @returns {Promise<Object>} Updated cart data
   */
  async updateLineItem(cartId, lineItemId, version, quantity) {
    const url = `${this.baseUrl}/carts/me/${cartId}/items/${lineItemId}`;

    try {
      const response = await fetch(url, {
        method: 'PATCH',
        headers: this.getHeaders(),
        body: JSON.stringify({
          version,
          quantity
        })
      });

      if (!response.ok) {
        if (response.status === 409) {
          throw new Error('CART_VERSION_CONFLICT');
        }
        throw new Error(`Update line item failed: ${response.status}`);
      }

      const cart = await response.json();
      console.log('Line item updated, new version:', cart.version);
      return cart;
    } catch (error) {
      console.error('Error updating line item:', error.message);
      throw error;
    }
  }

  /**
   * Remove line item from cart
   * @param {string} cartId - Cart identifier
   * @param {string} lineItemId - Line item identifier
   * @param {number} version - Current cart version
   * @returns {Promise<Object>} Updated cart data
   */
  async removeLineItem(cartId, lineItemId, version) {
    const url = `${this.baseUrl}/carts/me/${cartId}/items/${lineItemId}?version=${version}`;

    try {
      const response = await fetch(url, {
        method: 'DELETE',
        headers: this.getHeaders()
      });

      if (!response.ok) {
        if (response.status === 409) {
          throw new Error('CART_VERSION_CONFLICT');
        }
        throw new Error(`Remove line item failed: ${response.status}`);
      }

      const cart = await response.json();
      console.log('Line item removed, new version:', cart.version);
      return cart;
    } catch (error) {
      console.error('Error removing line item:', error.message);
      throw error;
    }
  }

  /**
   * Get cart summary for display
   * @param {Object} cart - Cart data
   * @returns {Object} Cart summary
   */
  getCartSummary(cart) {
    if (!cart || !cart.lineItems) {
      return {
        itemCount: 0,
        subtotal: 0,
        shipping: 0,
        total: 0,
        items: []
      };
    }

    const items = cart.lineItems.map(item => ({
      id: item.id,
      itemCode: item.itemCode,
      name: item.name,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
      totalPrice: item.totalPrice,
      image: item.image
    }));

    const subtotal = cart.lineItems.reduce((sum, item) => sum + item.totalPrice, 0);
    const shipping = cart.shippingCost || 0;
    const total = subtotal + shipping;

    return {
      itemCount: cart.lineItems.reduce((sum, item) => sum + item.quantity, 0),
      subtotal,
      shipping,
      total,
      items
    };
  }
}

module.exports = new CartService();
