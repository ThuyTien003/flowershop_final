import Wishlist from '../../models/product/wishlist.model.js';

const WishlistController = {
  async addItem(req, res) {
    try {
      const userId = req.user.id;
      const { product_id } = req.body;

      if (!product_id) {
        return res.status(400).json({ message: 'ID sản phẩm là bắt buộc' });
      }

      const result = await Wishlist.addItem(userId, product_id);
      
      res.status(201).json({
        message: 'Sản phẩm đã được thêm vào danh sách yêu thích',
        data: result
      });
    } catch (error) {
      console.error('Lỗi khi thêm vào danh sách yêu thích:', error);
      res.status(500).json({ message: 'Lỗi khi thêm sản phẩm vào danh sách yêu thích', error: error.message });
    }
  },

  async removeItem(req, res) {
    try {
      const userId = req.user.id;
      const { product_id } = req.params;

      const success = await Wishlist.removeItem(userId, product_id);

      if (!success) {
        return res.status(404).json({ message: 'Không tìm thấy sản phẩm trong danh sách yêu thích' });
      }

      res.json({ message: 'Sản phẩm đã được xóa khỏi danh sách yêu thích' });
    } catch (error) {
      console.error('Lỗi khi xóa khỏi danh sách yêu thích:', error);
      res.status(500).json({ message: 'Lỗi khi xóa sản phẩm khỏi danh sách yêu thích', error: error.message });
    }
  },

  async getUserWishlist(req, res) {
    try {
      const userId = req.user.id;
      const { page = 1, limit = 20 } = req.query;

      const result = await Wishlist.getUserWishlist(userId, { page, limit });

      res.json({
        message: 'Danh sách yêu thích đã được lấy thành công',
        data: result.items,
        pagination: result.pagination
      });
    } catch (error) {
      console.error('Lỗi khi lấy danh sách yêu thích:', error);
      res.status(500).json({ message: 'Lỗi khi lấy danh sách yêu thích', error: error.message });
    }
  },

  async checkProduct(req, res) {
    try {
      const userId = req.user.id;
      const { product_id } = req.params;

      const isInWishlist = await Wishlist.isInWishlist(userId, product_id);

      res.json({
        product_id: parseInt(product_id),
        in_wishlist: isInWishlist
      });
    } catch (error) {
      console.error('Lỗi khi kiểm tra danh sách yêu thích:', error);
      res.status(500).json({ message: 'Lỗi khi kiểm tra danh sách yêu thích', error: error.message });
    }
  },

  async clearWishlist(req, res) {
    try {
      const userId = req.user.id;

      const count = await Wishlist.clearWishlist(userId);

      res.json({
        message: 'Danh sách yêu thích đã được xóa thành công',
        items_removed: count
      });
    } catch (error) {
      console.error('Lỗi khi xóa danh sách yêu thích:', error);
      res.status(500).json({ message: 'Lỗi khi xóa danh sách yêu thích', error: error.message });
    }
  },

  async getCount(req, res) {
    try {
      const userId = req.user.id;

      const count = await Wishlist.getWishlistCount(userId);

      res.json({ count });
    } catch (error) {
      console.error('Lỗi khi lấy số lượng danh sách yêu thích:', error);
      res.status(500).json({ message: 'Lỗi khi lấy số lượng danh sách yêu thích', error: error.message });
    }
  },

  async moveToCart(req, res) {
    try {
      const userId = req.user.id;
      const { wishlist_ids } = req.body; 

      const result = await Wishlist.moveToCart(userId, wishlist_ids || []);

      res.json({
        message: result.message,
        items_moved: result.count
      });
    } catch (error) {
      console.error('Lỗi khi chuyển sản phẩm vào giỏ hàng:', error);
      res.status(500).json({ message: 'Lỗi khi chuyển sản phẩm vào giỏ hàng', error: error.message });
    }
  }
};

export default WishlistController;
