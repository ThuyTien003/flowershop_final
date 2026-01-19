import { useEffect, useState, useCallback } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fetchOrderDetail, cancelOrder as cancelOrderApi } from '@/services/api';
import { formatPrice } from '@/utils/format';


export default function OrderDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState(null);
  const [error, setError] = useState('');
  const [cancelling, setCancelling] = useState(false);

  const fetchOrder = useCallback(async () => {
  if (!id) return;

  try {
    setLoading(true);
    setError('');

    const res = await fetchOrderDetail(id);
    const data = res.data?.data;

    if (!data) {
      setError('Không tìm thấy đơn hàng.');
      setOrder(null);
    } else {
      setOrder(data);
    }
  } catch (e) {
    setError(e.message || 'Lỗi khi tải đơn hàng.');
  } finally {
    setLoading(false);
  }
}, [id]);

useEffect(() => {
  fetchOrder();
}, [fetchOrder]);


//   useEffect(() => {
//   const timer = setInterval(() => {
//     fetchOrder();
//   }, 5000);

//   return () => clearInterval(timer);
// }, [id]);


  const canCancel = order && ['pending', 'processing'].includes(order.status);

  const onCancel = async () => {
    if (!canCancel) return;
    const reason = prompt('Lý do hủy đơn (tuỳ chọn):', '');
    try {
      setCancelling(true);
      const res = await cancelOrderApi(id, reason || '');
      alert('Đã hủy đơn hàng');
      setOrder(res.data?.data);
    } catch (e) {
      alert(e.message || 'Hủy đơn thất bại');
    } finally {
      setCancelling(false);
    }
  };

  const getStatusClass = (status) => {
    const s = status?.toLowerCase();
    if (s === 'delivered') return 'text-green-600 font-semibold';
    if (s === 'cancelled') return 'text-red-600 font-semibold';
    if (s === 'processing') return 'text-indigo-600 font-semibold';
    return 'text-amber-600 font-semibold';
  };

  if (loading)
    return (
      <div className="max-w-4xl mx-auto p-6 text-center text-lg font-medium">
        Đang tải chi tiết đơn hàng...
      </div>
    );

  if (error)
    return (
      <div className="max-w-4xl mx-auto p-6 text-center">
        <div className="text-red-700 font-medium mb-4">Lỗi: {error}</div>
        <button
          onClick={fetchOrder}
          className="px-4 py-2 bg-indigo-600 text-white rounded-lg hover:bg-indigo-700 transition"
        >
          Thử lại
        </button>
      </div>
    );

  if (!order)
    return (
      <div className="max-w-4xl mx-auto p-6 text-center text-red-600">
        Không có dữ liệu đơn hàng
      </div>
    );

  // const shippingCost = Number(order.shipping?.cost || order.shipping_cost || 0);
  // const items = order.items || [];
  // const subtotal = items.reduce(
  //   (s, it) => s + Number(it.subtotal || it.quantity * it.unit_price || 0),
  //   0
  // );
  // const total = Number(order.total_amount || subtotal + shippingCost);

const items = order.items || [];
const subtotal = items.reduce(
  (s, it) => s + Number(it.subtotal || it.quantity * it.unit_price || 0),
  0
);

const shippingCost = Number(order.shipping_fee || 0);

const couponCode = order.coupon_code || order.coupon?.code;
const discountType = order.discount_type || order.coupon?.discount_type;
const discountValue = order.discount_value || order.coupon?.discount_value;

let discountAmount = 0;
if (discountType === 'percentage' && discountValue) {
  discountAmount = (subtotal * discountValue) / 100;
} else if (discountValue) {
  discountAmount = Math.min(Number(discountValue), subtotal);
}

const total = Math.max(0, subtotal + shippingCost - discountAmount);

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
<nav className="text-xs sm:text-sm text-gray-500 mb-4 flex flex-wrap gap-1 sm:gap-2 justify-center sm:justify-start">
        <Link to="/" className="hover:text-indigo-600">Trang chủ</Link>
        <span>/</span>
        <Link to="/profile" className="hover:text-indigo-600">Tài khoản</Link>
        <span>/</span>
        <span className="font-medium text-gray-700">Đơn #{order.order_id}</span>
      </nav>

      <h1 className="text-xl sm:text-2xl font-bold text-gray-800 mb-6 text-center sm:text-left">
        Chi tiết đơn hàng #{order.order_id}
      </h1>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <section className="lg:col-span-2 border border-gray-200 rounded-xl p-4 sm:p-6 bg-white shadow-sm">
          <h3 className="text-lg font-semibold text-gray-700 mb-3 border-b pb-2">
            Thông tin chung
          </h3>
          <div className="grid gap-3 text-sm sm:text-base leading-relaxed">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <b className="font-medium text-gray-600">Mã đơn hàng:</b>{' '}
                <span>#{order.order_id}</span>
              </div>
              <div>
                <b className="font-medium text-gray-600">Ngày đặt:</b>{' '}
                <span>{new Date(order.created_at || order.order_date).toLocaleString('vi-VN')}</span>
              </div>
              <div>
                <b className="font-medium text-gray-600">Trạng thái:</b>{' '}
                <span className={`${getStatusClass(order.status)} capitalize`}>
                  {order.status}
                </span>
              </div>
          
            </div>

            <div className="mt-2 pt-3 border-t border-gray-100">
              <h4 className="font-semibold text-gray-700 mb-2">Thông tin giao hàng</h4>
              <div className="space-y-2">
                <div>
                  <b className="font-medium text-gray-600">Tên người nhận:</b>{' '}
                  <span>
                    {order.receiver_name || order.user_full_name || '-'}
                  </span>
                </div>
                <div>
                  <b className="font-medium text-gray-600">Điện thoại:</b>{' '}
                  <span>
                    {order.receiver_phone || order.user_phone || '-'}
                  </span>
                </div>
                <div>
                  <b className="font-medium text-gray-600">Địa chỉ:</b>{' '}
                  <span className="break-words">{order.shipping_address || '-'}</span>
                </div>
              </div>
            </div>

            <div className="mt-2 pt-3 border-t border-gray-100">
              <h4 className="font-semibold text-gray-700 mb-2">Thông tin thanh toán</h4>
              <div className="space-y-2">
                <div>
                  <b className="font-medium text-gray-600">Phương thức:</b>{' '}
                  {order.payment?.method || order.payment_method || '-'}
                </div>
                {order.payment_status && (
                  <div>
                    <b className="font-medium text-gray-600">Trạng thái thanh toán:</b>{' '}
                    <span className={order.payment_status === 'paid' ? 'text-green-600' : 'text-amber-600'}>
                      {order.payment_status === 'paid' ? 'Đã thanh toán' : 'Chưa thanh toán'}
                    </span>
                  </div>
                )}
                {/* {order.payment_date && (
                  <div>
                    <b className="font-medium text-gray-600">Ngày thanh toán:</b>{' '}
                    <span>{new Date(order.payment_date).toLocaleString('vi-VN')}</span>
                  </div>
                )} */}
              </div>
            </div>

            {order.note && (
              <div className="mt-2 pt-3 border-t border-gray-100">
                <b className="font-medium text-gray-600">Ghi chú đơn hàng:</b>
                <div className="mt-1 p-3 bg-gray-50 rounded-lg border border-gray-200">
                  {order.note}
                </div>
              </div>
            )}
          </div>
        </section>

        <aside className="border border-gray-200 rounded-xl p-4 sm:p-6 bg-white shadow-sm h-fit">
          <h3 className="text-lg font-semibold text-gray-700 mb-3 border-b pb-2">
            Tóm tắt
          </h3>
          <div className="grid gap-2 text-sm sm:text-base">
            <div className="flex justify-between text-gray-600">
              <span>Tạm tính</span>
              <b>{formatPrice(subtotal)}</b>
            </div>
            <div className="flex justify-between text-gray-600 border-b border-dashed pb-2 mb-2">
              <span>Phí giao hàng</span>
              <b>{formatPrice(shippingCost)}</b>
            </div>

            {discountAmount > 0 && (
              <div className="flex justify-between text-amber-600 border-b border-dashed pb-2 mb-2">
                <div className="flex items-center">
                  <span>Mã giảm giá</span>
                  {couponCode && (
                    <span className="ml-2 px-2 py-0.5 bg-amber-100 text-amber-800 text-xs rounded-full">
                      {couponCode}
                      {discountType === 'percentage' 
                        ? ` (${discountValue}%)` 
                        : ''}
                    </span>
                  )}
                </div>
                <b>-{formatPrice(discountAmount)}</b>
              </div>
            )}
            
            <div className="flex justify-between font-extrabold text-lg text-gray-900 pt-2 border-t border-gray-200 mt-2">
              <span>Tổng cộng</span>
              <span className="text-orange-600">{formatPrice(total)}</span>
            </div>
          </div>

          {canCancel && (
            <button
              onClick={onCancel}
              disabled={cancelling}
              className="mt-4 w-full py-2.5 rounded-lg bg-red-600 hover:bg-red-700 text-white font-semibold transition disabled:opacity-50"
            >
              {cancelling ? 'Đang hủy...' : 'Hủy đơn hàng'}
            </button>
          )}
        </aside>
      </div>

      <section className="mt-6 border border-gray-200 rounded-xl p-4 sm:p-6 bg-white shadow-sm overflow-x-auto">
        <h3 className="text-lg font-semibold text-gray-700 mb-4 border-b pb-2">
          Chi tiết sản phẩm
        </h3>
        {items.length ? (
          <div className="flex flex-col divide-y divide-gray-100">
            {items.map((it) => (
              <div
                key={it.order_item_id || it.cart_item_id || it.id}
                className="py-4 hover:bg-gray-50 rounded-lg p-3 transition"
              >
                <div className="flex flex-col sm:flex-row gap-4">
                  <div className="flex-shrink-0">
                    {it.image_url ? (
                      <img
                        src={it.image_url}
                        alt={it.name}
                        className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-md border border-gray-200"
                        onError={(e) => {
                          e.target.src = 'https://via.placeholder.com/100';
                        }}
                      />
                    ) : (
                      <div className="w-20 h-20 sm:w-24 sm:h-24 bg-gray-100 rounded-md flex items-center justify-center text-gray-400">
                        <svg className="w-8 h-8" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
                        </svg>
                      </div>
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h4 className="font-medium text-gray-900 text-base sm:text-lg mb-1">
                      {it.product_id ? (
                        <Link 
                          to={`/products/${it.product_id}`}
                          className="hover:text-indigo-600 transition-colors"
                        >
                          {it.name}
                        </Link>
                      ) : (
                        it.name
                      )}
                    </h4>
                    
                    <div className="text-sm text-gray-500 space-y-1">
                      <p>
                        <span className="font-medium">Đơn giá:</span>{' '}
                        {formatPrice(it.unit_price)}
                      </p>
                      <p>
                        <span className="font-medium">Số lượng:</span> {it.quantity}
                        {it.quantity > 1 && (
                          <span className="text-gray-400 ml-1">(x{it.quantity} = {formatPrice(it.unit_price * it.quantity)})</span>
                        )}
                      </p>
                      
                      {it.variant && (
                        <p>
                          <span className="font-medium">Phân loại:</span>{' '}
                          <span className="bg-gray-100 px-2 py-0.5 rounded text-gray-700 text-xs">
                            {it.variant}
                          </span>
                        </p>
                      )}
                      
                      {it.sku && (
                        <p className="text-xs text-gray-400">
                          <span className="font-medium">Mã SP:</span> {it.sku}
                        </p>
                      )}
                    </div>
                  </div>
                  
                  <div className="text-right flex-shrink-0 ml-4">
                    <div className="font-semibold text-gray-900 text-base sm:text-lg">
                      {formatPrice(it.subtotal || it.quantity * it.unit_price)}
                    </div>
                    {it.original_price > it.unit_price && (
                      <div className="text-sm text-gray-500 line-through">
                        {formatPrice(it.original_price * it.quantity)}
                      </div>
                    )}
                  </div>
                </div>
                
                {it.note && (
                  <div className="mt-2 text-sm bg-amber-50 border-l-4 border-amber-400 p-2 rounded-r">
                    <span className="font-medium">Ghi chú:</span> {it.note}
                  </div>
                )}
              </div>
            ))}
          </div>
        ) : (
          <div className="text-center text-gray-500 py-4">Không có sản phẩm nào</div>
        )}
      </section>

      <div className="mt-6 flex justify-center sm:justify-start">
        <button
          onClick={() => navigate('/profile')}
          className="px-4 py-2 rounded-lg border border-gray-300 bg-white text-gray-700 hover:bg-gray-50 transition text-sm sm:text-base"
        >
          Về trang tài khoản
        </button>
      </div>
    </div>
  );
}

