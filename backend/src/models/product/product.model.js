import pool from '../../config/db.config.js';

const Product = {
  // Lấy danh sách sản phẩm (phân trang + lọc)
  async findAll({ categoryId, page = 1, limit = 10, sortBy = 'created_at', order = 'DESC' }) {
    const limitNum = Math.max(1, parseInt(limit));
    const pageNum = Math.max(1, parseInt(page));
    const offset = (pageNum - 1) * limitNum;

    let query = `
      SELECT DISTINCT p.*, c.name as category_name, 
        (SELECT image_url FROM product_images 
         WHERE product_id = p.product_id AND is_primary = 1 LIMIT 1) as primary_image
      FROM products p
      JOIN categories c ON p.category_id = c.category_id
      WHERE 1
    `;

    const params = [];

    if (categoryId) {
      query += ' AND p.category_id = ?';
      params.push(Number(categoryId));
    }

    const validSort = ['name', 'price', 'created_at'];
    const sortColumn = validSort.includes(sortBy) ? sortBy : 'created_at';
    const sortOrder = order === 'ASC' ? 'ASC' : 'DESC';

    query += ` ORDER BY p.${sortColumn} ${sortOrder} LIMIT ${limitNum} OFFSET ${offset}`;

    const [products] = await pool.execute(query, params);

    // Count
    let countSql = `SELECT COUNT(*) AS total FROM products WHERE 1`;
    const countParams = [];

    if (categoryId) {
      countSql += ' AND category_id = ?';
      countParams.push(Number(categoryId));
    }

    const [count] = await pool.execute(countSql, countParams);

    return {
      products,
      pagination: {
        total: count[0].total,
        page: pageNum,
        limit: limitNum,
        totalPages: Math.ceil(count[0].total / limitNum)
      }
    };
  },

  async findById(id) {
    const [rows] = await pool.execute(
      `SELECT p.*, c.name AS category_name 
       FROM products p 
       JOIN categories c ON p.category_id = c.category_id
       WHERE p.product_id = ?`,
      [id]
    );

    if (!rows.length) return null;

    const product = rows[0];

    const [images] = await pool.execute(
      `SELECT * FROM product_images 
       WHERE product_id = ? 
       ORDER BY is_primary DESC`,
      [id]
    );

    return { ...product, images };
  },

  async findBySlug(slug) {
    const [rows] = await pool.execute(
      `SELECT p.*, c.name AS category_name 
       FROM products p 
       JOIN categories c ON p.category_id = c.category_id
       WHERE p.slug = ?`,
      [slug]
    );

    if (!rows.length) return null;

    const product = rows[0];

    const [images] = await pool.execute(
      `SELECT * FROM product_images 
       WHERE product_id = ? 
       ORDER BY is_primary DESC`,
      [product.product_id]
    );

    return { ...product, images };
  },

  async findCategoryBySlug(slug) {
    const [rows] = await pool.execute(
      `SELECT * FROM categories WHERE slug = ? LIMIT 1`,
      [slug]
    );
    return rows[0] || null;
  },

  async findByCategorySlug(slug) {
    const category = await this.findCategoryBySlug(slug);
    if (!category) return [];

    const [products] = await pool.execute(
      `SELECT p.*, c.name as category_name, 
        (SELECT image_url FROM product_images 
         WHERE product_id = p.product_id AND is_primary = 1 LIMIT 1) as primary_image
       FROM products p
       JOIN categories c ON p.category_id = c.category_id
       WHERE p.category_id = ? AND p.is_active = 1
       ORDER BY p.created_at DESC`,
      [category.category_id]
    );

    return products;
  },

  async create(productData, images = []) {
    const { name, slug, description, price, category_id, stock_quantity = 0, is_active = 1 } = productData;

    if (!slug) throw new Error('Slug is required');

    const [result] = await pool.execute(
      `INSERT INTO products (name, slug, description, price, category_id, stock_quantity, is_active)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [name, slug, description || null, price, category_id, stock_quantity, is_active]
    );

    const productId = result.insertId;

    if (images.length > 0) {
      await this.addImages(productId, images);
    }

    return this.findById(productId);
  },

  async update(id, productData, images = []) {
    const existing = await this.findById(id);
    if (!existing) throw new Error('Product not found');

    const { name, slug, description, price, category_id, stock_quantity, is_active } = productData;

    await pool.execute(
      `UPDATE products 
       SET name=?, slug=?, description=?, price=?, category_id=?, stock_quantity=?, is_active=?
       WHERE product_id=?`,
      [
        name ?? existing.name,
        slug ?? existing.slug,
        description ?? existing.description,
        price ?? existing.price,
        category_id ?? existing.category_id,
        stock_quantity ?? existing.stock_quantity,
        is_active ?? existing.is_active,
        id
      ]
    );

    if (images.length > 0) {
      await pool.execute(`DELETE FROM product_images WHERE product_id=?`, [id]);
      await this.addImages(id, images);
    }

    return this.findById(id);
  },

  async delete(id) {
    try {
      await pool.execute(`DELETE FROM products WHERE product_id = ?`, [id]);
    } catch (err) {
      if (err.errno === 1451) {
        throw new Error('Không thể xóa vì sản phẩm đang được sử dụng (đơn hàng...)');
      }
      throw err;
    }
  },

  async addImages(productId, images) {
    const values = images.map(img => [
      productId,
      img.image_url,
      img.alt_text || '',
      img.is_primary ? 1 : 0
    ]);

    await pool.query(
      `INSERT INTO product_images (product_id, image_url, alt_text, is_primary) VALUES ?`,
      [values]
    );
  },

  async search(keyword, options = {}) {
    try {
      const {
        page = 1,
        limit = 10,
        category = null,
        minPrice = null,
        maxPrice = null,
        sortBy = 'relevance',
        sortOrder = 'DESC'
      } = options;

      const limitNum = Math.min(50, Math.max(1, parseInt(limit)));
      const offset = (Math.max(1, parseInt(page)) - 1) * limitNum;
      const q = (keyword || '').trim().trim();

      const baseWhere = ['p.is_active = 1'];
      const baseParams = [];

      if (category) {
        baseWhere.push('p.category_id = ?');
        baseParams.push(parseInt(category));
      }

      if (minPrice !== null) {
        baseWhere.push('p.price >= ?');
        baseParams.push(parseFloat(minPrice));
      }

      if (maxPrice !== null) {
        baseWhere.push('p.price <= ?');
        baseParams.push(parseFloat(maxPrice));
      }

      const whereClause = baseWhere.length ? `WHERE ${baseWhere.join(' AND ')}` : '';

      // Xử lý tìm kiếm khi có từ khóa
      if (q) {
        // Tìm kiếm FULLTEXT với BOOLEAN MODE
        const searchTerms = q.split(/\s+/)
          .filter(term => term.length > 0)
          .map(term => `+${term}*`)
          .join(' ');

        // Đếm tổng số kết quả
        const countSql = `
          SELECT COUNT(DISTINCT p.product_id) AS total
          FROM products p
          JOIN categories c ON p.category_id = c.category_id
          ${whereClause} 
          AND MATCH(p.name, p.description) AGAINST(? IN BOOLEAN MODE)
        `;

        const [countRes] = await pool.query(countSql, [...baseParams, searchTerms]);
        const total = countRes[0]?.total || 0;

        if (total > 0) {
          const productSql = `
            SELECT p.*, c.name AS category_name,
              MATCH(p.name, p.description) AGAINST(?) AS relevance,
              (SELECT image_url FROM product_images 
               WHERE product_id = p.product_id AND is_primary = 1 LIMIT 1) AS primary_image
            FROM products p
            JOIN categories c ON p.category_id = c.category_id
            ${whereClause} 
            AND MATCH(p.name, p.description) AGAINST(? IN BOOLEAN MODE)
            ORDER BY relevance DESC
            LIMIT ? OFFSET ?
          `;

          const [products] = await pool.query(
            productSql, 
            [...baseParams, searchTerms, searchTerms, limitNum, offset]
          );

          return {
            products,
            pagination: {
              total,
              page: parseInt(page),
              limit: limitNum,
              totalPages: Math.ceil(total / limitNum)
            }
          };
        }
      }

      const countAllSql = `
        SELECT COUNT(DISTINCT p.product_id) AS total 
        FROM products p
        JOIN categories c ON p.category_id = c.category_id
        ${whereClause}
      `;

      const [countAllRes] = await pool.query(countAllSql, baseParams);
      const totalAll = countAllRes[0]?.total || 0;

      // Xử lý sắp xếp kết quả
      let orderBy = 'p.created_at DESC';
      if (sortBy === 'price') {
        orderBy = `p.price ${sortOrder === 'asc' ? 'ASC' : 'DESC'}`;
      } else if (sortBy === 'name') {
        orderBy = `p.name ${sortOrder === 'asc' ? 'ASC' : 'DESC'}`;
      }

      const productSql = `
        SELECT DISTINCT p.*, c.name AS category_name,
          (SELECT image_url FROM product_images 
           WHERE product_id = p.product_id AND is_primary = 1 LIMIT 1) AS primary_image
        FROM products p
        JOIN categories c ON p.category_id = c.category_id
        ${whereClause}
        ORDER BY ${orderBy}
        LIMIT ? OFFSET ?
      `;

      const [products] = await pool.query(
        productSql,
        [...baseParams, limitNum, offset]
      );

      return {
        products,
        pagination: {
          total: totalAll,
          page: parseInt(page),
          limit: limitNum,
          totalPages: Math.ceil(totalAll / limitNum)
        }
      };
    } catch (error) {
      console.error('Lỗi khi tìm kiếm sản phẩm:', error);
      return { 
        products: [], 
        pagination: { 
          total: 0, 
          page: 1, 
          limit: 10,
          totalPages: 0
        } 
      };
    }
  }
};

export default Product;
