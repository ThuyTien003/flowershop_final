import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useNavigate, Link } from 'react-router-dom';

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState({
    username: '',
    email: '',
    password: '',
    full_name: '',
    phone: '',
    address: ''
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const onChange = (e) => setForm({ ...form, [e.target.name]: e.target.value });

  const onSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      await register(form);
      navigate('/');
    } catch (err) {
      setError(err?.response?.data?.message || 'Đăng ký thất bại');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-green-50 via-white to-green-100 px-4">
      <div className="w-full max-w-lg bg-white p-8 rounded-2xl shadow-[0_10px_30px_rgba(0,0,0,0.08)] border border-gray-200">
        <h1 className="text-3xl font-semibold text-center text-gray-800 mb-6">
          Đăng ký
        </h1>

        <form onSubmit={onSubmit} className="grid gap-4">
          {error && (
            <div className="text-red-600 bg-red-50 border border-red-200 p-3 rounded-lg text-sm text-center">
              {error}
            </div>
          )}

          <div>
            <label className="block mb-1 text-gray-700 font-medium">Tên đăng nhập</label>
            <input
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-600 focus:border-green-600 outline-none transition"
              name="username"
              value={form.username}
              onChange={onChange}
              required
              placeholder="Nhập tên đăng nhập"
            />
          </div>

          <div>
            <label className="block mb-1 text-gray-700 font-medium">Email</label>
            <input
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-600 focus:border-green-600 outline-none transition"
              name="email"
              type="email"
              value={form.email}
              onChange={onChange}
              required
              placeholder="Nhập email của bạn"
            />
          </div>

          <div>
            <label className="block mb-1 text-gray-700 font-medium">Mật khẩu</label>
            <input
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-600 focus:border-green-600 outline-none transition"
              name="password"
              type="password"
              value={form.password}
              onChange={onChange}
              required
              placeholder="Tạo mật khẩu"
            />
          </div>

          <div>
            <label className="block mb-1 text-gray-700 font-medium">Họ tên</label>
            <input
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-600 focus:border-green-600 outline-none transition"
              name="full_name"
              value={form.full_name}
              onChange={onChange}
              placeholder="Nhập họ và tên"
            />
          </div>

          <div>
            <label className="block mb-1 text-gray-700 font-medium">Điện thoại</label>
            <input
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-600 focus:border-green-600 outline-none transition"
              name="phone"
              value={form.phone}
              onChange={onChange}
              placeholder="Nhập số điện thoại"
            />
          </div>

          <div>
            <label className="block mb-1 text-gray-700 font-medium">Địa chỉ</label>
            <input
              className="w-full p-3 border border-gray-300 rounded-xl focus:ring-2 focus:ring-green-600 focus:border-green-600 outline-none transition"
              name="address"
              value={form.address}
              onChange={onChange}
              placeholder="Nhập địa chỉ của bạn"
            />
          </div>

          <button
            className={`p-3 rounded-xl font-semibold transition text-white ${
              loading
                ? 'bg-green-900 opacity-80 cursor-not-allowed'
                : 'bg-[#0f3524] hover:bg-green-900'
            }`}
            type="submit"
            disabled={loading}
          >
            {loading ? 'Đang đăng ký...' : 'Đăng ký'}
          </button>
        </form>

        <p className="text-center text-gray-700 mt-6">
          Đã có tài khoản?{' '}
          <Link to="/login" className="text-green-700 font-semibold hover:underline">
            Đăng nhập
          </Link>
        </p>
      </div>
    </div>
  );
}

