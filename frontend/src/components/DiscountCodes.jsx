import { useEffect, useState } from 'react';
import { getActiveCoupons } from '@/services/api';
import { FaTag } from 'react-icons/fa';

const normalizeCoupon = (coupon) => ({
  id: coupon.id || coupon.coupon_id,
  code: coupon.code || coupon.coupon_code,
  discount_type: coupon.discount_type,
  discount_value: parseFloat(coupon.discount_value || coupon.discount_amount || 0),
  min_order_value: parseFloat(coupon.min_order_value || 0),
  used_count: parseInt(coupon.used_count || coupon.usage_count || 0, 10),
  usage_limit: coupon.usage_limit ? parseInt(coupon.usage_limit, 10) : null,
  is_active: Boolean(coupon.is_active),
  start_date: coupon.start_date || null,
  end_date: coupon.end_date || null,
});

export default function DiscountCodes() {
  const [coupons, setCoupons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const fetchCoupons = async () => {
      try {
        const res = await getActiveCoupons();
        const rawData = Array.isArray(res.data) ? res.data : res.data?.data || [];
        const processedCoupons = rawData.map(normalizeCoupon);
        setCoupons(processedCoupons);
      } catch (err) {
        console.error('Error fetching coupons:', err);
        setError('Không thể tải mã giảm giá. Vui lòng thử lại sau.');
      } finally {
        setLoading(false);
      }
    };

    fetchCoupons();
  }, []);

  const formatCurrency = (amount) =>
    new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND', minimumFractionDigits: 0 }).format(amount);

  const formatDate = (dateString) =>
    dateString ? new Date(dateString).toLocaleDateString('vi-VN', { day: '2-digit', month: '2-digit', year: 'numeric' }) : 'Không hạn';

  const isCouponValid = (coupon) => {
    if (!coupon || !coupon.is_active) return false;
    const now = new Date();
    const start = coupon.start_date ? new Date(coupon.start_date) : null;
    const end = coupon.end_date ? new Date(coupon.end_date) : null;
    if (start && now < start) return false;
    if (end && now > end) return false;
    if (coupon.usage_limit !== null && coupon.used_count >= coupon.usage_limit) return false;
    return true;
  };

  if (loading) return <div className="text-center py-4">Đang tải mã giảm giá...</div>;
  if (error) return <div className="text-center text-red-500 py-4">{error}</div>;

  const activeCoupons = coupons.filter(isCouponValid);

  if (activeCoupons.length === 0) {
    return (
      <section className="py-8 bg-gray-50">
        <div className="container mx-auto px-4">
          <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">Mã Giảm Giá Hấp Dẫn</h2>
          <div className="text-center text-gray-500 py-8">
            Hiện chưa có mã giảm giá nào đang hoạt động. Vui lòng quay lại sau nhé!
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="py-8 bg-gray-50">
      <div className="container mx-auto px-4">
        <h2 className="text-2xl font-bold text-center mb-6 text-gray-800">Mã Giảm Giá Hấp Dẫn</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
          {activeCoupons.map((coupon) => {
            const remainingUses =
              coupon.usage_limit !== null ? Math.max(0, coupon.usage_limit - coupon.used_count) : '∞';
            return (
              <div
                key={coupon.id || coupon.code}
                className="bg-white rounded-lg shadow-md overflow-hidden border-l-4 border-pink-500 hover:shadow-lg transition-shadow duration-300"
              >
                <div className="p-4">
                  <div className="flex items-center justify-between mb-3">
                    <div className="flex items-center">
                      <FaTag className="text-pink-500 mr-2" />
                      <h3 className="font-bold text-lg text-gray-800">{coupon.code}</h3>
                    </div>
                    <span className="bg-pink-100 text-pink-800 text-xs font-semibold px-2.5 py-0.5 rounded whitespace-nowrap">
                      {coupon.discount_type === 'percentage'
                        ? `${coupon.discount_value}%`
                        : `-${formatCurrency(coupon.discount_value)}`}
                    </span>
                  </div>

                  <div className="text-sm text-gray-600 mb-3">
                    {coupon.discount_type === 'percentage'
                      ? `Giảm ${coupon.discount_value}% cho đơn hàng`
                      : `Giảm ${formatCurrency(coupon.discount_value)} cho đơn hàng`}
                    {coupon.min_order_value > 0 && (
                      <div className="mt-1 text-xs">Áp dụng cho đơn từ {formatCurrency(coupon.min_order_value)}</div>
                    )}
                  </div>

                  <div className="flex justify-between items-center text-xs text-gray-500">
                    <span>HSD: {formatDate(coupon.end_date)}</span>
                    <span className="text-pink-600 font-medium">
                      Còn {remainingUses}/{coupon.usage_limit || '∞'} mã
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

