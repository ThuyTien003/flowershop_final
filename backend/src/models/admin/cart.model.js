import pool from '../../config/db.config.js';

const Cart = {
  async getOrCreateCart(userId, sessionId = null) {
    let cart;

    if (userId) {
      const [rows] = await pool.execute(
        'SELECT * FROM carts WHERE user_id = ?',
        [userId]
      );
      cart = rows[0];
    } else if (sessionId) {
      const [rows] = await pool.execute(
        'SELECT * FROM carts WHERE session_id = ?',
        [sessionId]
      );
      cart = rows[0];
    }

    if (!cart) {
      const [result] = await pool.execute(
        'INSERT INTO carts (user_id, session_id) VALUES (?, ?)',
        [userId, sessionId]
      );
      return this.findById(result.insertId);
    }

    return cart;
  },

  async findById(cartId) {
    const [rows] = await pool.execute(
      'SELECT * FROM carts WHERE cart_id = ?',
      [cartId]
    );
    return rows[0];
  },

  async getCartItems(cartId) {
    const [rows] = await pool.execute(`
      SELECT 
        ci.*,
        p.name,
        p.slug,
        p.price as current_price,
        p.stock_quantity,
        pi.image_url
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.product_id
      LEFT JOIN product_images pi ON p.product_id = pi.product_id AND pi.is_primary = 1
      WHERE ci.cart_id = ?
      ORDER BY ci.cart_item_id DESC
    `, [cartId]);
    return rows;
  },

  async addItem(cartId, productId, quantity, unitPrice) {
    const [existingItems] = await pool.execute(
      'SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ?',
      [cartId, productId]
    );

    if (existingItems.length > 0) {
      const newQuantity = existingItems[0].quantity + quantity;
      return this.updateItemQuantity(cartId, productId, newQuantity);
    } else {
      const [result] = await pool.execute(
        'INSERT INTO cart_items (cart_id, product_id, quantity, unit_price) VALUES (?, ?, ?, ?)',
        [cartId, productId, quantity, unitPrice]
      );

      await pool.execute(
        'UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE cart_id = ?',
        [cartId]
      );

      return this.getCartItemById(result.insertId);
    }
  },

  //LẤY 1 SẢN PHẨM TRONG GIỎ (để check tồn kho)
  async getItem(cartId, productId) {
    const [rows] = await pool.execute(
      `
      SELECT *
      FROM cart_items
      WHERE cart_id = ? AND product_id = ?
      LIMIT 1
      `,
      [cartId, productId]
    );

    return rows.length ? rows[0] : null;
  },

  async updateItemQuantity(cartId, productId, quantity) {
    if (quantity <= 0) {
      return this.removeItem(cartId, productId);
    }

    await pool.execute(
      'UPDATE cart_items SET quantity = ? WHERE cart_id = ? AND product_id = ?',
      [quantity, cartId, productId]
    );

    await pool.execute(
      'UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE cart_id = ?',
      [cartId]
    );

    const [rows] = await pool.execute(
      'SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ?',
      [cartId, productId]
    );
    return rows[0];
  },

  async removeItem(cartId, productId) {
    const [result] = await pool.execute(
      'DELETE FROM cart_items WHERE cart_id = ? AND product_id = ?',
      [cartId, productId]
    );

    await pool.execute(
      'UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE cart_id = ?',
      [cartId]
    );

    return result.affectedRows > 0;
  },

  async getCartItemById(cartItemId) {
    const [rows] = await pool.execute(`
      SELECT 
        ci.*,
        p.name,
        p.slug,
        p.price as current_price,
        p.stock_quantity,
        pi.image_url
      FROM cart_items ci
      JOIN products p ON ci.product_id = p.product_id
      LEFT JOIN product_images pi ON p.product_id = pi.product_id AND pi.is_primary = 1
      WHERE ci.cart_item_id = ?
    `, [cartItemId]);
    return rows[0];
  },

  async getCartTotal(cartId) {
    const [rows] = await pool.execute(`
      SELECT 
        COUNT(*) as total_items,
        COALESCE(SUM(quantity), 0) as total_quantity,
        COALESCE(SUM(quantity * unit_price), 0) as total_amount
      FROM cart_items 
      WHERE cart_id = ?
    `, [cartId]);
    return rows[0];
  },

  async clearCart(cartId) {
    await pool.execute('DELETE FROM cart_items WHERE cart_id = ?', [cartId]);
    await pool.execute(
      'UPDATE carts SET updated_at = CURRENT_TIMESTAMP WHERE cart_id = ?',
      [cartId]
    );
    return true;
  },


};

export default Cart;