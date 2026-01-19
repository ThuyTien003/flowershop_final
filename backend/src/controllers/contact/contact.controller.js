import Contact from '../../models/contact/contact.model.js';

const contactController = {

  async create(req, res) {
    try {
      const { name, email, phone, message } = req.body;

      if (!name || !email || !message) {
        return res.status(400).json({
          success: false,
          message: 'Tên, email và nội dung là bắt buộc'
        });
      }

      const contact = await Contact.create({ name, email, phone, message });

      res.status(201).json({
        success: true,
        message: 'Đã gửi liên hệ',
        data: contact
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({
        success: false,
        message: 'Lỗi server'
      });
    }
  },

  async list(req, res) {
    try {
      const page = Number(req.query.page || 1);
      const limit = Number(req.query.limit || 20);

      const result = await Contact.findAll({ page, limit });

      res.json({
        success: true,
        data: result.items,
        pagination: result.pagination
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({
        success: false,
        message: 'Lỗi khi lấy danh sách liên hệ'
      });
    }
  },

  async detail(req, res) {
    try {
      const contactId = Number(req.params.id);
      if (!contactId) {
        return res.status(400).json({
          success: false,
          message: 'ID liên hệ không hợp lệ'
        });
      }

      const contact = await Contact.findById(contactId);
      if (!contact) {
        return res.status(404).json({
          success: false,
          message: 'Liên hệ không tồn tại'
        });
      }

      return res.json({
        success: true,
        data: contact
      });
    } catch (err) {
      console.error(err);
      return res.status(500).json({
        success: false,
        message: 'Lỗi server'
      });
    }
  },

  async markProcessing(req, res) {
    try {
      const contactId = Number(req.params.id);
      if (!contactId) {
        return res.status(400).json({
          success: false,
          message: 'ID liên hệ không hợp lệ'
        });
      }
      const adminId = req.user.id;

      const ok = await Contact.markProcessing(contactId, adminId);
      if (!ok) {
        return res.status(400).json({
          success: false,
          message: 'Không thể chuyển sang trạng thái xử lý'
        });
      }

      res.json({
        success: true,
        message: 'Đã đánh dấu đang xử lý'
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({
        success: false,
        message: 'Lỗi server'
      });
    }
  },

  async markReplied(req, res) {
    try {
      const contactId = Number(req.params.id);
      const adminId = req.user.id;

      const ok = await Contact.markReplied(contactId, adminId);
      if (!ok) {
        return res.status(400).json({
          success: false,
          message: 'Không thể đánh dấu đã phản hồi'
        });
      }

      res.json({
        success: true,
        message: 'Đã đánh dấu đã phản hồi'
      });
    } catch (err) {
      console.error(err);
      res.status(500).json({
        success: false,
        message: 'Lỗi server'
      });
    }
  }
};

export default contactController;