import pool from '../../config/db.config.js';

const Coupon = {
  async findAllActive() {
    try {
      const query = `
        SELECT *
        FROM coupons
        WHERE is_active = 1
          AND (start_date IS NULL OR start_date <= CURDATE())
          AND (end_date IS NULL OR end_date >= CURDATE())
        ORDER BY coupon_id DESC
      `;
      const [rows] = await pool.execute(query);

      return rows.map(row => ({
        coupon_id: row.coupon_id,
        code: row.code,
        discount_type: row.discount_type,
        discount_value: row.discount_value,
        min_order_value: row.min_order_value,
        start_date: row.start_date,
        end_date: row.end_date,
        usage_limit: row.usage_limit,
        used_count: row.used_count || 0,
        is_active: row.is_active,
        created_at: row.created_at,
        updated_at: row.updated_at
      }));
    } catch (err) {
      console.error('findAllActive error:', err);
      throw err;
    }
  },

  async findAll({ page = 1, limit = 20, is_active } = {}) {
    const offset = (page - 1) * limit;
    let query = 'SELECT * FROM coupons WHERE 1=1';
    const params = [];

    if (is_active !== undefined) {
      query += ' AND is_active = ?';
      params.push(is_active ? 1 : 0);
    }
    query += ` ORDER BY coupon_id DESC LIMIT ? OFFSET ?`;
    params.push(parseInt(limit), parseInt(offset));

    const [rows] = await pool.execute(query, params);

    let countQuery = 'SELECT COUNT(*) as total FROM coupons WHERE 1=1';
    const countParams = [];
    if (is_active !== undefined) {
      countQuery += ' AND is_active = ?';
      countParams.push(is_active ? 1 : 0);
    }
    const [countResult] = await pool.execute(countQuery, countParams);

    return {
      coupons: rows,
      pagination: {
        total: countResult[0].total,
        page: parseInt(page),
        limit: parseInt(limit),
        totalPages: Math.ceil(countResult[0].total / limit)
      }
    };
  },

  async findById(couponId) {
    const [rows] = await pool.execute('SELECT * FROM coupons WHERE coupon_id = ?', [couponId]);
    return rows[0] || null;
  },

  async findByCode(code) {
    const [rows] = await pool.execute('SELECT * FROM coupons WHERE code = ?', [code.trim().toUpperCase()]);
    return rows[0] || null;
  },

  async create({ code, discount_type, discount_value, min_order_value = 0, start_date = null, end_date = null, usage_limit = null, is_active = 1 }) {
    const [result] = await pool.execute(
      `INSERT INTO coupons 
      (code, discount_type, discount_value, min_order_value, start_date, end_date, usage_limit, is_active, used_count)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?, 0)`,
      [code.toUpperCase(), discount_type, discount_value, min_order_value, start_date, end_date, usage_limit, is_active]
    );
    return this.findById(result.insertId);
  },

  async update(couponId, data) {
    const updates = [];
    const params = [];
    const allowed = ['code', 'discount_type', 'discount_value', 'min_order_value', 'start_date', 'end_date', 'usage_limit', 'is_active', 'is_first_order', 'user_id'];
    for (const key of allowed) {
      if (data[key] !== undefined) {
        updates.push(`${key} = ?`);
        if (key === 'code') params.push(data[key].toUpperCase());
        else params.push(data[key]);
      }
    }
    if (!updates.length) return this.findById(couponId);
    params.push(couponId);
    await pool.execute(`UPDATE coupons SET ${updates.join(', ')} WHERE coupon_id = ?`, params);
    return this.findById(couponId);
  },

  async delete(couponId) {
    const [result] = await pool.execute('DELETE FROM coupons WHERE coupon_id = ?', [couponId]);
    return result.affectedRows > 0;
  },

  async toggleStatus(couponId) {
    await pool.execute('UPDATE coupons SET is_active = NOT is_active WHERE coupon_id = ?', [couponId]);
    return this.findById(couponId);
  },

  async validateCoupon(code, orderAmount, userId = null) {
    try {
      const [rows] = await pool.execute(
        `SELECT * FROM coupons 
         WHERE code = ? 
         AND is_active = 1 
         AND (start_date IS NULL OR start_date <= CURDATE())
         AND (end_date IS NULL OR end_date >= CURDATE())
         AND (usage_limit IS NULL OR used_count < usage_limit)`,
        [code.toUpperCase()]
      );
      if (!rows.length) return { valid: false, message: 'Mã giảm giá không hợp lệ hoặc đã hết lượt' };

      const coupon = rows[0];

      if (coupon.is_first_order && userId) {
        const [orders] = await pool.execute('SELECT COUNT(*) as cnt FROM orders WHERE user_id = ?', [userId]);
        if (orders[0].cnt > 0) return { valid: false, message: 'Mã giảm giá chỉ áp dụng cho đơn hàng đầu tiên' };
      }

      if (coupon.min_order_value && orderAmount < coupon.min_order_value) {
        return { valid: false, message: `Đơn hàng tối thiểu ${coupon.min_order_value}đ để áp dụng mã` };
      }

      let discount_amount = 0;
      if (coupon.discount_type === 'percent') discount_amount = orderAmount * coupon.discount_value / 100;
      else discount_amount = Math.min(coupon.discount_value, orderAmount);

      return { valid: true, coupon, discount_amount, final_amount: orderAmount - discount_amount };
    } catch (err) {
      console.error('validateCoupon error:', err);
      return { valid: false, message: 'Lỗi khi kiểm tra mã giảm giá' };
    }
  },

  async applyCoupon({ coupon_id, user_id, order_id }) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      await connection.execute(
        `INSERT INTO coupon_usages (coupon_id, user_id, order_id, used_at)
       VALUES (?, ?, ?, NOW())`,
        [coupon_id, user_id, order_id]
      );

      await connection.execute(
        `UPDATE coupons
       SET used_count = used_count + 1
       WHERE coupon_id = ?`,
        [coupon_id]
      );

      await connection.commit();
    } catch (err) {
      await connection.rollback();
      throw err;
    } finally {
      connection.release();
    }
  },

  async revertCoupon(couponId) {
    await pool.execute(
      'UPDATE coupons SET used_count = GREATEST(0, used_count - 1) WHERE coupon_id = ? LIMIT 1',
      [couponId]
    );
    return this.findById(couponId);
  },

  async getStatistics(couponId) {
    const coupon = await this.findById(couponId);
    if (!coupon) return null;
    const used = Number(coupon.used_count || 0);
    const remaining = coupon.usage_limit ? Math.max(0, coupon.usage_limit - used) : 'unlimited';
    const usagePercentage = coupon.usage_limit ? ((used / coupon.usage_limit) * 100).toFixed(2) : 0;
    return { ...coupon, remaining_usage: remaining, usage_percentage: parseFloat(usagePercentage), status: coupon.is_active ? 'active' : 'inactive' };
  }
};

export default Coupon;
