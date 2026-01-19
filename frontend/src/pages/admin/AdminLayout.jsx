import { Link, Outlet, useLocation } from 'react-router-dom';
import { useState } from 'react';
import { Menu, X } from 'lucide-react';

export default function AdminLayout() {
  const location = useLocation();
  const [open, setOpen] = useState(false);
  const isActive = (path) => location.pathname === path;

  const links = [
  { to: '/admin', label: 'Bảng điều khiển' },
  { to: '/admin/users', label: 'Người dùng' },
  { to: '/admin/categories', label: 'Danh mục' },
  { to: '/admin/products', label: 'Sản phẩm' },
  { to: '/admin/orders', label: 'Đơn hàng' },
  { to: '/admin/logs', label: 'Nhật ký hệ thống' },
  { to: '/admin/product-history', label: 'Lịch sử sản phẩm' },
  { to: '/admin/sliders', label: 'Slider trang chủ' },
  { to: '/admin/contacts', label: 'Liên hệ' },
  { to: '/admin/coupons', label: 'Mã giảm giá' },
];


  return (
    <div className="flex flex-col md:grid md:grid-cols-[240px_1fr] max-w-[1200px] mx-auto gap-4 px-4 py-4">
      <div className="flex items-center justify-between md:hidden mb-2">
        <h1 className="font-bold text-lg">Trang quản trị</h1>
        <button
          className="p-2 rounded-md hover:bg-gray-100"
          onClick={() => setOpen(true)}
          aria-label="Mở menu"
        >
          <Menu size={22} />
        </button>
      </div>

      <aside
        className={`fixed md:static top-0 left-0 h-full md:h-fit bg-white border-r border-gray-200 w-64 md:w-auto z-40 transform transition-transform duration-300 ${
          open ? 'translate-x-0' : '-translate-x-full md:translate-x-0'
        }`}
      >
        <div className="flex items-center justify-between p-3 border-b md:hidden">
         <span className="font-bold">Danh mục</span>
          <button onClick={() => setOpen(false)}>
            <X size={22} />
          </button>
        </div>

        <div className="p-3 font-black border-b border-gray-200 bg-gray-50 hidden md:block">
          Trang quản trị
        </div>

        <nav className="grid p-2 overflow-y-auto max-h-[calc(100vh-80px)]">
          {links.map((link) => (
            <Link
              key={link.to}
              to={link.to}
              onClick={() => setOpen(false)}
              className={`px-3 py-2.5 no-underline text-gray-700 font-bold rounded-lg m-1 ${
                isActive(link.to) ? 'bg-green-900 text-white' : 'hover:bg-gray-100'
              }`}
            >
              {link.label}
            </Link>
          ))}
        </nav>
      </aside>

      {open && (
        <div
          className="fixed inset-0 bg-black/40 z-30 md:hidden"
          onClick={() => setOpen(false)}
        ></div>
      )}

      <section className="min-h-[400px] md:pl-0">
        <div className="grid gap-4">
          <Outlet />
        </div>
      </section>
    </div>
  );
}

