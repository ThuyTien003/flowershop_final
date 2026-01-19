import User from '../../models/admin/user.model.js';
import pool from '../../config/db.config.js';
import { validateEmail, validatePassword, validateUsername, validateRequired } from '../../utils/validation.js';

function validatePhone(phone) {
  const phoneRegex = /^0\d{9}$/; // bắt đầu bằng 0, đủ 10 số
  return phoneRegex.test(phone);
}

function validateStrongPassword(password) {
  if (password.length < 8) {
    return { valid: false, message: 'Mật khẩu phải có ít nhất 8 ký tự' };
  }
  const regex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[\W_]).+$/;
  if (!regex.test(password)) {
    return {
      valid: false,
      message: 'Mật khẩu phải gồm chữ hoa, chữ thường, số và ký tự đặc biệt'
    };
  }
  return { valid: true };
}

const userController = {
  async register(req, res) {
    try {
      const { username, email, password, full_name, phone, address } = req.body;

      const requiredValidation = validateRequired(['username', 'email', 'password', 'full_name'], req.body);
      if (!requiredValidation.valid) {
        return res.status(400).json({ message: requiredValidation.message });
      }

      if (!validateUsername(username)) {
        return res.status(400).json({
          message: 'Tên đăng nhập phải có 3–20 ký tự, chỉ chứa chữ, số và dấu gạch dưới'
        });
      }

      if (!validateEmail(email)) {
        return res.status(400).json({ message: 'Email không hợp lệ' });
      }

      if (phone && !validatePhone(phone)) {
        return res.status(400).json({
          message: 'Số điện thoại phải bắt đầu bằng 0, đủ 10 số và không chứa ký tự đặc biệt'
        });
      }

      const passwordValidation = validateStrongPassword(password);
      if (!passwordValidation.valid) {
        return res.status(400).json({ message: passwordValidation.message });
      }

      const existingUsername = await User.findByUsername(username);
      if (existingUsername) {
        return res.status(400).json({ message: 'Username đã tồn tại' });
      }

      const existingEmail = await User.findByEmail(email);
      if (existingEmail) {
        return res.status(400).json({ message: 'Email đã được sử dụng' });
      }

      const user = await User.create({
        username,
        email,
        password,
        full_name,
        phone,
        address
      });

      // Sinh token JWT
      const token = User.generateToken(user);

      const { password_hash, ...userWithoutPassword } = user;

      res.status(201).json({
        message: 'Đăng ký thành công',
        user: userWithoutPassword,
        token
      });
    } catch (error) {
      console.error('Registration error:', error);
      res.status(500).json({ message: 'Lỗi khi đăng ký', error: error.message });
    }
  },

  async login(req, res) {
    try {
      const { email, password } = req.body;
      if (!email || !password) {
        return res.status(400).json({ message: 'Thiếu email hoặc mật khẩu' });
      } 

      const user = await User.findByEmail(email);
      if (!user) {
        return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
      }

      if (user.auth_provider === 'google') {
        return res.status(400).json({
          message: 'Tài khoản này đăng nhập bằng Google'
        });
      }
      const isValidPassword = await User.verifyPassword(password, user.password_hash);
      if (!isValidPassword) {
        return res.status(401).json({ message: 'Email hoặc mật khẩu không đúng' });
      }

      const token = User.generateToken(user);
      const { password_hash, ...userWithoutPassword } = user;

      res.json({
        message: 'Đăng nhập thành công',
        user: userWithoutPassword,
        token
      });
    } catch (error) {
      console.error('Login error:', error);
      res.status(500).json({ message: 'Lỗi khi đăng nhập', error: error.message });
    }
  },

  async getProfile(req, res) {
    try {
      const user = await User.findById(req.user.id);
      if (!user) {
        return res.status(404).json({ message: 'Không tìm thấy người dùng' });
      }

      const { password_hash, ...userWithoutPassword } = user;
      res.json(userWithoutPassword);
    } catch (error) {
      console.error('Get profile error:', error);
      res.status(500).json({ message: 'Lỗi khi lấy thông tin người dùng', error: error.message });
    }
  },

  async updateProfile(req, res) {
    try {
      const { full_name, phone, address } = req.body;

      if (phone && !validatePhone(phone)) {
        return res.status(400).json({
          message: 'Số điện thoại phải bắt đầu bằng 0, đủ 10 số và không chứa ký tự đặc biệt'
        });
      }

      const updatedUser = await User.updateProfile(req.user.id, {
        full_name,
        phone,
        address
      });

      const { password_hash, ...userWithoutPassword } = updatedUser;

      res.json({
        message: 'Cập nhật thông tin thành công',
        user: userWithoutPassword
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({ message: 'Lỗi khi cập nhật thông tin', error: error.message });
    }
  },

  async changePassword(req, res) {
    try {
      const { currentPassword, newPassword } = req.body;

      const newPasswordValidation = validateStrongPassword(newPassword);
      if (!newPasswordValidation.valid) {
        return res.status(400).json({ message: newPasswordValidation.message });
      }

      await User.changePassword(req.user.id, currentPassword, newPassword);
      res.json({ message: 'Đổi mật khẩu thành công' });
    } catch (error) {
      console.error('Change password error:', error);
      res.status(400).json({ message: error.message || 'Lỗi khi đổi mật khẩu' });
    }
  },

  async getAllUsers(req, res) {
    try {
      const [users] = await pool.execute('SELECT user_id, username, email, full_name, role, created_at FROM users');
      res.json(users);
    } catch (error) {
      console.error('Get all users error:', error);
      res.status(500).json({ message: 'Lỗi khi lấy danh sách người dùng', error: error.message });
    }
  },

  async getUserById(req, res) {
    try {
      const [users] = await pool.execute(
        'SELECT user_id, username, email, full_name, role, created_at FROM users WHERE user_id = ?',
        [req.params.id]
      );

      if (users.length === 0) {
        return res.status(404).json({ message: 'Không tìm thấy người dùng' });
      }

      res.json(users[0]);
    } catch (error) {
      console.error('Get user by ID error:', error);
      res.status(500).json({ message: 'Lỗi khi lấy người dùng', error: error.message });
    }
  },

  async updateUserRole(req, res) {
    try {
      const { role } = req.body;

      if (!['user', 'admin'].includes(role)) {
        return res.status(400).json({ message: 'Vai trò không hợp lệ' });
      }

      await pool.execute('UPDATE users SET role = ? WHERE user_id = ?', [role, req.params.id]);
      res.json({ message: 'Cập nhật quyền người dùng thành công' });
    } catch (error) {
      console.error('Update user role error:', error);
      res.status(500).json({ message: 'Lỗi khi cập nhật vai trò', error: error.message });
    }
  },

  async deleteUser(req, res) {
    try {
      await pool.execute('DELETE FROM users WHERE user_id = ?', [req.params.id]);
      res.json({ message: 'Xóa người dùng thành công' });
    } catch (error) {
      console.error('Delete user error:', error);
      res.status(500).json({ message: 'Lỗi khi xóa người dùng', error: error.message });
    }
  }
};

export default userController;
