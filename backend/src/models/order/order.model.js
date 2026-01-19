import pool from '../../config/db.config.js';

const Order = {

  async create(orderData) {
    const {
      userId,
      totalAmount,
      shippingAddress,
      shippingId,
      shippingFee,
      paymentId,
      note,
      couponId,
      discountAmount,
      items,
    } = orderData;

    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      // Kiểm tra tồn kho từng sản phẩm
      for (const item of items) {
        const [products] = await connection.execute(
          'SELECT product_id, name, stock_quantity, is_active FROM products WHERE product_id = ? FOR UPDATE',
          [item.product_id]
        );
        if (!products.length) throw new Error(`Sản phẩm ID ${item.product_id} không tồn tại`);
        const p = products[0];
        if (!p.is_active) throw new Error(`Sản phẩm "${p.name}" đã ngừng kinh doanh`);
        if (p.stock_quantity < item.quantity)
          throw new Error(`"${p.name}" chỉ còn ${p.stock_quantity} sản phẩm`);
      }

      const recipientName = shippingAddress.receiver_name || '';
      const phoneNumber = shippingAddress.receiver_phone || '';
      const fullAddress = shippingAddress.full_address || '';
      const [orderResult] = await connection.execute(
        `
  INSERT INTO orders (
    user_id, total_amount, shipping_address, shipping_id, shipping_fee, payment_id, note, 
    coupon_id, discount_amount, receiver_name, receiver_phone, status, created_at
  )
  VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', NOW())
  `,
        [
          userId,
          totalAmount,
          fullAddress,
          shippingId,
          shippingFee || 0,
          paymentId,
          note || '',
          couponId || null,
          discountAmount || 0,
          recipientName,
          phoneNumber
        ]
      );

      const orderId = orderResult.insertId;

      // Ghi order_items & trừ kho
      for (const item of items) {
        const subtotal = Number(item.quantity) * Number(item.unit_price);
        await connection.execute(
          `INSERT INTO order_items (order_id, product_id, quantity, unit_price, subtotal)
           VALUES (?, ?, ?, ?, ?)`,
          [orderId, item.product_id, item.quantity, item.unit_price, subtotal]
        );
        await connection.execute(
          'UPDATE products SET stock_quantity = stock_quantity - ? WHERE product_id = ?',
          [item.quantity, item.product_id]
        );
      }

      await connection.commit();
      return this.findById(orderId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async findById(orderId) {
    const [rows] = await pool.execute(
      `
  SELECT 
  o.*,
  o.receiver_name,
  o.receiver_phone,
  u.full_name AS user_full_name,
  u.phone AS user_phone,
  u.email,
  sm.name AS shipping_method,
  pm.name AS payment_method,
  c.code AS coupon_code,
  c.discount_type,
  c.discount_value
  FROM orders o
  JOIN users u ON o.user_id = u.user_id
  LEFT JOIN shipping_methods sm ON o.shipping_id = sm.shipping_id
  LEFT JOIN payment_methods pm ON o.payment_id = pm.payment_id
  LEFT JOIN coupons c ON o.coupon_id = c.coupon_id
  WHERE o.order_id = ?
  `,
      [orderId]
    );


    if (!rows.length) return null;
    const order = rows[0];
    order.items = await this.getOrderItems(orderId);
    return order;
  },

  async getOrderItems(orderId) {
    const [rows] = await pool.execute(
      `
      SELECT 
        oi.*, p.name, p.slug, pi.image_url
      FROM order_items oi
      JOIN products p ON oi.product_id = p.product_id
      LEFT JOIN product_images pi 
        ON p.product_id = pi.product_id AND pi.is_primary = 1
      WHERE oi.order_id = ?
    `,
      [orderId]
    );
    return rows;
  },

  async findByUserId(userId, page = 1, limit = 10) {
    if (!userId) throw new Error('User ID is required');

    const nLimit = Number(limit) || 10;
    const nPage = Number(page) || 1;
    const offset = (nPage - 1) * nLimit;

    const query = `
      SELECT 
        o.*, 
        s.name AS shipping_name, 0 AS shipping_cost,
        p.name AS payment_name,
        c.code AS coupon_code, c.discount_type, c.discount_value
      FROM orders o
      LEFT JOIN shipping_methods s ON o.shipping_id = s.shipping_id
      LEFT JOIN payment_methods p ON o.payment_id = p.payment_id
      LEFT JOIN coupons c ON o.coupon_id = c.coupon_id
      WHERE o.user_id = ?
      ORDER BY o.created_at DESC
      LIMIT ${nLimit} OFFSET ${offset}
    `;

    const [orders] = await pool.execute(query, [userId]);

    for (const order of orders) {
      const [items] = await pool.execute(
        `
          SELECT oi.*, pr.name, pi.image_url
          FROM order_items oi
          JOIN products pr ON oi.product_id = pr.product_id
          LEFT JOIN product_images pi ON pr.product_id = pi.product_id AND pi.is_primary = 1
          WHERE oi.order_id = ?
        `,
        [order.order_id]
      );
      order.items = items;
    }

    return orders;
  },

  async findAll(page = 1, limit = 10, status = null) {
    const nPage = parseInt(page) || 1;
    const nLimit = parseInt(limit) || 10;
    const offset = (nPage - 1) * nLimit;

    let whereSql = "";
    const params = [];

    if (status) {
      whereSql = `WHERE o.status = ?`;
      params.push(status);
    }

    // Lấy tổng số đơn hàng
    const countSql = `
      SELECT COUNT(*) AS total
      FROM orders o
      ${whereSql}
    `;
    const [[{ total }]] = await pool.execute(countSql, params);

    // Lấy đơn hàng theo LIMIT
    const dataSql = `
      SELECT 
        o.*, 
        u.full_name AS user_name,
        s.name AS shipping_name,
        0 AS shipping_cost,
        p.name AS payment_name,
        c.code AS coupon_code,
        c.discount_type,
        c.discount_value
      FROM orders o
      LEFT JOIN users u ON o.user_id = u.user_id
      LEFT JOIN shipping_methods s ON o.shipping_id = s.shipping_id
      LEFT JOIN payment_methods p ON o.payment_id = p.payment_id
      LEFT JOIN coupons c ON o.coupon_id = c.coupon_id
      ${whereSql}
      ORDER BY o.order_id DESC
      LIMIT ${nLimit} OFFSET ${offset}
    `;

    const [rows] = await pool.execute(dataSql, params);

    return {
      data: rows,
      total,
      totalPages: Math.ceil(total / nLimit),
      page: nPage,
      limit: nLimit
    };
  },

  async updatePaymentFromWebhook(orderId) {
    await pool.execute(
      `
    UPDATE orders 
    SET payment_status = 'paid',
        status = 'processing',
        updated_at = NOW()
    WHERE order_id = ?
    `,
      [orderId]
    );
    return this.findById(orderId);
  },

  async updatePaymentStatus(orderId, payload) {
    let payment_status, status;

    if (typeof payload === "string") {
      payment_status = payload;
      status = payload === "paid" ? "processing" : null;
    } else {
      ({ payment_status, status } = payload);
    }

    await pool.execute(
      `
    UPDATE orders 
    SET payment_status = ?, 
        status = COALESCE(?, status),
        updated_at = NOW()
    WHERE order_id = ?
    `,
      [payment_status, status, orderId]
    );

    return this.findById(orderId);
  },


  async updateStatus(orderId, status) {
    if (!orderId || !status) {
      throw new Error("Thiếu orderId hoặc status");
    }

    // Chuẩn hóa spelling
    let normalizedStatus = status;
    if (status === "cancelled") normalizedStatus = "cancelled"; // giữ theo DB của bạn

    const [result] = await pool.execute(
      `
    UPDATE orders 
    SET status = ?, updated_at = NOW()
    WHERE order_id = ?
    `,
      [normalizedStatus, orderId]
    );

    if (result.affectedRows === 0) {
      throw new Error("Không tìm thấy đơn hàng");
    }

    return this.findById(orderId);
  },

  async cancel(orderId, reason = null) {
    const connection = await pool.getConnection();
    try {
      await connection.beginTransaction();

      await connection.execute(
        `UPDATE orders 
         SET status = 'cancelled', updated_at = NOW(),
         note = CONCAT(IFNULL(note, ''), '\\nLý do hủy: ', ?) 
         WHERE order_id = ?`,
        [reason || 'Không có lý do', orderId]
      );

      const items = await this.getOrderItems(orderId);
      for (const item of items) {
        await connection.execute(
          `UPDATE products SET stock_quantity = stock_quantity + ? WHERE product_id = ?`,
          [item.quantity, item.product_id]
        );
      }

      await connection.commit();
      return this.findById(orderId);
    } catch (error) {
      await connection.rollback();
      throw error;
    } finally {
      connection.release();
    }
  },

  async getStatistics(startDate = null, endDate = null) {
    let query = `
      SELECT 
        COUNT(*) AS total_orders,
        SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending_orders,
        SUM(CASE WHEN status = 'processing' THEN 1 ELSE 0 END) AS processing_orders,
        SUM(CASE WHEN status = 'shipped' THEN 1 ELSE 0 END) AS shipped_orders,
        SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered_orders,
        SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled_orders,
        SUM(total_amount) AS total_revenue,
        AVG(total_amount) AS average_order_value
      FROM orders
    `;

    const params = [];
    if (startDate && endDate) {
      query += ' WHERE created_at BETWEEN ? AND ?';
      params.push(startDate, endDate);
    }

    const [rows] = await pool.execute(query, params);
    return rows[0];
  },

  async getMonthlyRevenue(year) {
    const [rows] = await pool.execute(
      `
      SELECT 
        MONTH(created_at) AS month,
        COUNT(*) AS total_orders,
        SUM(total_amount) AS revenue
      FROM orders
      WHERE YEAR(created_at) = ? AND status NOT IN ('cancelled')
      GROUP BY MONTH(created_at)
      ORDER BY month
    `,
      [year]
    );
    return rows;
  },
  async getTopSellingProducts(limit = 10) {
    const nLimit = Number(limit) || 10;
    const [rows] = await pool.execute(
      `
      SELECT 
        p.product_id,
        p.name,
        p.slug,
        MAX(pi.image_url) AS image_url,
        SUM(oi.quantity) AS total_sold,
        SUM(oi.subtotal) AS total_revenue
      FROM order_items oi
      JOIN products p ON oi.product_id = p.product_id
      LEFT JOIN product_images pi ON p.product_id = pi.product_id AND pi.is_primary = 1
      JOIN orders o ON oi.order_id = o.order_id
      WHERE o.status NOT IN ('cancelled')
      GROUP BY p.product_id, p.name, p.slug
      ORDER BY total_sold DESC
      LIMIT ?
    `,
      [nLimit]
    );
    return rows;
  },

};

export default Order;
