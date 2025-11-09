const fetch = require('node-fetch');

class ProductService {
  constructor() {
    this.baseUrl = process.env.API_BASE_URL;
    this.apiKey = process.env.PRODUCT_API_KEY;
    this.wafBypassSecret = process.env.WAF_BYPASS_SECRET;
  }

  /**
   * Fetch a product by SKU code
   * @param {string} brandKey - Brand identifier (e.g., 'uklait', 'us4s')
   * @param {string} itemCode - Product SKU code
   * @returns {Promise<Object>} Product data
   */
  async getProduct(brandKey, itemCode) {
    const url = `${this.baseUrl}/products/in-brand/${brandKey}/${itemCode}`;

    const headers = {
      'x-api-key': this.apiKey,
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    };

    // Add WAF bypass header for SIT testing
    if (this.wafBypassSecret) {
      headers['x-dw-trust-ip-header-shared-secret'] = this.wafBypassSecret;
    }

    try {
      const response = await fetch(url, {
        method: 'GET',
        headers
      });

      if (!response.ok) {
        throw new Error(`Product API error: ${response.status} ${response.statusText}`);
      }

      const product = await response.json();
      return this.enrichProductData(product);
    } catch (error) {
      console.error(`Error fetching product ${itemCode}:`, error.message);
      throw error;
    }
  }

  /**
   * Fetch multiple products by SKU codes
   * @param {string} brandKey - Brand identifier
   * @param {string[]} itemCodes - Array of SKU codes
   * @returns {Promise<Object[]>} Array of product data
   */
  async getProducts(brandKey, itemCodes) {
    const productPromises = itemCodes.map(code =>
      this.getProduct(brandKey, code).catch(err => {
        console.error(`Failed to fetch product ${code}:`, err.message);
        return null;
      })
    );

    const products = await Promise.all(productPromises);
    return products.filter(p => p !== null);
  }

  /**
   * Enrich product data with parsed and formatted information
   * @param {Object} product - Raw product data from API
   * @returns {Object} Enriched product data
   */
  enrichProductData(product) {
    const enriched = { ...product };

    // Parse localized product name (get English version)
    if (product.productName && Array.isArray(product.productName)) {
      const englishName = product.productName.find(n => n.key === 'en-GB' || n.key === 'en-US');
      enriched.displayName = englishName ? englishName.value : product.productName[0]?.value || 'Unnamed Product';
    }

    // Parse localized description
    if (product.descriptions && Array.isArray(product.descriptions)) {
      const englishDesc = product.descriptions.find(d => d.key === 'en-GB' || d.key === 'en-US');
      enriched.displayDescription = englishDesc ? englishDesc.value : product.descriptions[0]?.value || '';
    }

    // Determine product type and extract pricing/stock info
    enriched.type = product.productType; // 'Wine' or 'Case'

    if (product.skus && product.skus.length > 0) {
      const sku = product.skus[0];
      enriched.price = sku.salePrice || sku.memberPrice || sku.vppPrice || null;
      enriched.originalPrice = sku.memberPrice || sku.vppPrice || null;
      enriched.inStock = product.inventoryInfo?.availabilityStatus === 'in_stock';
      enriched.itemCode = sku.itemCode;

      // Handle mixed cases
      if (product.productType === 'Case' && sku.referencedSkus) {
        enriched.wines = sku.referencedSkus.map(ref => {
          const wine = ref.expandedItem;
          return {
            itemCode: wine.skus?.[0]?.itemCode,
            name: this.getLocalizedValue(wine.productName),
            vintage: wine.vintage,
            region: wine.region,
            inStock: wine.inventoryInfo?.availabilityStatus === 'in_stock',
            image: wine.images?.[0]?.url
          };
        });
        enriched.allWinesInStock = enriched.wines.every(w => w.inStock);
      }
    }

    // Extract image
    if (product.images && product.images.length > 0) {
      enriched.imageUrl = product.images[0].url;
    }

    return enriched;
  }

  /**
   * Get localized value from array of key-value pairs
   * @param {Array} localizedArray - Array of {key, value} objects
   * @returns {string} Localized value
   */
  getLocalizedValue(localizedArray) {
    if (!Array.isArray(localizedArray)) return '';
    const english = localizedArray.find(item => item.key === 'en-GB' || item.key === 'en-US');
    return english ? english.value : localizedArray[0]?.value || '';
  }

  /**
   * Validate compliance for a product (US market)
   * @param {string} brandKey - Brand identifier
   * @param {string} itemCode - Product SKU code
   * @param {string} stateCode - US state code
   * @param {string} complianceType - Type of compliance check
   * @returns {Promise<Object>} Compliance validation result
   */
  async validateCompliance(brandKey, itemCode, stateCode, complianceType = 'SHIPPING') {
    const url = `${this.baseUrl}/products/in-brand/${brandKey}/${itemCode}/compliance`;

    const headers = {
      'x-api-key': this.apiKey,
      'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
      'Accept': 'application/json',
      'Content-Type': 'application/json'
    };

    if (this.wafBypassSecret) {
      headers['x-dw-trust-ip-header-shared-secret'] = this.wafBypassSecret;
    }

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers,
        body: JSON.stringify({
          stateCode,
          complianceType
        })
      });

      if (!response.ok) {
        throw new Error(`Compliance API error: ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error(`Error validating compliance for ${itemCode}:`, error.message);
      throw error;
    }
  }
}

module.exports = new ProductService();
