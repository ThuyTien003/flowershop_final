import { useEffect, useState } from 'react';
import { getWishlist, removeFromWishlist } from '@/services/api';
import { Link } from 'react-router-dom';
import { FaHeart } from 'react-icons/fa';
import { formatPrice } from '@/utils/format';

export default function Wishlist() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const res = await getWishlist();
      setItems(res.data.data || []);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);

  const remove = async (pid) => {
    setItems((prev) => prev.filter((p) => p.product_id !== pid));
    try {
      await removeFromWishlist(pid);
    } catch (e) {
      console.error(e);
      load();
    }
  };

  if (loading) return <div className="max-w-[1000px] my-6 mx-auto p-4">Đang tải...</div>;

  return (
    <div className="max-w-[1000px] my-6 mx-auto p-4">
      <h1 className="text-2xl font-bold mb-4">Danh sách yêu thích</h1>
      {items.length === 0 ? (
        <div>Chưa có sản phẩm nào. <Link to="/products">Xem sản phẩm</Link></div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
          {items.map((p) => (
            <div key={p.product_id} className="border border-gray-300 rounded-xl overflow-hidden bg-white relative">
              <Link to={`/products/${p.product_id}`} className="no-underline text-inherit">
                <div className="relative aspect-square bg-gray-50">
                  <img src={p.image_url || p.primary_image || 'https://via.placeholder.com/400x300?text=No+Image'} alt={p.name} className="w-full h-full object-cover" />
                  <button
                    aria-label="Bỏ yêu thích"
                    onClick={(e) => { e.preventDefault(); e.stopPropagation(); remove(p.product_id); }}
                    className="absolute top-2 right-2 w-9 h-9 rounded-full border border-[#0f3524] bg-[#0f3524] text-white grid place-items-center shadow-[0_2px_8px_rgba(0,0,0,0.08)] cursor-pointer transition-[transform_0.15s_ease,background_0.2s_ease,color_0.2s_ease,border-color_0.2s_ease] hover:bg-white hover:border-red-500 hover:text-red-500"
                  >
                    <FaHeart />
                  </button>
                </div>
                <div className="p-2.5 grid gap-1">
                  <div>{p.name}</div>
                  <div className="text-[#e85d04] font-bold">{formatPrice(p.price)}</div>
                </div>
              </Link>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

