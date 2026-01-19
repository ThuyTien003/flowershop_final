import pool from "../../config/db.config.js";

const ProductHistory = {   
  async create({ product_id, changed_by, change_description }) {
    const [res] = await pool.execute(
      `INSERT INTO product_history (product_id, changed_by, change_description, changed_at)
       VALUES (?, ?, ?, NOW())`,
      [Number(product_id), changed_by || null, change_description || ""]
    );
    return this.findById(res.insertId);
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT ph.*, u.username AS admin_name
       FROM product_history ph
       LEFT JOIN users u ON ph.changed_by = u.user_id
       WHERE ph.history_id = ? LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  // Lấy tất cả log (có lọc + phân trang)
  async listAll({ page = 1, limit = 20, product_id, startDate, endDate }) {
    const offset = (page - 1) * limit;
    const where = [];
    const params = [];

    console.log("[ProductHistory Filters]", {
      product_id,
      startDate,
      endDate,
    });

    if (product_id) {
      where.push("ph.product_id = ?");
      params.push(Number(product_id));
    }
    if (startDate) {
      where.push("ph.changed_at >= ?");
      params.push(`${startDate} 00:00:00`);
    }
    if (endDate) {
      where.push("ph.changed_at <= ?");
      params.push(`${endDate} 23:59:59`);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await pool.query(
      `
      SELECT 
        ph.history_id,
        ph.product_id,
        ph.changed_by,
        u.username AS admin_name,
        ph.change_description,
        DATE_FORMAT(ph.changed_at, '%Y-%m-%d %H:%i:%s') AS changed_at
      FROM product_history ph
      LEFT JOIN users u ON ph.changed_by = u.user_id
      ${whereSql}
      ORDER BY ph.changed_at DESC
      LIMIT ? OFFSET ?
      `,
      [...params, Number(limit), Number(offset)]
    );

    const [countRows] = await pool.query(
      `
      SELECT COUNT(*) AS total
      FROM product_history ph
      LEFT JOIN users u ON ph.changed_by = u.user_id
      ${whereSql}
      `,
      params
    );

    const total = countRows[0]?.total || 0;

    return {
      data: rows,
      pagination: {
        total,
        page: Number(page),
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  // Lấy log theo từng product cụ thể
  async listByProduct(product_id, { page = 1, limit = 20, startDate, endDate }) {
    const offset = (page - 1) * limit;
    const where = ["ph.product_id = ?"];
    const params = [Number(product_id)];

    if (startDate) {
      where.push("ph.changed_at >= ?");
      params.push(`${startDate} 00:00:00`);
    }
    if (endDate) {
      where.push("ph.changed_at <= ?");
      params.push(`${endDate} 23:59:59`);
    }

    const [rows] = await pool.query(
      `
      SELECT 
        ph.history_id,
        ph.product_id,
        ph.changed_by,
        u.username AS admin_name,
        ph.change_description,
        DATE_FORMAT(ph.changed_at, '%Y-%m-%d %H:%i:%s') AS changed_at
      FROM product_history ph
      LEFT JOIN users u ON ph.changed_by = u.user_id
      WHERE ${where.join(" AND ")}
      ORDER BY ph.changed_at DESC
      LIMIT ? OFFSET ?
      `,
      [...params, Number(limit), Number(offset)]
    );

    const [countRows] = await pool.query(
      `
      SELECT COUNT(*) AS total
      FROM product_history ph
      LEFT JOIN users u ON ph.changed_by = u.user_id
      WHERE ${where.join(" AND ")}
      `,
      params
    );

    return {
      data: rows,
      pagination: {
        total: countRows[0]?.total || 0,
        page: Number(page),
        totalPages: Math.ceil((countRows[0]?.total || 0) / limit),
      },
    };
  },
};

export default ProductHistory;
