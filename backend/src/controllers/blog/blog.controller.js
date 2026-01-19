import BlogCategory from '../../models/blog/blogCategory.model.js';
import BlogPost from '../../models/blog/blogPost.model.js';

function generateSlug(text) {
  return text
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-+|-+$/g, '');
}

const blogController = {
  async listCategories(req, res) {
    try {
      const categories = await BlogCategory.findAll();
      res.json({ success: true, data: categories });
    } catch (error) {
      console.error('Lỗi khi lấy danh mục blog:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy danh mục blog', error: error.message });
    }
  },

  async getCategory(req, res) {
    try {
      const { id } = req.params;
      const cat = await BlogCategory.findById(Number(id));
      if (!cat) return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });
      res.json({ success: true, data: cat });
    } catch (error) {
      console.error('Lỗi khi lấy danh mục blog:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy danh mục blog', error: error.message });
    }
  },

  async createCategory(req, res) {
    try {
      const { name, slug, description } = req.body;
      if (!name) return res.status(400).json({ success: false, message: 'Tên là bắt buộc' });

      const finalSlug = slug || generateSlug(name);

      const cat = await BlogCategory.create({ name, slug: finalSlug, description });
      res.status(201).json({ success: true, message: 'Đã tạo danh mục', data: cat });
    } catch (error) {
      console.error('Lỗi khi tạo danh mục blog:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi tạo danh mục blog', error: error.message });
    }
  },

  async updateCategory(req, res) {
    try {
      const { id } = req.params;
      const { name, slug, description } = req.body;
      const exists = await BlogCategory.findById(Number(id));
      if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy danh mục' });

      const finalSlug = slug || (name ? generateSlug(name) : exists.slug);
      const finalName = name || exists.name;

      const cat = await BlogCategory.update(Number(id), { name: finalName, slug: finalSlug, description });
      res.json({ success: true, message: 'Đã cập nhật danh mục', data: cat });
    } catch (error) {
      console.error('Lỗi khi cập nhật danh mục blog:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi cập nhật danh mục blog', error: error.message });
    }
  },

  async deleteCategory(req, res) {
    try {
      const { id } = req.params;
      await BlogCategory.delete(Number(id));
      res.json({ success: true, message: 'Đã xóa danh mục' });
    } catch (error) {
      console.error('Lỗi khi xóa danh mục blog:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi xóa danh mục blog', error: error.message });
    }
  },

  async listPosts(req, res) {
    try {
      const { category_id, page = 1, limit = 10 } = req.query;
      const result = await BlogPost.findAll({ category_id, page, limit });
      res.json({ success: true, data: result.posts, pagination: result.pagination });
    } catch (error) {
      console.error('Lỗi khi lấy danh sách bài viết blog:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy danh sách bài viết blog', error: error.message });
    }
  },

  async getPost(req, res) {
    try {
      const { id } = req.params;
      const post = await BlogPost.findById(Number(id));
      if (!post) return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết' });
      res.json({ success: true, data: post });
    } catch (error) {
      console.error('Lỗi khi lấy bài viết blog:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi lấy bài viết blog', error: error.message });
    }
  },

  async createPost(req, res) {
    try {
      const { category_id, title, slug, content, excerpt, featured_image } = req.body;
      if (!title || !content) return res.status(400).json({ success: false, message: 'Tiêu đề và nội dung là bắt buộc' });

      const finalSlug = slug || generateSlug(title);
      const author_id = req.user?.user_id || req.user?.id || null;

      const post = await BlogPost.create({
        category_id,
        author_id,
        title,
        slug: finalSlug,
        content,
        image_url: featured_image
      });
      res.status(201).json({ success: true, message: 'Đã tạo bài viết', data: post });
    } catch (error) {
      console.error('Lỗi khi tạo bài viết blog:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi tạo bài viết blog', error: error.message });
    }
  },

  async updatePost(req, res) {
    try {
      const { id } = req.params;
      const exists = await BlogPost.findById(Number(id));
      if (!exists) return res.status(404).json({ success: false, message: 'Không tìm thấy bài viết' });

      const { category_id, title, slug, content, excerpt, featured_image } = req.body;

      const finalSlug = slug || (title ? generateSlug(title) : exists.slug);

      const post = await BlogPost.update(Number(id), {
        category_id,
        title,
        slug: finalSlug,
        content,
        excerpt,
        image_url: featured_image
      });
      res.json({ success: true, message: 'Đã cập nhật bài viết', data: post });
    } catch (error) {
      console.error('Lỗi khi cập nhật bài viết blog:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi cập nhật bài viết blog', error: error.message });
    }
  },

  async deletePost(req, res) {
    try {
      const { id } = req.params;
      await BlogPost.delete(Number(id));
      res.json({ success: true, message: 'Đã xóa bài viết' });
    } catch (error) {
      console.error('Lỗi khi xóa bài viết blog:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi xóa bài viết blog', error: error.message });
    }
  }
};

export default blogController;
