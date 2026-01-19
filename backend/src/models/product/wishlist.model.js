import pool from '../../config/db.config.js';

const Wishlist = {
  async addItem(userId, productId) {
    try {
      const [products] = await pool.execute(
        'SELECT product_id, name, is_active FROM products WHERE product_id = ?',
        [productId]
      );

      if (products.length === 0) {
        throw new Error('Sản phẩm không tồn tại');
      }

      if (!products[0].is_active) {
        throw new Error('Sản phẩm không còn kinh doanh');
      }

      const [existing] = await pool.execute(
        'SELECT * FROM wishlists WHERE user_id = ? AND product_id = ?',
        [userId, productId]
      );

      if (existing.length > 0) {
        return { message: 'Sản phẩm đã có trong danh sách yêu thích', item: existing[0] };
      }

      const [result] = await pool.execute(
        'INSERT INTO wishlists (user_id, product_id) VALUES (?, ?)',
        [userId, productId]
      );

      return this.findById(result.insertId);
    } catch (error) {
      throw error;
    }
  },

  async removeItem(userId, productId) {
    const [result] = await pool.execute(
      'DELETE FROM wishlists WHERE user_id = ? AND product_id = ?',
      [userId, productId]
    );

    return result.affectedRows > 0;
  },

  async getUserWishlist(userId, { page = 1, limit = 20 } = {}) {
    const limitNum = Math.max(1, parseInt(limit));
    const pageNum = Math.max(1, parseInt(page));
    const offset = (pageNum - 1) * limitNum;

    const [items] = await pool.execute(
      `SELECT 
        w.wishlist_id,
        w.product_id,
        w.created_at,
        p.name,
        p.slug,
        p.price,
        p.description,
        p.stock_quantity,
        p.is_active,
        c.name as category_name,
        (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = 1 LIMIT 1) as image_url
      FROM wishlists w
      JOIN products p ON w.product_id = p.product_id
      JOIN categories c ON p.category_id = c.category_id
      WHERE w.user_id = ?
      GROUP BY w.wishlist_id, w.product_id, w.created_at, p.product_id, c.category_id
      ORDER BY w.created_at DESC
      LIMIT ${limitNum} OFFSET ${offset}`,
      [userId]
    );

    const [countResult] = await pool.execute(
      'SELECT COUNT(*) as total FROM wishlists WHERE user_id = ?',
      [userId]
    );

    return {
      items,
      pagination: {
        total: countResult[0].total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(countResult[0].total / limitNum)
      }
    };
  },

  async isInWishlist(userId, productId) {
    const [rows] = await pool.execute(
      'SELECT wishlist_id FROM wishlists WHERE user_id = ? AND product_id = ?',
      [userId, productId]
    );

    return rows.length > 0;
  },

  async findById(wishlistId) {
    const [rows] = await pool.execute(
      `SELECT 
        w.*,
        p.name,
        p.slug,
        p.price,
        p.description,
        (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = 1 LIMIT 1) as image_url
      FROM wishlists w
      JOIN products p ON w.product_id = p.product_id
      WHERE w.wishlist_id = ?`,
      [wishlistId]
    );

    return rows[0] || null;
  },

  async clearWishlist(userId) {
    const [result] = await pool.execute(
      'DELETE FROM wishlists WHERE user_id = ?',
      [userId]
    );

    return result.affectedRows;
  },

  async getWishlistCount(userId) {
    const [rows] = await pool.execute(
      'SELECT COUNT(*) as count FROM wishlists WHERE user_id = ?',
      [userId]
    );

    return rows[0].count;
  },

  async moveToCart(userId, wishlistIds = []) {
    const connection = await pool.getConnection();
    
    try {
      await connection.beginTransaction();

      const [carts] = await connection.execute(
        'SELECT cart_id FROM carts WHERE user_id = ?',
        [userId]
      );

      let cartId;
      if (carts.length === 0) {
        const [cartResult] = await connection.execute(
          'INSERT INTO carts (user_id) VALUES (?)',
          [userId]
        );
        cartId = cartResult.insertId;
      } else {
        cartId = carts[0].cart_id;
      }

      const whereClause = wishlistIds.length > 0 
        ? `w.user_id = ? AND w.wishlist_id IN (${wishlistIds.map(() => '?').join(',')})`
        : 'w.user_id = ?';
      
      const params = wishlistIds.length > 0 ? [userId, ...wishlistIds] : [userId];

      const [items] = await connection.execute(
        `SELECT w.product_id, p.price 
         FROM wishlists w
         JOIN products p ON w.product_id = p.product_id
         WHERE ${whereClause}`,
        params
      );

      for (const item of items) {
        const [existing] = await connection.execute(
          'SELECT * FROM cart_items WHERE cart_id = ? AND product_id = ?',
          [cartId, item.product_id]
        );

        if (existing.length > 0) {
          await connection.execute(
            'UPDATE cart_items SET quantity = quantity + 1 WHERE cart_id = ? AND product_id = ?',
            [cartId, item.product_id]
          );
        } else {
          await connection.execute(
            'INSERT INTO cart_items (cart_id, product_id, quantity, unit_price) VALUES (?, ?, 1, ?)',
            [cartId, item.product_id, item.price]
          );
        }
      }

      if (wishlistIds.length > 0) {
        await connection.execute(
          `DELETE FROM wishlists WHERE user_id = ? AND wishlist_id IN (${wishlistIds.map(() => '?').join(',')})`,
          [userId, ...wishlistIds]
        );
      } else {
        await connection.execute(
          'DELETE FROM wishlists WHERE user_id = ?',
          [userId]
        );
      }

      await connection.commit();
      return { message: 'Các mặt hàng đã được thêm vào giỏ hàng thành công.', count: items.length };
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  }
};

export default Wishlist;
