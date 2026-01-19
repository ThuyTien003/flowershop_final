import Coupon from '../../models/order/coupon.model.js';
import pool from '../../config/db.config.js';

const CouponController = {
  async checkCoupon({ coupon_code, order_amount = 0, user_id = null }) {
    const code = coupon_code.trim().toUpperCase();

    const [rows] = await pool.execute(`
      SELECT * FROM coupons
      WHERE code = ? AND is_active = 1
        AND (start_date IS NULL OR start_date <= NOW())
        AND (end_date IS NULL OR end_date >= NOW())
      LIMIT 1
    `, [code]);

    if (!rows || rows.length === 0) {
      return { valid: false, message: 'Mã giảm giá không tồn tại hoặc không hợp lệ' };
    }

    const coupon = rows[0];

    const remaining = coupon.usage_limit !== null
      ? Math.max(0, coupon.usage_limit - (coupon.used_count || 0))
      : null;

    if (remaining === 0) {
      return { valid: false, message: 'Mã giảm giá đã hết lượt', remaining: 0, coupon };
    }

    let used_by_user = false;
    if (user_id) {
      const [usedRows] = await pool.execute(
        `SELECT * FROM coupon_usages WHERE user_id = ? AND coupon_id = ?`,
        [user_id, coupon.coupon_id]
      );
      used_by_user = usedRows.length > 0;
      if (used_by_user) {
        return { valid: false, message: 'Bạn đã sử dụng mã này rồi', used_by_user, coupon, remaining };
      }
    }

    if (coupon.min_order_value && parseFloat(order_amount) < coupon.min_order_value) {
      return { valid: false, message: `Đơn hàng tối thiểu là ${coupon.min_order_value}`, coupon, remaining, used_by_user };
    }

    let discount_amount = 0;
    let final_amount = parseFloat(order_amount);
    if (order_amount > 0) {
      if (coupon.discount_type === 'percent') {
        discount_amount = final_amount * parseFloat(coupon.discount_value) / 100;
      } else if (coupon.discount_type === 'fixed') {
        discount_amount = parseFloat(coupon.discount_value);
      }
      discount_amount = Math.min(discount_amount, final_amount);
      final_amount = final_amount - discount_amount;
    }

    return {
      valid: true,
      message: 'Coupon hợp lệ',
      coupon,
      remaining,
      used_by_user,
      discount_amount,
      final_amount
    };
  },

  async getActiveCoupons(req, res) {
    try {
      const user_id = req.user?.id;

      const coupons = await Coupon.findAllActive();
      if (!coupons || coupons.length === 0) return res.json({ success: true, message: 'Không có mã giảm giá nào', data: [] });

      const data = await Promise.all(coupons.map(async coupon => {
        if (user_id) {
          // const result = await this.checkCoupon({ coupon_code: coupon.code, user_id });
          const result = await CouponController.checkCoupon({
  coupon_code,
  order_amount,
  user_id
});

          return {
            ...coupon,
            used_by_user: result.used_by_user || false,
            remaining: result.remaining
          };
        } else {
          const remaining = coupon.usage_limit !== null
            ? Math.max(0, coupon.usage_limit - (coupon.used_count || 0))
            : null;
          return { ...coupon, used_by_user: false, remaining };
        }
      }));

      res.json({ success: true, message: 'Lấy danh sách coupon thành công', data });
    } catch (err) {
      console.error('getActiveCoupons error:', err);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy danh sách coupon', error: err.message });
    }
  },

  async validateCoupon(req, res) {
    try {
      const { code, order_amount } = req.body;
      const user_id = req.user?.id;

      if (!code || isNaN(order_amount) || parseFloat(order_amount) <= 0) {
        return res.status(400).json({ success: false, message: 'Code và giá trị đơn hàng hợp lệ là bắt buộc' });
      }

      const checkCoupon = async ({ coupon_code, order_amount = 0, user_id = null }) => {
        const code = coupon_code.trim().toUpperCase();

        const [rows] = await pool.execute(`
          SELECT * FROM coupons
          WHERE code = ? AND is_active = 1
            AND (start_date IS NULL OR start_date <= NOW())
            AND (end_date IS NULL OR end_date >= NOW())
          LIMIT 1
        `, [code]);

        if (!rows || rows.length === 0) {
          return { valid: false, message: 'Mã giảm giá không tồn tại hoặc không hợp lệ' };
        }

        const coupon = rows[0];
        const remaining = coupon.usage_limit !== null
          ? Math.max(0, coupon.usage_limit - (coupon.used_count || 0))
          : null;

        if (remaining === 0) {
          return { valid: false, message: 'Mã giảm giá đã hết lượt sử dụng', remaining: 0, coupon };
        }

        let used_by_user = false;
        if (user_id) {
          const [usedRows] = await pool.execute(
            `SELECT * FROM coupon_usages WHERE user_id = ? AND coupon_id = ?`,
            [user_id, coupon.coupon_id]
          );
          used_by_user = usedRows.length > 0;
          if (used_by_user && !coupon.allow_multiple_use) {
            return { valid: false, message: 'Bạn đã sử dụng mã này rồi', used_by_user, coupon, remaining };
          }
        }

        if (coupon.min_order_value && parseFloat(order_amount) < coupon.min_order_value) {
          return { 
            valid: false, 
            message: `Đơn hàng tối thiểu ${new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(coupon.min_order_value)}`, 
            coupon, 
            remaining, 
            used_by_user 
          };
        }

        let discount_amount = 0;
        if (coupon.discount_type === 'percentage') {
          discount_amount = (parseFloat(order_amount) * parseFloat(coupon.discount_value)) / 100;
        } else {
          discount_amount = parseFloat(coupon.discount_value);
        }

        const final_amount = Math.max(0, parseFloat(order_amount) - discount_amount);

        return {
          valid: true,
          message: 'Mã giảm giá hợp lệ',
          coupon,
          discount_amount,
          final_amount,
          remaining,
          used_by_user
        };
      };

      const result = await checkCoupon({ coupon_code: code, order_amount: parseFloat(order_amount), user_id });

      if (!result.valid) return res.status(400).json({ success: false, valid: false, message: result.message, remaining: result.remaining, used_by_user: result.used_by_user });

      res.json({
        success: true,
        valid: true,
        message: 'Mã giảm giá hợp lệ',
        data: {
          coupon_id: result.coupon.coupon_id,
          code: result.coupon.code,
          discount_type: result.coupon.discount_type,
          discount_value: result.coupon.discount_value,
          discount_amount: result.discount_amount,
          final_amount: result.final_amount,
          remaining: result.remaining,
          used_by_user: result.used_by_user
        }
      });
    } catch (err) {
      console.error('Lỗi khi kiểm tra mã giảm giá:', err);
      res.status(500).json({ success: false, message: 'Lỗi khi kiểm tra mã giảm giá', error: err.message });
    }
  },

async applyCoupon(req, res) {
  const connection = await pool.getConnection();
  try {
    const user_id = req.user?.id;
    const { coupon_code, order_id, order_amount } = req.body;

    if (!user_id)
      return res.status(401).json({ success: false, message: 'Vui lòng đăng nhập' });

    if (!coupon_code || !order_id || !order_amount)
      return res.status(400).json({ success: false, message: 'Thiếu dữ liệu bắt buộc' });

    await connection.beginTransaction();

    // const result = await this.checkCoupon({ coupon_code, order_amount, user_id });
    const result = await CouponController.checkCoupon({
  coupon_code,
  order_amount,
  user_id
});

    if (!result.valid) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: result.message,
        remaining: result.remaining,
        used_by_user: result.used_by_user
      });
    }

    await connection.execute(
      `INSERT INTO coupon_usages (user_id, coupon_id, order_id, used_at)
       VALUES (?, ?, ?, NOW())`,
      [user_id, result.coupon.coupon_id, order_id]
    );

    const [updateResult] = await connection.execute(
      `UPDATE coupons
       SET used_count = used_count + 1
       WHERE coupon_id = ?
         AND (usage_limit IS NULL OR used_count < usage_limit)`,
      [result.coupon.coupon_id]
    );

    if (updateResult.affectedRows === 0) {
      await connection.rollback();
      return res.status(400).json({
        success: false,
        message: 'Coupon đã hết lượt sử dụng'
      });
    }

    await connection.commit();

    res.json({
      success: true,
      message: 'Áp dụng coupon thành công',
      data: {
        coupon_id: result.coupon.coupon_id,
        code: result.coupon.code,
        discount_type: result.coupon.discount_type,
        discount_value: result.coupon.discount_value,
        discount_amount: result.discount_amount,
        final_amount: result.final_amount,
        used_by_user: true,
        remaining: result.remaining !== null ? result.remaining - 1 : 'unlimited'
      }
    });

  } catch (err) {
    await connection.rollback();

    if (err.code === 'ER_DUP_ENTRY') {
      return res.status(400).json({
        success: false,
        message: 'Bạn đã sử dụng coupon này rồi'
      });
    }

    console.error('applyCoupon error:', err);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi áp dụng coupon',
      error: err.message
    });
  } finally {
    connection.release();
  }
},

  async getAllCoupons(req, res) {
    try {
      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 20;
      const offset = (page - 1) * limit;
      const { is_active, search, sortBy = 'coupon_id', sortOrder = 'DESC' } = req.query;
      
      const allowedSortColumns = [
        'coupon_id', 'code', 'discount_type', 'discount_value', 
        'min_order_value', 'max_discount_amount', 'start_date', 
        'end_date', 'usage_limit', 'used_count', 'is_active', 'created_at'
      ];
      const validSortOrder = ['ASC', 'DESC'].includes(sortOrder.toUpperCase()) ? sortOrder.toUpperCase() : 'DESC';
      const validSortBy = allowedSortColumns.includes(sortBy) ? sortBy : 'coupon_id';

      let query = 'FROM coupons';
      const params = [];
      const whereClauses = [];

      if (is_active !== undefined) {
        whereClauses.push('is_active = ?');
        params.push(is_active === 'true' ? 1 : 0);
      }

      if (search) {
        whereClauses.push('(code LIKE ? OR description LIKE ?)');
        const searchTerm = `%${search}%`;
        params.push(searchTerm, searchTerm);
      }

      if (whereClauses.length > 0) {
        query += ' WHERE ' + whereClauses.join(' AND ');
      }

      const countQuery = `SELECT COUNT(*) as total ${query.split('ORDER BY')[0]}`; 
      const [countResult] = await pool.query(countQuery, params);
      const total = countResult[0].total;

      query = `SELECT * ${query} ORDER BY ${validSortBy} ${validSortOrder} LIMIT ${limit} OFFSET ${offset}`;

      console.log('Executing query:', query);

      const [coupons] = await pool.query(query);

      res.json({
        success: true,
        message: 'Lấy danh sách coupon thành công',
        data: coupons,
        pagination: {
          total: parseInt(total),
          page,
          limit,
          totalPages: Math.ceil(total / limit)
        }
      });
    } catch (err) {
      console.error('getAllCoupons error:', err);
      res.status(500).json({
        success: false,
        message: 'Không thể lấy danh sách coupon',
        error: process.env.NODE_ENV === 'development' ? err.message : undefined
      });
    }
  },

  async getCouponById(req, res) {
    try {
      const { id } = req.params;
      const coupon = await Coupon.findById(id);
      if (!coupon) return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });
      res.json({ success: true, message: 'Lấy thông tin mã giảm giá thành công', data: coupon });
    } catch (err) {
      console.error('getCouponById error:', err);
      res.status(500).json({ success: false, message: 'Không thể lấy thông tin mã giảm giá', error: err.message });
    }
  },

  async createCoupon(req, res) {
    try {
      const { code, discount_type, discount_value, min_order_value = 0, start_date = null, end_date = null, usage_limit = null, description = '', is_first_order = false, user_id = null } = req.body;

      if (!code || !discount_type || !discount_value) return res.status(400).json({ success: false, message: 'Code, loại giảm giá và giá trị là bắt buộc' });

      let couponCode = code.toUpperCase();
      if (is_first_order && !code) {
        if (!user_id) return res.status(400).json({ success: false, message: 'User ID là bắt buộc để tạo mã giảm giá lần đầu' });
        couponCode = `FIRST${user_id.toString().padStart(6, '0')}`;
      }

      const existing = await Coupon.findByCode(couponCode);
      if (existing) return res.status(400).json({ success: false, message: 'Mã giảm giá đã tồn tại' });

      const newCoupon = await Coupon.create({
        code: couponCode,
        discount_type,
        discount_value: parseFloat(discount_value),
        min_order_value: parseFloat(min_order_value) || 0,
        start_date: start_date || new Date(),
        end_date: end_date || (is_first_order ? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000) : null),
        usage_limit: usage_limit ? parseInt(usage_limit) : (is_first_order ? 1 : null),
        description,
        is_active: true,
        is_first_order: !!is_first_order,
        user_id: is_first_order ? user_id : null
      });

      res.status(201).json({ success: true, message: 'Tạo mã giảm giá thành công', data: newCoupon });
    } catch (err) {
      console.error('createCoupon error:', err);
      res.status(500).json({ success: false, message: 'Không thể tạo mã giảm giá', error: err.message });
    }
  },

  async updateCoupon(req, res) {
    try {
      const { id } = req.params;
      const couponData = req.body;
      const existing = await Coupon.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });

      if (couponData.start_date) couponData.start_date = couponData.start_date.split('T')[0];
      if (couponData.end_date) couponData.end_date = couponData.end_date.split('T')[0];

      if (couponData.code && couponData.code !== existing.code) {
        const codeExists = await Coupon.findByCode(couponData.code);
        if (codeExists) return res.status(400).json({ success: false, message: 'Mã giảm giá đã tồn tại' });
      }

      const coupon = await Coupon.update(id, couponData);
      res.json({ success: true, message: 'Cập nhật mã giảm giá thành công', data: coupon });
    } catch (err) {
      console.error('updateCoupon error:', err);
      res.status(500).json({ success: false, message: 'Không thể cập nhật mã giảm giá', error: err.message });
    }
  },

  async deleteCoupon(req, res) {
    try {
      const { id } = req.params;
      const existing = await Coupon.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });

      const success = await Coupon.delete(id);
      if (!success) return res.status(500).json({ success: false, message: 'Xóa thất bại' });

      res.json({ success: true, message: 'Đã xóa mã giảm giá' });
    } catch (err) {
      console.error('deleteCoupon error:', err);
      res.status(500).json({ success: false, message: 'Không thể xóa mã giảm giá', error: err.message });
    }
  },

  async toggleStatus(req, res) {
    try {
      const { id } = req.params;
      const existing = await Coupon.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: 'Không tìm thấy mã giảm giá' });

      const coupon = await Coupon.toggleStatus(id);
      res.json({ success: true, message: 'Cập nhật trạng thái thành công', data: coupon });
    } catch (err) {
      console.error('toggleStatus error:', err);
    }
  },

  async getCouponStatistics(req, res) {
    try {
      const { id } = req.params;
      const stats = await Coupon.getStatistics(parseInt(id));
      res.json({ success: true, data: stats });
    } catch (err) {
      console.error('getCouponStatistics error:', err);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy thống kê mã giảm giá', error: err.message });
    }
  }
};

export default CouponController;
