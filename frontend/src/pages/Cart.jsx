import { useEffect, useState } from 'react';
import { getCart, updateCartItem, removeCartItem } from '@/services/api';
import { Link, useNavigate } from 'react-router-dom';
import { formatPrice } from '@/utils/format';

export default function Cart() {
  const [loading, setLoading] = useState(true);
  const [items, setItems] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [summary, setSummary] = useState({ total_items: 0, total_quantity: 0, total_amount: 0 });
  const navigate = useNavigate();

  const loadCart = async () => {
    try {
      setLoading(true);
      const res = await getCart();
      const data = res.data?.data || {};
      console.log("Cart data:", data);
      setItems(data.items || []);
      // setSummary(data.total || { total_items: 0, total_quantity: 0, total_amount: 0 });
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadCart();
  }, []);

  const onQtyChange = async (product_id, qty) => {
    try {
      if (qty <= 0) {
        await onRemove(product_id);
        return;
      }

      await updateCartItem(product_id, qty);
      await loadCart();
      window.dispatchEvent(new CustomEvent('cart-updated'));
    } catch (e) {
      console.error(e);
    }
  };

  const onRemove = async (product_id) => {
    try {
      await removeCartItem(product_id);
      await loadCart();
      window.dispatchEvent(new CustomEvent('cart-updated'));
    } catch (e) {
      console.error(e);
    }
  };

  const toggleSelect = (product_id) => {
  const item = items.find((i) => i.product_id === product_id);

  if (!item || item.stock_quantity <= 0) {
    return;
  }

  setSelectedItems((prev) =>
    prev.includes(product_id)
      ? prev.filter((id) => id !== product_id)
      : [...prev, product_id]
  );
};


  useEffect(() => {
    const selectedList = items.filter(item =>
      selectedItems.includes(item.product_id)
    );

    const totalAmount = selectedList.reduce(
      (sum, item) => sum + item.unit_price * item.quantity,
      0
    );

    setSummary({
      total_items: selectedList.length,
      total_quantity: selectedList.reduce((sum, item) => sum + item.quantity, 0),
      total_amount: totalAmount
    });

  }, [selectedItems, items]);

  useEffect(() => {
    setSelectedItems((prev) =>
      prev.filter((pid) =>
        items.some(
          (it) => it.product_id === pid && it.stock_quantity > 0
        )
      )
    );
  }, [items]);

  const isCheckoutDisabled = selectedItems.length === 0;
  const inStockItems = items.filter((i) => i.stock_quantity > 0);
  const inStockIds = inStockItems.map((i) => i.product_id);

  const isAllSelected =
  inStockIds.length > 0 &&
  inStockIds.every((id) => selectedItems.includes(id));

  const toggleSelectAll = () => {
    if (isAllSelected) {
      setSelectedItems((prev) =>
        prev.filter((id) => !inStockIds.includes(id))
      );
    } else {
      setSelectedItems((prev) =>
        Array.from(new Set([...prev, ...inStockIds]))
      );
    }
  };


  if (loading) return <div className="max-w-[1200px] mx-auto px-5 p-4">Đang tải giỏ hàng...</div>;

  return (
    <div className="max-w-[1200px] mx-auto px-5 p-4">
      <h1 className="text-2xl md:text-3xl font-bold mb-4 text-gray-800">Giỏ hàng của bạn</h1>
      {items.length === 0 ? (
        <div className="p-6 border border-dashed border-gray-300 rounded-xl bg-white text-center">
          Giỏ hàng trống. <Link to="/products" className="text-green-700 font-semibold hover:underline">Tiếp tục mua sắm</Link>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-gray-200 overflow-hidden shadow-sm" style={{maxHeight: '500px', overflowY: 'auto'}}>
          <div className="hidden md:grid grid-cols-[50px_1fr_160px_160px_160px] bg-gray-100 text-gray-900 font-extrabold border-b border-gray-300">
            <div className="p-3 text-center"></div>
            <div className="p-3 text-center">THÔNG TIN SẢN PHẨM</div>
            <div className="p-3 text-center">ĐƠN GIÁ</div>
            <div className="p-3 text-center">SỐ LƯỢNG</div>
            <div className="p-3 text-center">THÀNH TIỀN</div>
          </div>

          <div className="flex items-center gap-2 px-4 py-3 border-b bg-gray-50">
            <input
              type="checkbox"
              checked={isAllSelected}
              onChange={toggleSelectAll}
              disabled={inStockIds.length === 0}
              className="w-5 h-5 cursor-pointer"
            />
            <span className="font-semibold text-gray-700">
              Chọn tất cả sản phẩm
            </span>

            <span className="ml-auto text-sm text-gray-500">
              ({inStockIds.length} sản phẩm)
            </span>
          </div>

          {items.map((item) => (
            
            <div key={item.cart_item_id} className="flex flex-col justify-center items-center md:grid md:grid-cols-[50px_1fr_160px_160px_160px] border-b border-gray-100 p-3 md:p-0">
              <input
                type="checkbox"
                disabled={item.stock_quantity <= 0}
                checked={selectedItems.includes(item.product_id)}
                onChange={() => toggleSelect(item.product_id)}
                className="w-5 h-5 mr-2 ml-2 mt-3 md:mt-0 self-center md:self-center md:ml-3 cursor-pointer"
              />

              <div className="flex items-center gap-3 p-3 md:p-3">
                <img
                  src={item.image_url || 'https://via.placeholder.com/100x75?text=No+Image'}
                  alt={item.name}
                  className="w-[90px] h-[70px] md:w-[100px] md:h-[75px] object-cover rounded-lg bg-gray-50"
                />
                <div className="flex flex-col gap-1">
                  <div className="font-bold text-gray-800">{item.name}</div>
                  <button
                    onClick={() => onRemove(item.product_id)}
                    className="mt-0 bg-transparent border-none text-red-600 hover:text-red-800 cursor-pointer w-fit text-left text-sm"
                  >
                    Xóa
                  </button>
                </div>
              </div>

              <div className="text-center text-[#e85d04] font-bold p-2 md:p-3 text-sm md:text-base">
                {formatPrice(item.unit_price)}
              </div>

              <div className="flex items-center justify-center gap-2 p-2 md:p-3">
                <button
                  className="w-8 h-8 rounded-lg border border-gray-200 bg-white cursor-pointer flex items-center justify-center text-lg font-bold text-gray-900"
                  onClick={() => onQtyChange(item.product_id, item.quantity - 1)}
                >
                  −
                </button>
                <input
                  type="number"
                  value={item.quantity}
                  min={0}
                  max={item.stock_quantity || 999}
                  onChange={(e) =>
                    onQtyChange(item.product_id, Math.max(0, parseInt(e.target.value || '0', 10)))
                  }
                  className="w-14 h-8 text-center rounded-lg border border-gray-200"
                />
                <button
                  disabled={item.quantity >= item.stock_quantity}
                  className={`w-8 h-8 rounded-lg border flex items-center justify-center text-lg font-bold
                    ${
                      item.quantity >= item.stock_quantity
                        ? 'bg-gray-200 text-gray-400 cursor-not-allowed'
                        : 'bg-white text-gray-900'
                    }
                  `}
                  onClick={() => onQtyChange(item.product_id, item.quantity + 1)}
                >
                  +
                </button>
              </div>

              <div className="text-center font-extrabold text-gray-900 p-2 md:p-3 text-sm md:text-base">
                {formatPrice(item.quantity * item.unit_price)}
              </div>
            </div>
          ))}
        </div>
      )}

      {items.length > 0 && (
        <div className="flex flex-col md:flex-row items-center justify-between gap-4 mt-6">
          <Link
            to="/products"
            className="w-full md:w-auto inline-block text-center p-2.5 rounded-lg border border-gray-300 text-gray-900 bg-white font-medium hover:bg-gray-50 transition"
          >
            TIẾP TỤC MUA HÀNG
          </Link>

          <div className="flex flex-col sm:flex-row items-center gap-3">
            <div className="font-extrabold text-gray-800">TỔNG TIỀN:</div>
            <div className="text-[#e85d04] font-extrabold text-lg">{formatPrice(summary.total_amount || 0)}</div>
            <button
              disabled={isCheckoutDisabled}
              className={`
                w-full sm:w-auto p-2.5 px-4 rounded-lg font-extrabold transition
                ${isCheckoutDisabled
                  ? 'bg-gray-300 text-gray-500 cursor-not-allowed'
                  : 'bg-[#14452F] text-white hover:bg-[#0f3322]'
                }
              `}
              onClick={() => {
                const validSelected = items.filter(
                  (i) =>
                    selectedItems.includes(i.product_id) &&
                    i.stock_quantity > 0
                );

                if (validSelected.length === 0) {
                  alert('Sản phẩm đã hết hàng, vui lòng chọn lại');
                  return;
                }

                navigate('/checkout', {
                  state: { selected: validSelected.map(i => i.product_id) }
                });
              }}
            >
              THANH TOÁN
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

