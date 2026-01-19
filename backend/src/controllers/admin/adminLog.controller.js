import AdminLog from '../../models/admin/adminLog.model.js';

const adminLogController = {
  async list(req, res) {
    try {
      const { page = 1, limit = 20, action, resource, user, startDate, endDate } = req.query;

      const result = await AdminLog.list({
        page: Number(page),
        limit: Number(limit),
        action,
        resource,
        user,
        startDate,
        endDate,
      });

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error('Liệt kê lỗi nhật ký quản trị:', error);
      res.status(500).json({
        success: false,
        message: 'Lỗi khi tải nhật ký quản trị',
        error: error.message,
      });
    }
  },
};

export default adminLogController;
