import User from '../../models/admin/user.model.js';
import { logAdminAction } from '../../utils/adminLogger.js';

const adminUserController = {
  async create(req, res) {
    try {
      const { username, email, password, full_name, phone, address, role = 'user' } = req.body || {};
      if (!username || !email || !password || String(password).length < 6) {
        return res.status(400).json({ success: false, message: 'username, email và password (>=6) là bắt buộc' });
      }
      if (!['user', 'admin'].includes(role)) {
        return res.status(400).json({ success: false, message: 'role không hợp lệ' });
      }

      const created = await User.create({ username, email, password, full_name, phone, address, role });
      await logAdminAction(req, 'create', 'users', created.user_id, { username, email, role });

      res.status(201).json({ success: true, message: 'Người dùng đã tạo', data: created });
    } catch (error) {
      console.error('Lỗi khi tạo người dùng:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi tạo người dùng', error: error.message });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      const { username, email, full_name, phone, address } = req.body || {};
      const updated = await User.adminUpdate(id, { username, email, full_name, phone, address });
      if (!updated) return res.status(404).json({ success: false, message: 'Người dùng không tồn tại' });

      await logAdminAction(req, 'update', 'users', id, { username, email });
      res.json({ success: true, message: 'Người dùng đã cập nhật', data: updated });
    } catch (error) {
      console.error('Lỗi khi cập nhật người dùng:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi cập nhật người dùng', error: error.message });
    }
  },

  async remove(req, res) {
    try {
      const { id } = req.params;
      const ok = await User.adminDelete(id);
      if (!ok) return res.status(404).json({ success: false, message: 'Người dùng không tồn tại' });

      await logAdminAction(req, 'delete', 'users', id, null);
      res.json({ success: true, message: 'Người dùng đã xóa' });
    } catch (error) {
      console.error('Lỗi khi xóa người dùng:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi xóa người dùng', error: error.message });
    }
  },

  async list(req, res) {
    try {
      const { page = 1, limit = 20, q, role } = req.query;
      const result = await User.adminList({ page, limit, q, role });
      res.json({ success: true, data: result.data, pagination: result.pagination });
    } catch (error) {
      console.error('Lỗi khi liệt kê người dùng:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi liệt kê người dùng', error: error.message });
    }
  },

  async updateRole(req, res) {
    try {
      const { id } = req.params;
      const { role } = req.body;
      if (!role || !['user', 'admin'].includes(role)) {
        return res.status(400).json({ success: false, message: 'Vai trò không hợp lệ' });
      }
      const updated = await User.adminUpdateRole(id, role);
      await logAdminAction(req, 'update', 'users', id, { role });
      res.json({ success: true, message: 'Vai trò đã cập nhật', data: updated });
    } catch (error) {
      console.error('Lỗi khi cập nhật vai trò:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi cập nhật vai trò', error: error.message });
    }
  },

  async resetPassword(req, res) {
    try {
      const { id } = req.params;
      const { newPassword, new_password } = req.body;
      const password = newPassword || new_password;
      if (!password || String(password).length < 6) {
        return res.status(400).json({ success: false, message: 'Mật khẩu phải có ít nhất 6 ký tự' });
      }

      await User.adminResetPassword(id, password);
      await logAdminAction(req, 'update', 'users.password', id, null);

      res.json({ success: true, message: 'Đặt lại mật khẩu thành công' });
    } catch (error) {
      console.error('Lỗi khi đặt lại mật khẩu:', error);
      res.status(500).json({ success: false, message: 'Lỗi khi đặt lại mật khẩu', error: error.message });
    }
  }
};

export default adminUserController;
