import { Link, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { FaHeart, FaShoppingCart } from 'react-icons/fa';
import { addToWishlist, removeFromWishlist, checkWishlist, addToCartApi } from '@/services/api';
import { useAuth } from '@/hooks/useAuth';
import { formatPrice } from '@/utils/format';
import { toast } from 'react-hot-toast';

export default function ProductCard({ product }) {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [wishlisted, setWishlisted] = useState(false);
  const [wlLoading, setWlLoading] = useState(false);
  const [cartLoading, setCartLoading] = useState(false);
  const img = product.primary_image || product.image_url || 'https://via.placeholder.com/400x300?text=No+Image';

  useEffect(() => {
    let mounted = true;
    const load = async () => {
      try {
        const res = await checkWishlist(product.product_id);
        if (mounted) setWishlisted(!!res?.data?.in_wishlist);
      } catch {
        // ignore
      }
    };
    if (user) load();
    return () => { mounted = false; };
  }, [product.product_id, user]);

  const toggleWishlist = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    if (!user) {
      toast.error('Vui lòng đăng nhập để sử dụng chức năng này');
      navigate('/login');
      return;
    }
    if (wlLoading) return;
    try {
      setWlLoading(true);
      if (wishlisted) {
        await removeFromWishlist(product.product_id);
        setWishlisted(false);
      } else {
        await addToWishlist(product.product_id);
        setWishlisted(true);
        toast.success('Thêm vào yêu thích thành công');
      }
    } catch (err) {
      console.error(err);
    } finally {
      setWlLoading(false);
    }
  };

  const quickAddToCart = async (e) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (cartLoading) return;
    
    if (product.stock_quantity <= 0) {
      toast.error('Sản phẩm đã hết hàng');
      return;
    }
    
    if (!user) {
      toast.error('Vui lòng đăng nhập để sử dụng chức năng này');
      navigate('/login');
      return;
    }
    
    try {
      setCartLoading(true);
      await addToCartApi({ product_id: product.product_id, quantity: 1 });
      window.dispatchEvent(new Event('cart-updated'));
      toast.success('Thêm vào giỏ hàng thành công');
    } catch (err) {
      console.error(err);
      if (err.response?.data?.message) {
        toast.error(err.response.data.message);
      } else {
        toast.error('Có lỗi xảy ra, vui lòng thử lại');
      }
    } finally {
      setCartLoading(false);
    }
  };

  const isOutOfStock = product.stock_quantity <= 0;

  return (
    <Link
      to={`/product/${product.slug}`}
      className={`block border border-gray-200 rounded-xl overflow-hidden no-underline text-gray-900 bg-white shadow-sm transition-transform duration-200 ease-in-out hover:shadow-md hover:scale-105 relative ${
        isOutOfStock ? 'opacity-80' : ''
      }`}
    >
      {isOutOfStock && (
        <div className="absolute top-2 left-2 bg-red-500 text-white text-xs font-bold px-2 py-1 rounded z-10">
          HẾT HÀNG
        </div>
      )}

      <div className="relative aspect-[4/3] bg-gray-50">
        <img 
          src={img} 
          alt={product.name} 
          className={`w-full h-full object-cover ${isOutOfStock ? 'opacity-70' : ''}`} 
        />
        {!isOutOfStock && (
          <button
            aria-label="Thêm vào giỏ hàng"
            title="Thêm vào giỏ hàng"
            onClick={quickAddToCart}
            className={`absolute top-2 left-2 w-9 h-9 rounded-full border border-green-900 bg-white text-green-900 grid place-items-center shadow-md cursor-pointer transition-all duration-150 ease-in-out hover:scale-110 ${
              cartLoading ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <FaShoppingCart />
          </button>
        )}
        <button
          aria-label={wishlisted ? 'Bỏ yêu thích' : 'Thêm vào yêu thích'}
          onClick={toggleWishlist}
          className={`absolute top-2 right-2 w-9 h-9 rounded-full border grid place-items-center shadow-md cursor-pointer transition-all duration-150 ease-in-out hover:scale-110 ${
            wishlisted
              ? 'border-red-600 bg-white text-red-600'
              : 'border-green-900 bg-green-900 text-white'
          } ${wlLoading ? 'opacity-60 pointer-events-none' : ''}`}
        >
          <FaHeart />
        </button>
      </div>
      <div className="p-3.5 grid gap-2">
        <div className="font-bold leading-tight">{product.name}</div>
        <div className="flex items-center justify-between gap-2">
          <div className="text-green-600 font-extrabold">{formatPrice(product.price)}</div>
          {product.category_name && <span className="pill">{product.category_name}</span>}
        </div>
      </div>
    </Link>
  );
}

