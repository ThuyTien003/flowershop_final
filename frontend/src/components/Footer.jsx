import { Link } from 'react-router-dom';
import { FaFacebookF, FaInstagram, FaPhoneAlt, FaEnvelope, FaMapMarkerAlt } from 'react-icons/fa';

export default function Footer() {
  return (
    <footer className="mt-10 bg-[#14452F] text-white">
      <div className="container mx-auto grid grid-cols-1 md:grid-cols-3 gap-8 py-8 px-4">
        
        <div>
          <h2 className="font-['Playfair Display', serif] font-bold text-2xl mb-4">NHÀ HOA TƯƠI</h2>
          <ul className="space-y-3 text-sm">
            <li className="flex items-start gap-2">
              <FaMapMarkerAlt className="mt-1 flex-shrink-0" />
              <span>Địa chỉ: 8 Châu Thị Hóa, Phường 4, Quận 8 (Online)</span>
            </li>
            <li className="flex items-center gap-2">
              <FaPhoneAlt />
              <a href="tel:0327458490" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">0327458490</a>
            </li>
            <li className="flex items-center gap-2">
              <FaEnvelope />
              <a href="mailto:nhahoatuoi@gmail.com" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">nhahoatuoi@gmail.com</a>
            </li>
          </ul>
          <div className="flex gap-3 mt-4">
            <a href="https://www.facebook.com/yenbinh.203" aria-label="Facebook" className="w-9 h-9 grid place-items-center rounded-full border border-white/40 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white">
              <FaFacebookF />
            </a>
            <a href="https://www.instagram.com/yenbinh.203/" aria-label="Instagram" className="w-9 h-9 grid place-items-center rounded-full border border-white/40 hover:bg-white/10 focus:outline-none focus:ring-2 focus:ring-white">
              <FaInstagram />
            </a>
          </div>
        </div>

        <div>
          <h2 className="font-bold mb-4 text-white">MENU</h2>
          <ul className="space-y-2 text-sm">
            <li><Link to="/" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">TRANG CHỦ</Link></li>
            <li><Link to="/products" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">TẤT CẢ SẢN PHẨM</Link></li>
            <li><Link to="/category/%20bo-hoa-tuoi" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">BÓ HOA TƯƠI</Link></li>
            <li><Link to="/category/hoa-khai-truong" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">HOA KHAI TRƯỜNG</Link></li>
            <li><Link to="/category/hoa-cuoi" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">HOA CƯỚI</Link></li>
            <li><Link to="/category/hoa-sap" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50"> HOA SÁP </Link></li>
            <li><Link to="/news" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">TIN TỨC</Link></li>
            <li><Link to="/contact" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">LIÊN HỆ</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="font-bold mb-4 text-white">CHÍNH SÁCH</h2>
          <ul className="space-y-2 text-sm">
            <li><Link to="/policies/payment" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">Hình Thức Thanh Toán</Link></li>
            <li><Link to="/policies/shipping" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">Chính sách giao hàng</Link></li>
            <li><Link to="/policies/privacy" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">Chính sách bảo mật thông tin</Link></li>
            <li><Link to="/policies/warranty" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">Chính sách bảo hành</Link></li>
            <li><Link to="/policies/terms" className="hover:text-yellow-500 focus:outline-none focus:ring-2 focus:ring-white/50">Điều khoản sử dụng</Link></li>
          </ul>
        </div>
      </div>

      <div className="border-t border-t-white/10 bg-[#14452F]">
        <div className="container mx-auto py-3 text-center text-white/85 text-sm px-4">
          <span>© {new Date().getFullYear()} NHÀ HOA TƯƠI. Yến Bình . Thủy Tiên</span>
        </div>
      </div>
    </footer>
  );
}

