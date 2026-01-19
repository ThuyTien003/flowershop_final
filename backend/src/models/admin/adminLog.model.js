import pool from "../../config/db.config.js";

const AdminLog = {
  async list({ page = 1, limit = 20, action, resource, user, startDate, endDate }) {
    const offset = (page - 1) * limit;
    const where = [];
    const params = [];

    if (action) {
      where.push("al.action LIKE ?");
      params.push(`%${action}%`);
    }
    if (resource) {
      where.push("al.table_name LIKE ?");
      params.push(`%${resource}%`);
    }
    if (user) {
      where.push("(u.username LIKE ? OR u.fullname LIKE ?)");
      params.push(`%${user}%`, `%${user}%`);
    }
    if (startDate) {
      where.push("al.log_time >= ?");
      params.push(`${startDate} 00:00:00`);
    }
    if (endDate) {
      where.push("al.log_time <= ?");
      params.push(`${endDate} 23:59:59`);
    }

    const whereSql = where.length ? `WHERE ${where.join(" AND ")}` : "";

    const [rows] = await pool.query(
      `
      SELECT 
        al.log_id,
        al.admin_id,
        u.username AS user_name,
        al.action,
        al.table_name AS resource,
        al.record_id AS resource_id,
        DATE_FORMAT(al.log_time, '%Y-%m-%d %H:%i:%s') AS created_at
      FROM admin_logs al
      LEFT JOIN users u ON al.admin_id = u.user_id
      ${whereSql}
      ORDER BY al.log_time DESC
      LIMIT ? OFFSET ?
      `,
      [...params, Number(limit), Number(offset)]
    );

    const [countRows] = await pool.query(
      `
      SELECT COUNT(*) AS total
      FROM admin_logs al
      LEFT JOIN users u ON al.admin_id = u.user_id
      ${whereSql}
      `,
      params
    );

    const total = countRows[0]?.total || 0;

    return {
      data: rows.map((r) => ({
        id: r.log_id,
        time: r.created_at,
        action: r.action,
        resource: r.resource,
        resource_id: r.resource_id,
        user_name: r.user_name || "Admin",
      })),
      pagination: {
        total,
        page: Number(page),
        totalPages: Math.ceil(total / limit),
      },
    };
  },

  async create({ admin_id, action, table_name, record_id }) {
    try {
      await pool.execute(
        `INSERT INTO admin_logs (admin_id, action, table_name, record_id, log_time)
         VALUES (?, ?, ?, ?, NOW())`,
        [admin_id || null, action, table_name || "", record_id || null]
      );
    } catch (error) {
      console.error(" Lỗi ghi admin log:", error);
    }
  },
};

export default AdminLog;
