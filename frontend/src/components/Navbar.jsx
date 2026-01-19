import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import {
  FaPhoneAlt,
  FaShoppingCart,
  FaUser,
  FaChevronDown,
  FaTools,
  FaBars,
  FaTimes
} from 'react-icons/fa';
import { useAuth } from '@/hooks/useAuth';
import { fetchCategories, getCartCount } from '@/services/api';
import { generateBreadcrumbs } from '@/utils/breadcrumbs';

export default function Navbar() {
  const [q, setQ] = useState('');
  const [categories, setCategories] = useState([]);
  const [menuOpen, setMenuOpen] = useState(false);
  const [cartCount, setCartCount] = useState(0);

  const navigate = useNavigate();
  const { user, logout } = useAuth();
  const location = useLocation();

  const onSearch = (e) => {
    e.preventDefault();
    navigate(`/products?q=${encodeURIComponent(q)}`);
    setMenuOpen(false);
  };

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetchCategories();
        setCategories(res.data.data || []);
      } catch (e) {
        console.error(e);
      }
    };
    load();
  }, []);

  useEffect(() => {
    let cancelled = false;

    const loadCount = async (e) => {
      if (!user) {
        setCartCount(0);
        return;
      }

      try {
        if (e?.detail?.orderedItems?.length > 0) {
          const orderedItems = e.detail.orderedItems;
          setCartCount((prev) =>
            Math.max(0, prev - orderedItems.reduce((s, i) => s + (i.quantity || 0), 0))
          );
          return;
        }

        const res = await getCartCount();
        if (!cancelled) {
          setCartCount(res.data?.data?.count || 0);
        }
      } catch {
        if (!cancelled) setCartCount(0);
      }
    };

    loadCount();
    const onUpdated = (e) => loadCount(e);
    window.addEventListener('cart-updated', onUpdated);

    return () => {
      cancelled = true;
      window.removeEventListener('cart-updated', onUpdated);
    };
  }, [user]);

  const handleLogout = async () => {
    try {
      await logout();
    } finally {
      window.dispatchEvent(new Event('cart-updated'));
    }
  };

  const categoryLink = (name) => {
    const cat = categories.find(
      (c) => (c.name || '').toLowerCase() === name.toLowerCase()
    );
    return cat
      ? `/category/${cat.slug || cat.name.toLowerCase().replace(/\s+/g, '-')}`
      : '/products';
  };

  const breadcrumbs = generateBreadcrumbs(
    location.pathname,
    location.search,
    categories
  );

  return (
    <>

      <header id="site-header" className="shadow-md w-full">
        <div className="fixed top-0 w-full z-[9999] bg-[#14452F] text-white shadow-lg">
          <div className="max-w-screen-xl mx-auto px-4 md:px-6 lg:px-8 flex items-center justify-between py-3 md:py-4">
            <Link
              to="/"
              className="font-bold text-xl md:text-2xl font-['Playfair_Display',serif]"
            >
              NHÀ HOA TƯƠI
            </Link>

            <form
              onSubmit={onSearch}
              className="hidden lg:flex gap-3 flex-1 mx-6"
            >
              <input
                type="text"
                placeholder="Tìm kiếm hoa..."
                value={q}
                onChange={(e) => setQ(e.target.value)}
                className="flex-1 px-4 py-2.5 rounded-full text-gray-900 text-sm focus:outline-none"
              />
              <button
                type="submit"
                className="px-5 py-2.5 rounded-full bg-[#0f3524] hover:bg-[#0e2f24]"
              >
                Tìm
              </button>
            </form>

            <div className="flex items-center gap-3 md:gap-4">
              <a
                href="tel:0965687352"
                className="hidden md:flex items-center gap-2 font-semibold"
              >
                <FaPhoneAlt />
                <span className="leading-tight">
                  <span className="text-xs block">Gọi giao hàng</span>
                  <span className="font-bold">0965 687 352</span>
                </span>
              </a>

            <div className="relative group">
              <button
                type="button"
                className="flex items-center gap-2 px-3 py-2 rounded-full border border-white/30 bg-transparent text-white font-bold hover:bg-white/10 transition"
              >
                <FaUser />
                <span className="hidden md:inline">
                  {user ? user.name || user.username || 'Tài khoản' : 'Tài khoản'}
                </span>
                <FaChevronDown className="transition-transform duration-200 group-hover:rotate-180" />
              </button>

              <div className="absolute right-0 mt-2 w-56 bg-white text-gray-900 border border-gray-200 rounded-lg shadow-xl z-50 p-2 opacity-0 invisible group-hover:opacity-100 group-hover:visible transition-all duration-200">
                {!user ? (
                  <>
                    <Link
                      to="/register"
                      className="block px-4 py-2 rounded-md font-semibold hover:bg-[#0f3524] hover:text-white"
                    >
                      Đăng ký
                    </Link>
                    <Link
                      to="/login"
                      className="block px-4 py-2 rounded-md font-semibold hover:bg-[#0f3524] hover:text-white"
                    >
                      Đăng nhập
                    </Link>
                    <Link
                      to="/wishlist"
                      className="block px-4 py-2 rounded-md font-semibold hover:bg-[#0f3524] hover:text-white"
                    >
                      Danh sách yêu thích
                    </Link>
                  </>
                ) : (
                  <>
                    <Link
                      to="/profile"
                      className="block px-4 py-2 rounded-md font-semibold hover:bg-[#0f3524] hover:text-white"
                    >
                      Tài khoản của tôi
                    </Link>
                    <Link
                      to="/wishlist"
                      className="block px-4 py-2 rounded-md font-semibold hover:bg-[#0f3524] hover:text-white"
                    >
                      Danh sách yêu thích
                    </Link>
                    {user?.role === 'admin' && (
                      <Link
                        to="/admin"
                        className="block px-4 py-2 rounded-md font-semibold hover:bg-[#0f3524] hover:text-white"
                      >
                        <FaTools className="inline mr-2" /> Trang quản trị
                      </Link>
                    )}
                    <button
                      onClick={handleLogout}
                      className="w-full text-left px-4 py-2 rounded-md font-semibold hover:bg-[#0f3524] hover:text-white"
                    >
                      Đăng xuất
                    </button>
                  </>
                )}
              </div>
            </div>

              <Link to="/cart" className="relative flex items-center gap-2 font-semibold">
                <FaShoppingCart />
                <span className="hidden md:inline">Giỏ hàng</span>
                {cartCount > 0 && (
                  <span className="absolute -top-2 -right-3 bg-[#e85d04] text-white rounded-full px-2 text-xs font-bold">
                    {cartCount}
                  </span>
                )}
              </Link>

              <button
                className="md:hidden text-2xl"
                onClick={() => setMenuOpen(!menuOpen)}
              >
                {menuOpen ? <FaTimes /> : <FaBars />}
              </button>
            </div>
          </div>

          <form onSubmit={onSearch} className="lg:hidden px-4 pb-3">
            <input
              type="text"
              value={q}
              onChange={(e) => setQ(e.target.value)}
              placeholder="Tìm kiếm hoa..."
              className="w-full px-4 py-2 rounded-full text-gray-900 text-sm"
            />
          </form>

          <div
            className={`bg-[#14452F] text-white transition-all overflow-hidden
            ${menuOpen ? 'max-h-[500px] opacity-100' : 'max-h-0 opacity-0'}
            md:max-h-none md:opacity-100`}
          >
            <nav className="flex flex-col md:flex-row justify-center text-center">
              <Link to="/" className="py-3 px-4 font-bold hover:bg-white/10">Trang chủ</Link>
              <Link to="/products" className="py-3 px-4 font-bold hover:bg-white/10">Sản phẩm</Link>
              {categories.map((cat) => (
                <Link
                  key={cat.category_id}
                  to={categoryLink(cat.name)}
                  className="py-3 px-4 font-bold hover:bg-white/10"
                >
                  {cat.name}
                </Link>
              ))}
              <Link to="/news" className="py-3 px-4 font-bold hover:bg-white/10">Tin tức</Link>
              <Link to="/contact" className="py-3 px-4 font-bold hover:bg-white/10">Liên hệ</Link>
            </nav>
          </div>

          <div className="bg-gray-100 border-b">
            <div className="max-w-screen-xl mx-auto px-4 py-2 text-sm flex flex-wrap gap-2">
              {breadcrumbs.map((bc, idx) => (
                <span key={idx} className="flex items-center gap-2">
                  {bc.to ? (
                    <Link to={bc.to} className="text-gray-600 hover:text-gray-800">
                      {bc.label}
                    </Link>
                  ) : (
                    <span className="font-bold text-gray-900">{bc.label}</span>
                  )}
                  {idx < breadcrumbs.length - 1 && <span>›</span>}
                </span>
              ))}
            </div>
          </div>
        </div>
      </header>
    </>
  );
}

