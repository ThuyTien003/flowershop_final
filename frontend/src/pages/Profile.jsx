import { useEffect, useState, useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { getProfile, changePassword, updateProfile } from '@/services/api';
import { formatDate, formatPrice } from '@/utils/format';
import { getAuthToken } from '@/utils/session';

export default function Profile() {
  const [profile, setProfile] = useState(null);
  const [loading, setLoading] = useState(true);
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');
  const [pwd, setPwd] = useState({ currentPassword: '', newPassword: '' });
  const [orders, setOrders] = useState([]);
  const [ordersLoading, setOrdersLoading] = useState(true);
  const [ordersErr, setOrdersErr] = useState('');
  const [activeTab, setActiveTab] = useState('orders');
  const [isEditing, setIsEditing] = useState(false);
const [form, setForm] = useState({
  full_name: '',
  phone: '',
  address: ''
});

  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getProfile();
        setProfile(res.data);
        setForm({
        full_name: res.data.full_name || '',
        phone: res.data.phone || '',
        address: res.data.address || ''
      });

      } catch (e) {
        setErr(e?.response?.data?.message || 'Không tải được hồ sơ');
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

 const token = getAuthToken();

const loadOrders = useCallback(async (p = 1) => {
  try {
    setOrdersLoading(true);
    setOrdersErr('');

    const res = await fetch(`/api/orders/my?page=${p}&limit=50`, {
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      },
    });

    const data = await res.json();
    if (!res.ok) throw new Error(data?.message || 'Không tải được đơn hàng');

    setOrders(data.data || []);
  } catch (e) {
    setOrdersErr(e.message);
  } finally {
    setOrdersLoading(false);
  }
}, [token]);


    useEffect(() => {
    loadOrders(1);
  }, [loadOrders]);


  const onChangePwd = async (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    try {
      await changePassword(pwd);
      setMsg('Đổi mật khẩu thành công');
      setPwd({ currentPassword: '', newPassword: '' });
    } catch (e) {
      setErr(e?.response?.data?.message || 'Đổi mật khẩu thất bại');
    }
  };

  const onLogout = () => {
    try {
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');
      navigate('/login');
    } catch {
      navigate('/login');
    }
  };

  if (loading) return <div className="max-w-[1100px] mx-auto my-8 p-6">Đang tải...</div>;
  if (err) return <div className="max-w-[1100px] mx-auto my-8 p-6">Lỗi: {err}</div>;

  return (
    <div className="max-w-[1100px] mx-auto my-8 p-4 sm:p-6">
      <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center mb-5">
        <div className="text-[20px] font-bold text-center sm:text-left">TRANG TÀI KHOẢN</div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6">
        <aside className="p-4 bg-white border border-gray-200 rounded-xl h-fit shadow-sm">
          <div className="font-bold mb-2 text-center lg:text-left">TRANG TÀI KHOẢN</div>
          {profile && (
            <div className="mb-[10px] text-center lg:text-left">
              Xin chào, <b>{profile.full_name || profile.username}</b> !
            </div>
          )}
          <nav className="flex lg:flex-col justify-center lg:justify-start gap-2 flex-wrap">
            <button
              className={`px-3 py-[6px] rounded-lg border border-transparent text-[14px] ${
                activeTab === 'info'
                  ? 'bg-[#e85d04] text-white font-semibold'
                  : 'bg-transparent text-[#222] hover:text-[#e85d04]'
              }`}
              onClick={() => setActiveTab('info')}
            >
              Thông tin tài khoản
            </button>
            <button
              className={`px-3 py-[6px] rounded-lg border border-transparent text-[14px] ${
                activeTab === 'orders'
                  ? 'bg-[#e85d04] text-white font-semibold'
                  : 'bg-transparent text-[#222] hover:text-[#e85d04]'
              }`}
              onClick={() => setActiveTab('orders')}
            >
              Đơn hàng của bạn
            </button>
            <button
              className={`px-3 py-[6px] rounded-lg border border-transparent text-[14px] ${
                activeTab === 'password'
                  ? 'bg-[#e85d04] text-white font-semibold'
                  : 'bg-transparent text-[#222] hover:text-[#e85d04]'
              }`}
              onClick={() => setActiveTab('password')}
            >
              Đổi mật khẩu
            </button>
            <button
              className="px-3 py-[6px] rounded-lg border border-transparent text-[14px] text-[#b00020] hover:bg-[#fee2e2]"
              onClick={onLogout}
            >
              Đăng xuất
            </button>
          </nav>
        </aside>

        <section className="bg-white border border-gray-200 rounded-xl p-4 sm:p-6 shadow-sm">
          {activeTab === 'info' && (
            <div>
              <h2 className="mt-0 mb-3 text-center">Thông tin tài khoản</h2>

              {!isEditing ? (
                <>
                  <div className="grid gap-2 text-[15px] sm:text-[16px]">
                    <div><b>Họ tên:</b> {profile.full_name || '-'}</div>
                    <div><b>Email:</b> {profile.email}</div>
                    <div><b>Tên đăng nhập:</b> {profile.username}</div>
                    <div><b>Điện thoại:</b> {profile.phone || '-'}</div>
                    <div><b>Địa chỉ:</b> {profile.address || '-'}</div>
                  </div>

                  <button
                    className="mt-4 px-4 py-2 bg-[#e85d04] text-white rounded-lg"
                    onClick={() => setIsEditing(true)}
                  >
                    Chỉnh sửa
                  </button>
                </>
              ) : (
                <form
                  className="grid gap-3 max-w-[420px] mx-auto sm:mx-0"
                  onSubmit={async (e) => {
                    e.preventDefault();

                    try {
                      const payload = {
                        full_name: form.full_name,
                        phone: form.phone,
                        address: form.address
                      };

                      console.log("Submit payload:", payload);
                      const res = await updateProfile(payload);
                      console.log("Update Profile Response:", res.data);

                      setProfile(res.data.user);
                      setIsEditing(false);
                    } catch (e) {
                      console.error(e.response?.data || e);
                      alert('Cập nhật thất bại');
                    }
                  }}
                >
                  <input
                    className="border p-2 rounded"
                    placeholder="Họ tên"
                    value={form.full_name}
                    onChange={(e) => setForm({ ...form, full_name: e.target.value })}
                  />
                  <input
                    className="border p-2 rounded"
                    placeholder="Điện thoại"
                    value={form.phone}
                    onChange={(e) => setForm({ ...form, phone: e.target.value })}
                  />
                  <input
                    className="border p-2 rounded"
                    placeholder="Địa chỉ"
                    value={form.address}
                    onChange={(e) => setForm({ ...form, address: e.target.value })}
                  />

                  <div className="flex gap-2">
                    <button
                      type="submit"
                      className="px-4 py-2 bg-[#0f3524] text-white rounded"
                    >
                      Lưu
                    </button>
                    <button
                      type="button"
                      className="px-4 py-2 border rounded"
                      onClick={() => setIsEditing(false)}
                    >
                      Hủy
                    </button>
                  </div>
                </form>
              )}
            </div>
          )}

          {activeTab === 'orders' && (
            <div>
              <h2 className="mt-0 mb-3 text-center sm:text-left">ĐƠN HÀNG CỦA BẠN</h2>
              {ordersLoading && <div>Đang tải danh sách đơn hàng...</div>}
              {ordersErr && <div className="text-[#b00020] bg-[#fdecea] p-2 rounded">{ordersErr}</div>}
              {!ordersLoading && !ordersErr && (
                <>
                  {orders.length === 0 ? (
                    <div>Chưa có đơn hàng nào.</div>
                  ) : (
                    <div className="overflow-x-auto">
                      <table className="w-full border-collapse min-w-[720px] text-[14px]">
                        <thead>
                          <tr className="bg-[#e85d04] text-white">
                            <th className="text-left py-[10px] px-[12px] font-bold">Đơn hàng</th>
                            <th className="text-left py-[10px] px-[12px] font-bold">Ngày</th>
                            <th className="text-left py-[10px] px-[12px] font-bold">Địa chỉ</th>
                            <th className="text-left py-[10px] px-[12px] font-bold">Giá trị</th>
                            <th className="text-left py-[10px] px-[12px] font-bold">Thanh toán</th>
                            <th className="text-left py-[10px] px-[12px] font-bold">Trạng thái</th>
                          </tr>
                        </thead>
                        <tbody>
                          {orders.map((o) => (
                            <tr key={o.order_id} className="border-b border-[#f1f1f1]">
                              <td className="py-[10px] px-[12px]">
                                <Link to={`/orders/${o.order_id}`} className="text-[#0a58ca] hover:underline">
                                  #{o.order_id}
                                </Link>
                              </td>
                              <td className="py-[10px] px-[12px]">{formatDate(o.created_at)}</td>
                              <td className="py-[10px] px-[12px]">{o.shipping_address || '-'}</td>
                              <td className="py-[10px] px-[12px]">{formatPrice(o.total_amount || 0)}</td>
                              <td className="py-[10px] px-[12px]">{o.payment_status || 'Chưa thu tiền'}</td>
                              <td className="py-[10px] px-[12px] capitalize">{o.status || '-'}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </>
              )}
            </div>
          )}

          {activeTab === 'password' && (
            <div>
              <h2 className="mt-0 mb-3 text-center sm:text-left">Đổi mật khẩu</h2>
              <form onSubmit={onChangePwd} className="grid gap-[10px] max-w-[420px] mx-auto sm:mx-0">
                {msg && <div className="text-[#0a7] bg-[#e8fff3] p-2 rounded">{msg}</div>}
                {err && <div className="text-[#b00020] bg-[#fdecea] p-2 rounded">{err}</div>}
                <label className="text-[14px] font-medium">Mật khẩu hiện tại</label>
                <input
                  className="py-[10px] px-[12px] border border-[#ddd] rounded-[10px] w-full"
                  type="password"
                  value={pwd.currentPassword}
                  onChange={(e) => setPwd({ ...pwd, currentPassword: e.target.value })}
                  required
                />
                <label className="text-[14px] font-medium">Mật khẩu mới</label>
                <input
                  className="py-[10px] px-[12px] border border-[#ddd] rounded-[10px] w-full"
                  type="password"
                  value={pwd.newPassword}
                  onChange={(e) => setPwd({ ...pwd, newPassword: e.target.value })}
                  required
                />
                <button
                  className="py-[10px] px-[14px] rounded-[10px] border border-[#0f3524] bg-[#0f3524] text-white font-bold hover:bg-[#14452F] transition-colors"
                  type="submit"
                >
                  Cập nhật
                </button>
              </form>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

