import pool from '../../config/db.config.js';

const Contact = {

  async create({ name, email, phone, message }) {
    const [result] = await pool.execute(
      `INSERT INTO contacts (name, email, phone, message)
       VALUES (?, ?, ?, ?)`,
      [name, email, phone || null, message]
    );
    return this.findById(result.insertId);
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT * FROM contacts WHERE contact_id = ?`,
      [id]
    );
    return rows[0] || null;
  },

  async findAll({ page = 1, limit = 20 }) {
    const pageNum = Math.max(1, Number(page));
    const limitNum = Math.max(1, Number(limit));
    const offset = (pageNum - 1) * limitNum;

    const [items] = await pool.query(
      `
      SELECT *
      FROM contacts
      ORDER BY
        CASE status
          WHEN 'new' THEN 1
          WHEN 'processing' THEN 2
          WHEN 'replied' THEN 3
        END,
        created_at DESC
      LIMIT ${limitNum} OFFSET ${offset}
      `
    );

    const [[{ total }]] = await pool.query(
      `SELECT COUNT(*) AS total FROM contacts`
    );

    return {
      items,
      pagination: {
        total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(total / limitNum)
      }
    };
  },

  // new → processing
  async markProcessing(contactId, adminId) {
    const [res] = await pool.execute(
      `
      UPDATE contacts
      SET status = 'processing',
          handled_by = ?,
          handled_at = NOW()
      WHERE contact_id = ? AND status = 'new'
      `,
      [adminId, contactId]
    );
    return res.affectedRows > 0;
  },

  // processing → replied
  async markReplied(contactId, adminId) {
    const [res] = await pool.execute(
      `
      UPDATE contacts
      SET status = 'replied',
          replied_by = ?,
          replied_at = NOW(),
          handled_by = NULL
      WHERE contact_id = ? AND status IN ('new','processing')
      `,
      [adminId, contactId]
    );
    return res.affectedRows > 0;
  }

};

export default Contact;