import pool from '../../config/db.config.js';

const Category = {
  async findAll() {
    let query = 'SELECT * FROM categories';
    const params = [];
    
    query += ' ORDER BY name ASC';
    
    const [categories] = await pool.execute(query, params);
    return categories;
  },
  
  async findById(id) {
    const [categories] = await pool.execute(
      'SELECT * FROM categories WHERE category_id = ?',
      [id]
    );
    
    if (categories.length === 0) {
      return null;
    }
    
    const category = categories[0];
    return category;
  },
  
  async findBySlug(slug) {
    const [categories] = await pool.execute(
      'SELECT * FROM categories WHERE slug = ?',
      [slug]
    );
    
    if (categories.length === 0) {
      return null;
    }
    
    return categories[0];
  },
  
  async create(categoryData) {
    const { name, slug, description } = categoryData;
    
    const [result] = await pool.execute(
      'INSERT INTO categories (name, slug, description) VALUES (?,  ?, ?)',
      [name, slug, description || null]
    );
    
    return this.findById(result.insertId);
  },
  
  async update(id, categoryData) {
    const { name, slug, description } = categoryData;
    
    await pool.execute(
      'UPDATE categories SET name = ?, slug = ?, description = ? WHERE category_id = ?',
      [name, slug, description || null, id]
    );
    
    return this.findById(id);
  },
  
  async delete(id) {
    // Check if category has products
    const [products] = await pool.execute(
      'SELECT COUNT(*) as count FROM products WHERE category_id = ?',
      [id]
    );
    
    if (products[0].count > 0) {
      throw new Error('Không thể xóa danh mục vì có sản phẩm liên quan');
    }
    
    await pool.execute('DELETE FROM categories WHERE category_id = ?', [id]);
    return { message: 'Xóa danh mục thành công' };
  },
  
  async getCategoriesWithCounts() {
    const [categories] = await pool.execute(`
      SELECT 
        c.*, 
        COUNT(p.product_id) as product_count
      FROM 
        categories c
      LEFT JOIN 
        products p ON c.category_id = p.category_id AND p.is_active = 1
      GROUP BY 
        c.category_id
      ORDER BY 
        c.name ASC
    `);
    
    return categories;
  }
};

export default Category;
