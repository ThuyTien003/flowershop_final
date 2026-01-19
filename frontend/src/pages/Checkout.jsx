import { useEffect, useState, useMemo } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  getCart,
  fetchShippingMethods,
  createOrder,
  validateCoupon,
  calculateShippingFee,
  fetchDistricts,
  fetchWards
} from '@/services/api';

import { useAuth } from '@/hooks/useAuth';
import { formatPrice } from '@/utils/format';
import toast from 'react-hot-toast';
import { FaCreditCard, FaUniversity, FaMoneyBillWave } from 'react-icons/fa'; 
import { useLocation } from "react-router-dom";

export default function Checkout() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);

  const [items, setItems] = useState([]);
  const [summary, setSummary] = useState({
    total_items: 0,
    total_quantity: 0,
    total_amount: 0,
  });

  const location = useLocation();
  const buyNowItems = location.state?.items || null;
  const state = location.state || {};
  console.log("abc: ", state);

  const [shippingId, setShippingId] = useState(null);
  const [shippingCost, setShippingCost] = useState(0);

  const [recipientName, setRecipientName] = useState(user?.name || '');
  const [recipientPhone, setRecipientPhone] = useState(user?.phone || '');
  const [selectedDistrict, setSelectedDistrict] = useState('');
  const [selectedWard, setSelectedWard] = useState('');
  const [districts, setDistricts] = useState([]);
  const [wards, setWards] = useState([]);
  const [detailAddress, setDetailAddress] = useState('');

  const [paymentId, setPaymentId] = useState(1);
  const [note, setNote] = useState('');
  const [couponCode, setCouponCode] = useState('');
  const [couponApplied, setCouponApplied] = useState(null);
  const [checkingCoupon, setCheckingCoupon] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);   
  const [qrData, setQrData] = useState(null);   


  const navigate = useNavigate();

  const paymentMethods = [
    {
      id: 1,
      code: 'vnpay',
      name: 'Thanh toán qua VNPay',
      desc: 'Thanh toán online an toàn.',
      icon: <FaCreditCard size={24} color="#14452F" />,
    },
    {
      id: 2,
      code: 'bank',
      name: 'Chuyển khoản ngân hàng (QR MB Bank)',
      desc: 'Chuyển khoản trực tiếp qua tài khoản MB Bank.',
      icon: <FaUniversity size={24} color="#14452F" />,
    },
    {
      id: 3,
      code: 'cod',
      name: 'Thanh toán khi nhận hàng (COD)',
      desc: 'Trả tiền mặt khi nhận hàng.',
      icon: <FaMoneyBillWave size={24} color="#14452F" />,
    },
  ];

  const subtotal = Number(summary.total_amount || 0);

  const discountAmount = useMemo(() => {
    if (!couponApplied) return 0;
    return Math.min(
      Number(couponApplied.discount_value || 0),
      Number(subtotal)
    );
  }, [couponApplied, subtotal]);

  const totalPayable = useMemo(() => {
    const total = subtotal - discountAmount + Number(shippingCost || 0);
    return Math.max(0, Math.round(total));
  }, [subtotal, discountAmount, shippingCost]);

  const selectedIds = useMemo(() => {
    return location.state?.selected || [];
  }, [location.state]);


useEffect(() => {
  const init = async () => {
    try {
      setLoading(true);

      const [cartRes, shipRes, districtRes] = await Promise.all([
        getCart(),
        fetchShippingMethods(),
        fetchDistricts(),
      ]);

      if (buyNowItems?.length > 0) {
      setItems(buyNowItems);
    } else {
      const cart = cartRes.data?.data || {};
      const listSelected =
        selectedIds.length > 0
          ? cart.items?.filter(it => selectedIds.includes(it.product_id))
          : cart.items || [];
      setItems(listSelected);
    }

      const ship = shipRes.data?.data?.[0];
      if (ship) setShippingId(ship.shipping_id);

      const mappedDistricts = (districtRes.data?.data || []).map(d => ({
        DistrictID: d.district_id,
        DistrictName: d.name,
      }));
      setDistricts(mappedDistricts);

    } catch (err) {
      console.error("Init checkout error:", err);
      toast.error("Lỗi tải dữ liệu checkout");
    } finally {
      setLoading(false);
    }
  };

  init();
}, [buyNowItems, selectedIds]);


  useEffect(() => {
    if (!selectedDistrict) return setWards([]);

    const loadWards = async () => {
      try {
        const res = await fetchWards(selectedDistrict);
        const mappedWards = (res.data?.data || []).map(w => ({
          WardCode: w.ward_code,
          WardName: w.name
        }));
        setWards(mappedWards);
        if (!mappedWards.find(w => w.WardCode === selectedWard)) setSelectedWard('');
      } catch (err) {
        console.error('Load wards error:', err);
      }
    };

    loadWards();
  }, [selectedDistrict, selectedWard]);


  useEffect(() => {
    const calcShipping = async () => {
      if (!selectedDistrict || !selectedWard) return setShippingCost(0);

      try {
        const weight = items.reduce((sum, it) => sum + it.quantity * (it.weight || 500), 0);
        const res = await calculateShippingFee({
          to_district_id: Number(selectedDistrict),
          to_ward_code: selectedWard,
          weight
        });

        if (res.data.success) {
          setShippingCost(res.data.shipping_fee || 0);
        } else {
          console.warn('GHN calcShipping fallback:', res.data);
          setShippingCost(0);
        }
      } catch (err) {
        console.error('Frontend calcShipping error:', err.response?.data || err.message);
        setShippingCost(0);
      }
    };

    calcShipping();
  }, [selectedDistrict, selectedWard, items]);

  useEffect(() => {
    if (!items.length) {
      setSummary({
        total_items: 0,
        total_quantity: 0,
        total_amount: 0,
      });
      return;
    }

    const totalAmount = items.reduce(
      (sum, item) => sum + item.unit_price * item.quantity,
      0
    );

    const totalQuantity = items.reduce(
      (sum, item) => sum + item.quantity,
      0
    );

    setSummary({
      total_items: items.length,
      total_quantity: totalQuantity,
      total_amount: totalAmount
    });

  }, [items]);


  const applyCoupon = async () => {
    if (!couponCode.trim()) {
      toast.error('Vui lòng nhập mã giảm giá');
      return;
    }
    setCheckingCoupon(true);
    try {
      const res = await validateCoupon({
        code: couponCode.trim().toUpperCase(),
        order_amount: Number(summary.total_amount || 0),
        user_id: user?.id || null,
      });

      if (res.data.success && res.data.valid) {
        const couponData = res.data.data || {};
        console.log("Coupon data:", couponData);
        setCouponApplied({
          id: couponData.coupon_id,
          code: couponCode.trim().toUpperCase(),
          discount_type: couponData.discount_type,
          discount_value: parseFloat(couponData.discount_amount || 0),
          original_discount_value: parseFloat(couponData.discount_value || 0),
          min_order_value: parseFloat(couponData.min_order_value || 0),
        });
        toast.success(
          res.data.message || `Đã áp dụng mã ${couponCode.trim()}`
        );
      } else {
        throw new Error(res.data.message || 'Mã giảm giá không hợp lệ');
      }
    } catch (err) {
      console.error('Coupon error:', err);
      toast.error(
        err?.response?.data?.message || err.message || 'Mã giảm giá không hợp lệ'
      );
      setCouponApplied(null);
    } finally {
      setCheckingCoupon(false);
    }
  };

  const removeCoupon = () => {
    setCouponCode('');
    setCouponApplied(null);
    toast('Đã xóa mã giảm giá');
  };

  const handleVNPayPayment = async (orderId, total_amount) => {
    try {
      const payload = {
        order_id: Number(orderId),
        total_amount: Number(total_amount)
      };

      const res = await fetch(
        `${import.meta.env.VITE_API_BASE_URL}/payment/1/process`,
        {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload),
        }
      );

      const data = await res.json();
      console.log('VNPay response:', data);

      if (data.success && data.payment_url) {
        window.location.href = data.payment_url;
      } else {
        toast.error(data.message || 'Không nhận được link thanh toán VNPay');
      }
    } catch (err) {
      console.error(err);
      toast.error('Lỗi khi kết nối VNPay');
    }
  };


  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!user) return navigate('/login');
    if (!recipientName || !recipientPhone || !selectedDistrict || !selectedWard || !detailAddress) {
      return toast.error('Vui lòng nhập đầy đủ thông tin giao hàng');
    }
    if (!items.length) return toast.error('Giỏ hàng trống');
    setSubmitting(true);
    try {
      const wardName = wards.find(w => w.WardCode === selectedWard)?.WardName || '';
      const districtName =
        districts.find(d => d.DistrictID === Number(selectedDistrict))?.DistrictName || '';

      const shipping_address = {
        address: detailAddress,
        full_address: `${detailAddress}, ${wardName}, ${districtName}, Hồ Chí Minh`,
        district_id: Number(selectedDistrict),  
        ward_code: selectedWard,                 
        receiver_name: recipientName,
        receiver_phone: recipientPhone,
      };

      const orderData = {
        shipping_id: Number(shippingId),
        payment_id: Number(paymentId),
        shipping_address,
        note: note.trim(),
        coupon_code: couponApplied?.code || null,
        items: items.map(it => ({
          product_id: it.product_id,
          quantity: it.quantity,
          unit_price: it.unit_price,
        })),
      };

      console.log("ORDER DATA SEND:", orderData);

      const res = await createOrder(orderData);
      const order = res?.data?.data?.order;
      const orderId = order.order_id;
      if (!orderId) return toast.error('Không thể tạo đơn hàng');
      // toast.success('Đặt hàng thành công!');
      // navigate(`/orders/${orderId}`);

    // window.dispatchEvent(new CustomEvent("cart-updated"));
    window.dispatchEvent(
    new CustomEvent('cart-updated', {
      detail: {
        orderedItems: items, 
      },
    })
  );

      if (paymentId === 1) {
        console.log("orderId: ", orderId, " - totalPayable: ", totalPayable);
        await handleVNPayPayment(orderId, totalPayable);
        return;
      }

      if (paymentId === 2) {
        setQrData({
          orderId,
          total: totalPayable,
        });
        setQrOpen(true);
        toast.success('Đặt hàng thành công! Vui lòng chuyển khoản.');
        return;
      }


      if (paymentId === 3) {
        toast.success('Đặt hàng thành công!');
        navigate(`/orders/${orderId}`, { state: { orderData: {
          ...orderData,
          ...shipping_address
        } } });
        return;
      }
    } catch (err) {
      console.error('Submit order error:', err.response?.data || err.message);
      toast.error('Đặt hàng thất bại');
    } finally {
      setSubmitting(false);
    }
  };
 

  if (loading) return <div className="p-4">Đang tải trang thanh toán...</div>;

  return (
    <>
      <div className="p-4 grid grid-cols-1 md:grid-cols-[2fr_1fr] gap-4">
        <form onSubmit={handleSubmit} className="border p-4 rounded-lg bg-white space-y-4">
          <h2 className="font-bold text-lg">Thông tin giao hàng</h2>
          <input value={recipientName} onChange={e => setRecipientName(e.target.value)} placeholder="Tên người nhận" className="w-full border p-2 rounded" />
          <input value={recipientPhone} onChange={e => setRecipientPhone(e.target.value)} placeholder="Số điện thoại" className="w-full border p-2 rounded" />

          <h2 className="font-bold text-lg mt-4">Địa chỉ giao hàng</h2>
          <input value="Hồ Chí Minh" disabled className="w-full border p-2 rounded bg-gray-100" />
          <select value={selectedDistrict} onChange={e => setSelectedDistrict(e.target.value)} className="w-full border p-2 rounded">
            <option value="">Chọn quận/huyện</option>
            {districts.map(d => <option key={d.DistrictID} value={d.DistrictID}>{d.DistrictName}</option>)}
          </select>
          <select value={selectedWard} onChange={e => setSelectedWard(e.target.value)} className="w-full border p-2 rounded">
            <option value="">Chọn phường/xã</option>
            {wards.map(w => <option key={w.WardCode} value={w.WardCode}>{w.WardName}</option>)}
          </select>
          <input value={detailAddress} onChange={e => setDetailAddress(e.target.value)} placeholder="Số nhà, tên đường" className="w-full border p-2 rounded" />
          <textarea value={note} onChange={e => setNote(e.target.value)} placeholder="Ghi chú" className="w-full border p-2 rounded" rows={2}></textarea>

          <h2 className="font-bold text-lg mt-4">Phương thức thanh toán</h2>
          <div className="space-y-2">
            {paymentMethods.map(pm => (
              <label
                key={pm.id}
                className="flex items-start gap-3 border p-3 rounded cursor-pointer hover:border-green-600"
              >
                <input
                  type="radio"
                  name="payment"
                  value={pm.id}
                  checked={paymentId === pm.id}
                  onChange={() => setPaymentId(pm.id)}
                  className="mt-1"
                />

                <div className="mt-1">{pm.icon}</div>

                <div>
                  <p className="font-medium text-gray-800">
                    {pm.name}
                  </p>
                  <p className="text-sm text-gray-500">
                    {pm.desc}
                  </p>
                </div>
              </label>
            ))}
          </div>

          <button type="submit" disabled={submitting} className="w-full bg-[#14452F] text-white p-2 rounded mt-4">{submitting ? 'Đang đặt hàng...' : 'Đặt hàng ngay'}</button>
        </form>

        <aside className="border p-4 rounded-lg bg-white space-y-4">
          <h2 className="font-bold text-lg">Đơn hàng của bạn</h2>
          <div className="space-y-2">
            {items.map(it => (
              <div key={it.product_id} className="flex justify-between items-center border-b pb-2">

                <div className="flex gap-2">
                  <img src={it.image_url} className="w-12 h-12 object-cover rounded" />
                  <div>
                    <div className="font-semibold">{it.name}</div>
                    <div className="text-sm text-gray-500">SL: {it.quantity} x {formatPrice(it.unit_price)}</div>
                  </div>
                </div>
                <div className="font-bold">{formatPrice(it.unit_price * it.quantity)}</div>
              </div>
            ))}
          </div>

          <div className="flex justify-between font-semibold pt-2">
            <span>Tạm tính</span>
            <span>{formatPrice(summary.total_amount)}</span>
          </div>
          <div className="flex justify-between font-semibold">
            <span>Phí vận chuyển</span>
            <span>{formatPrice(shippingCost)}</span>
          </div>

          <div className="mt-2">
            {!couponApplied ? (
              <div className="flex">
                <input value={couponCode} onChange={e => setCouponCode(e.target.value)} placeholder="Mã giảm giá" className="flex-1 border p-2 rounded-l" />
                <button type="button" onClick={applyCoupon} disabled={checkingCoupon} className="bg-[#14452F] text-white px-3 rounded-r">Áp dụng</button>
              </div>
            ) : (
              <div className="flex justify-between items-center bg-green-50 border border-green-400 p-2 rounded">
                <span>
                  {couponApplied.code} – Giảm {formatPrice(discountAmount)}
                </span>
                <button onClick={removeCoupon} className="text-red-500 text-xs">Xóa</button>
              </div>
            )}
          </div>

          <div className="flex justify-between font-bold text-lg pt-2 border-t">
            <span>Tổng thanh toán</span>
            <span>{formatPrice(totalPayable)}</span>
          </div>
        </aside>

      </div>

      {qrOpen && qrData && (
  <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
    <div className="bg-white rounded-xl w-full max-w-md p-6 shadow-lg">

      <h2 className="text-lg font-semibold mb-4 text-center">
        Quét mã QR để thanh toán
      </h2>

      <img
        src={`https://qr.sepay.vn/img?bank=MBBank&acc=0965687352&amount=${qrData.total}&des=Thanh+toan+don+hang+${qrData.orderId}`}
        alt="QR MB Bank"
        className="mx-auto w-64 h-64"
      />

      <p className="mt-4 text-sm text-center text-gray-600">
        Nội dung chuyển khoản:
        <br />
        <b>Thanh toán đơn hàng #{qrData.orderId}</b>
      </p>

      <div className="flex justify-end gap-2 mt-6">
        <button
          className="px-4 py-2 rounded-md bg-gray-200 hover:bg-gray-300"
          onClick={() => setQrOpen(false)}
        >
          Đóng
        </button>

        <button
          className="px-4 py-2 rounded-md bg-[#14452F] text-white hover:bg-[#0f3524]"
          onClick={() => navigate(`/orders/${qrData.orderId}`)}
        >
          Xem chi tiết đơn
        </button>
      </div>
    </div>
  </div>
)}

    </>
  );
}

