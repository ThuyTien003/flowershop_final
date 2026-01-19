import Product from '../../models/product/product.model.js';
import pool from '../../config/db.config.js';
import ProductHistory from '../../models/product/productHistory.model.js';
import { logAdminAction } from '../../utils/adminLogger.js';
import slugify from 'slugify';

const productController = {

  async getProductBySlug(req, res) {
    try {
      const { slug } = req.params;
      const product = await Product.findBySlug(slug);
      if (!product) return res.status(404).json({ success: false, message: "Không tìm thấy sản phẩm" });
      res.json({ success: true, data: product });
    } catch (error) {
      console.error("Lỗi khi lấy sản phẩm theo slug:", error);
      res.status(500).json({ success: false, message: "Lỗi khi lấy sản phẩm theo slug", error: error.message });
    }
  },

  async getProducts(req, res) {
    try {
      const { category_id, page = 1, limit = 10, sortBy = 'created_at', order = 'DESC' } = req.query;
      const result = await Product.findAll({
        categoryId: category_id,
        page: parseInt(page),
        limit: parseInt(limit),
        sortBy,
        order
      });
      res.json({ success: true, data: result.products, pagination: result.pagination });
    } catch (error) {
      console.error('Lỗi khi lấy danh sách sản phẩm:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy danh sách sản phẩm', error: error.message });
    }
  },

  async getProductById(req, res) {
    try {
      const product = await Product.findById(req.params.id);
      if (!product) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });
      res.json({ success: true, data: product });
    } catch (error) {
      console.error('Lỗi khi lấy sản phẩm theo ID:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy sản phẩm theo ID', error: error.message });
    }
  },

  async createProduct(req, res) {
    try {
      const { images, slug, ...productData } = req.body; //bỏ slug client gửi

      if (!productData.name || !productData.price || !productData.category_id) {
        return res.status(400).json({
          success: false,
          message: 'Tên, giá và danh mục là các trường bắt buộc'
        });
      }

      // TỰ SINH SLUG
      const generatedSlug = slugify(productData.name, {
        lower: true,
        strict: true
      });

      // CHECK TRÙNG SLUG
      const existed = await Product.findBySlug(generatedSlug);
      if (existed) {
        return res.status(400).json({
          success: false,
          message: 'Sản phẩm với tên này đã tồn tại'
        });
      }

      productData.slug = generatedSlug;

      const product = await Product.create(productData, images || []);

      await logAdminAction(req, 'create', 'products', product.product_id, productData);
      await ProductHistory.create({
        product_id: product.product_id,
        changed_by: req.user?.id || null,
        change_description: JSON.stringify(productData)
      });

      res.status(201).json({ success: true, message: 'Tạo sản phẩm thành công', data: product });
    } catch (error) {
      console.error('Lỗi khi tạo sản phẩm:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi tạo sản phẩm', error: error.message });
    }
  },

  async updateProduct(req, res) {
    try {
      const { id } = req.params;
      const { images, ...productData } = req.body;

      const existing = await Product.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });

      //  update name → update slug
      if (productData.name && productData.name !== existing.name) {
        const newSlug = slugify(productData.name, {
          lower: true,
          strict: true
        });

        const duplicate = await Product.findBySlug(newSlug);
        if (duplicate && duplicate.product_id !== Number(id)) {
          return res.status(400).json({
            success: false,
            message: 'Sản phẩm với tên này đã tồn tại'
          });
        }

        productData.slug = newSlug;
      }

      const updated = await Product.update(id, productData, images || []);

      await logAdminAction(req, 'update', 'products', id, productData);
      await ProductHistory.create({
        product_id: Number(id),
        changed_by: req.user?.id || null,
        change_description: JSON.stringify({ before: existing, after: updated })
      });

      res.json({ success: true, message: 'Cập nhật sản phẩm thành công', data: updated });
    } catch (error) {
      console.error('Lỗi khi cập nhật sản phẩm:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi cập nhật sản phẩm', error: error.message });
    }
  },

  async deleteProduct(req, res) {
    try {
      const { id } = req.params;
      const existing = await Product.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: 'Không tìm thấy sản phẩm' });

      await Product.delete(id);

      await logAdminAction(req, 'delete', 'products', id, { name: existing.name });
      await ProductHistory.create({
        product_id: Number(id),
        changed_by: req.user?.id || null,
        change_description: JSON.stringify({ deleted: existing })
      });

      res.json({ success: true, message: 'Xóa sản phẩm thành công' });
    } catch (error) {
      console.error('Lỗi khi xóa sản phẩm:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi xóa sản phẩm', error: error.message });
    }
  },

  async searchProducts(req, res) {
    try {
      const { q, page = 1, limit = 10, category, minPrice, maxPrice, sortBy = 'relevance', sortOrder = 'desc' } = req.query;

      if (!q || q.trim() === '') {
        return res.status(400).json({ success: false, message: 'Vui lòng nhập từ khóa tìm kiếm' });
      }

      const options = {
        page: Math.max(1, parseInt(page)),
        limit: Math.min(50, Math.max(1, parseInt(limit))),
        category: category || null,
        minPrice: minPrice ? parseFloat(minPrice) : null,
        maxPrice: maxPrice ? parseFloat(maxPrice) : null,
        sortBy: ['relevance', 'price', 'name', 'created_at'].includes(sortBy) ? sortBy : 'relevance',
        sortOrder: ['asc', 'desc'].includes(sortOrder.toLowerCase()) ? sortOrder.toUpperCase() : 'DESC'
      };

      const safeQuery = q.replace(/[^\w\s]/g, '').trim();
      if (!safeQuery) {
        return res.status(400).json({
          success: false,
          message: 'Từ khóa tìm kiếm không hợp lệ'
        });
      }

      const result = await Product.search(safeQuery, options);

      res.json({
        success: true,
        data: {
          products: result.products,
          meta: {
            query: safeQuery,
            pagination: result.pagination,
            filters: {
              category: options.category,
              priceRange: { min: options.minPrice, max: options.maxPrice }
            },
            sort: { by: options.sortBy, order: options.sortOrder }
          }
        }
      });
    } catch (error) {
      console.error('Lỗi tìm kiếm sản phẩm:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi tìm kiếm sản phẩm', error: error.message });
    }
  },

  async getFeaturedProducts(req, res) {
    try {
      // Lấy limit từ query, mặc định 8
      let limitNum = parseInt(req.query.limit, 10);
      if (isNaN(limitNum) || limitNum < 1) limitNum = 8; // fallback nếu không hợp lệ

      const sql = `
      SELECT p.*, c.name AS category_name,
             (SELECT image_url FROM product_images WHERE product_id = p.product_id AND is_primary = 1 LIMIT 1) AS primary_image
      FROM products p
      JOIN categories c ON p.category_id = c.category_id
      WHERE p.is_active = 1
      ORDER BY p.created_at DESC
      LIMIT ${limitNum}
    `;

      const [products] = await pool.execute(sql);

      res.json({ success: true, data: products });
    } catch (error) {
      console.error('Lỗi khi lấy sản phẩm nổi bật:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi khi lấy sản phẩm nổi bật',
        error: error.message
      });
    }
  },

  async getProductsByCategorySlug(req, res) {
    try {
      const { slug } = req.params;
      const products = await Product.findByCategorySlug(slug);
      res.json({ success: true, data: products });
    } catch (error) {
      console.error("Lỗi khi lấy sản phẩm theo slug danh mục:", error);
      res.status(500).json({ success: false, message: "Lỗi khi lấy sản phẩm theo slug danh mục", error: error.message });
    }
  },

  async getProductsByCategory(req, res) {
    try {
      const { category_id } = req.params;
      const { page = 1, limit = 12, sortBy = 'created_at', order = 'DESC' } = req.query;

      const [categories] = await pool.execute('SELECT * FROM categories WHERE category_id = ?', [category_id]);
      if (categories.length === 0) return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });

      const result = await Product.findAll({
        categoryId: category_id,
        page: parseInt(page),
        limit: parseInt(limit),
        sortBy,
        order
      });

      res.json({ success: true, category: categories[0], data: result.products, pagination: result.pagination });
    } catch (error) {
      console.error('Lỗi khi lấy sản phẩm theo danh mục:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy sản phẩm theo danh mục', error: error.message });
    }
  },

  async getRelatedProducts(req, res) {
    try {
      const { id } = req.params;
      const { limit = 4 } = req.query;

      const productIdNum = Number(id);
      const limitNum = Math.max(1, parseInt(limit));

      const product = await Product.findById(productIdNum);
      if (!product) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy sản phẩm'
        });
      }

      const sql = `
      SELECT 
        p.*, 
        (
          SELECT image_url 
          FROM product_images 
          WHERE product_id = p.product_id 
            AND is_primary = 1 
          LIMIT 1
        ) AS primary_image
      FROM products p
      WHERE 
        p.category_id = ? 
        AND p.product_id != ? 
        AND p.is_active = 1
      LIMIT ${limitNum}
    `;

      const [relatedProducts] = await pool.execute(sql, [
        product.category_id,
        productIdNum
      ]);

      res.json({ success: true, data: relatedProducts });
    } catch (error) {
      console.error('Lỗi khi lấy sản phẩm liên quan:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi khi lấy sản phẩm liên quan',
        error: error.message
      });
    }
  }

};

export default productController;
