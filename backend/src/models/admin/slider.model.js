import pool from "../../config/db.config.js";

const Slider = {
  async create({ title, image_url, link_url, is_active = 1 }) {
    const [res] = await pool.execute(
      `INSERT INTO sliders (title, image_url, link_url, is_active, created_at)
       VALUES (?, ?, ?, ?, NOW())`,
      [title || null, image_url, link_url || null, Number(is_active) ? 1 : 0]
    );
    return this.findById(res.insertId);
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT * FROM sliders WHERE slider_id = ? LIMIT 1`,
      [id]
    );
    return rows[0] || null;
  },

  async update(id, { title, image_url, link_url, is_active }) {
    const current = await this.findById(id);
    if (!current) return null;

    const next = {
      title: title ?? current.title,
      image_url: image_url ?? current.image_url,
      link_url: link_url ?? current.link_url,
      is_active:
        is_active !== undefined ? (Number(is_active) ? 1 : 0) : current.is_active,
    };

    await pool.execute(
      `UPDATE sliders 
       SET title = ?, image_url = ?, link_url = ?, is_active = ?
       WHERE slider_id = ?`,
      [next.title, next.image_url, next.link_url, next.is_active, id]
    );
    return this.findById(id);
  },

  async remove(id) {
    const [res] = await pool.execute(`DELETE FROM sliders WHERE slider_id = ?`, [
      id,
    ]);
    return res.affectedRows > 0;
  },

  async list({ page = 1, limit = 20, activeOnly = false }) {
    const limitNum = Number(limit) || 20;
    const pageNum = Number(page) || 1;
    const offset = (pageNum - 1) * limitNum;

    const where = activeOnly ? "WHERE is_active = 1" : "";

    const [rows] = await pool.query(
      `
      SELECT *
      FROM sliders
      ${where}
      ORDER BY slider_id DESC
      LIMIT ${limitNum} OFFSET ${offset}
      `
    );

    const [countRows] = await pool.query(
      `SELECT COUNT(*) AS total FROM sliders ${where}`
    );
    const total = countRows[0]?.total || 0;

    return {
      data: rows,
      pagination: {
        total,
        page: pageNum,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  },
};

export default Slider;
