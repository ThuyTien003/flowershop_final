import Category from '../../models/product/category.model.js';
import { logAdminAction } from '../../utils/adminLogger.js';
import slugify from 'slugify';

const categoryController = {
  async getCategories(req, res) {
    try {
      const categories = await Category.findAll();
      res.json({ success: true, data: categories });
    } catch (error) {
      console.error('Lỗi danh mục:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy danh mục', error: error.message });
    }
  },

  async getCategoryById(req, res) {
    try {
      const category = await Category.findById(req.params.id);
      if (!category) return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });

      res.json({ success: true, data: category });
    } catch (error) {
      console.error('Lỗi khi lấy danh mục theo ID:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy danh mục', error: error.message });
    }
  },

  async getCategoryBySlug(req, res) {
    try {
      const category = await Category.findBySlug(req.params.slug);
      if (!category) return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });

      res.json({ success: true, data: category });

    } catch (error) {
      console.error('Lỗi khi lấy danh mục theo slug:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy danh mục', error: error.message });
    }
  },

  async createCategory(req, res) {
    try {
      const { name, description } = req.body;

      if (!name) {
        return res.status(400).json({ success: false, message: 'Tên danh mục là bắt buộc' });
      }

      // TỰ SINH SLUG
      const slug = slugify(name, {
        lower: true,
        strict: true,
      });

      // check trùng slug
      const existing = await Category.findBySlug(slug);
      if (existing) {
        return res.status(400).json({
          success: false,
          message: 'Danh mục với tên này đã tồn tại'
        });
      }

      const category = await Category.create({
        name,
        slug,
        description: description || null
      });

      await logAdminAction(req, 'create', 'categories', category.category_id, { name, slug });

      res.status(201).json({ success: true, message: 'Tạo danh mục thành công', data: category });
    } catch (error) {
      console.error('Lỗi khi tạo danh mục:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi tạo danh mục', error: error.message });
    }
  },

  async updateCategory(req, res) {
    try {
      const { id } = req.params;
      const { name, description } = req.body;

      const existing = await Category.findById(id);
      if (!existing) {
        return res.status(404).json({
          success: false,
          message: 'Không tìm thấy danh mục'
        });
      }

      let newSlug = existing.slug;

      // Nếu đổi tên → sinh slug mới
      if (name && name !== existing.name) {
        newSlug = slugify(name, {
          lower: true,
          strict: true,
        });

        const duplicate = await Category.findBySlug(newSlug);
        if (duplicate && duplicate.category_id !== parseInt(id)) {
          return res.status(400).json({
            success: false,
            message: 'Danh mục với tên này đã tồn tại'
          });
        }
      }

      const updated = await Category.update(id, {
        name: name || existing.name,
        slug: newSlug,
        description: description !== undefined ? description : existing.description
      });

      await logAdminAction(req, 'update', 'categories', id, {
        name: updated.name,
        slug: newSlug
      });

      res.json({
        success: true,
        message: 'Cập nhật danh mục thành công',
        data: updated
      });
    } catch (error) {
      console.error('Lỗi khi cập nhật danh mục:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi khi cập nhật danh mục',
        error: error.message
      });
    }
  },

  async deleteCategory(req, res) {
    try {
      const { id } = req.params;
      const existing = await Category.findById(id);
      if (!existing) return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });

      await Category.delete(id);

      await logAdminAction(req, 'delete', 'categories', id, { name: existing.name, slug: existing.slug });

      res.json({ success: true, message: 'Xóa danh mục thành công' });
    } catch (error) {
      console.error('Lỗi khi xóa danh mục:', error);

      res.status(400).json({
        success: false,
        message: error.message
      });
    }
  },

  async getCategoriesWithCounts(req, res) {
    try {
      const categories = await Category.getCategoriesWithCounts();
      res.json({ success: true, data: categories });
    } catch (error) {
      console.error('Lỗi khi lấy danh mục với số lượng sản phẩm:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy danh mục với số lượng sản phẩm', error: error.message });
    }
  }
};

export default categoryController;
