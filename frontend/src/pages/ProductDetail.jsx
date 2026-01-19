import { useEffect, useState } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { fetchProductBySlug, addToCartApi, trackProductView } from '@/services/api';
import SimilarProducts from '@/components/SimilarProducts';
import { useSessionId } from '@/hooks/useSessionId';
import { formatPrice } from '@/utils/format';
import toast from 'react-hot-toast';


export default function ProductDetail() {
  const { slug } = useParams();
  const [product, setProduct] = useState(null);
  const [loading, setLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const sessionId = useSessionId();
  const navigate = useNavigate();

  useEffect(() => {
    const load = async () => {
      try {
        const res = await fetchProductBySlug(slug);
        const productData = res.data.data || null;
        setProduct(productData);

        if (productData && sessionId) {
          try {
            await trackProductView(productData.product_id, sessionId);
          } catch (err) {
            console.error('Error tracking view:', err);
          }
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [slug, sessionId]);

  if (loading)
    return (
      <div className="max-w-6xl mx-auto p-4 text-center text-gray-600 text-lg">
        Đang tải...
      </div>
    );
  if (!product)
    return (
      <div className="max-w-6xl mx-auto p-4 text-center text-red-600">
        Không tìm thấy sản phẩm
      </div>
    );

  const isOutOfStock = product.stock_quantity <= 0;

  const images =
    product.images && product.images.length > 0
      ? product.images
      : [{ image_url: product.primary_image }];

  const handleAddToWishlist = () => {
    let wishlist = JSON.parse(localStorage.getItem("wishlist") || "[]");

    if (!wishlist.some((item) => item.product_id === product.product_id)) {
      wishlist.push(product);
      localStorage.setItem("wishlist", JSON.stringify(wishlist));
      toast.success("Đã thêm vào yêu thích!");
    } else {
      toast("Sản phẩm đã có trong yêu thích");
    }
  };


  return (
    <div className="max-w-6xl mx-auto p-4 sm:p-6 lg:p-8">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 lg:gap-8">

        <div className="flex flex-col gap-3">
          <div className="border border-gray-200 rounded-xl overflow-hidden bg-white shadow-sm">
            <img
              src={images[0]?.image_url || "https://via.placeholder.com/600x450?text=No+Image"}
              alt={product.name}
              className="w-full object-cover aspect-[4/3] hover:scale-[1.02] transition-transform"
            />
          </div>

          {images.length > 1 && (
            <div className="flex flex-wrap gap-2 justify-center sm:justify-start">
              {images.map((img, idx) => (
                <img
                  key={idx}
                  src={img.image_url}
                  alt={img.alt_text || product.name}
                  className="w-[70px] sm:w-[80px] h-[60px] object-cover rounded-md border border-gray-200 cursor-pointer hover:border-indigo-500 hover:shadow"
                />
              ))}
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4">
          <h1 className="text-3xl font-bold text-gray-900">
            {product.name}
          </h1>

          <div className="text-orange-600 text-3xl font-extrabold drop-shadow-sm">
            {formatPrice(product.price)}
          </div>

          <div className="text-sm text-gray-600">
            Danh mục: <span className="font-medium">{product.category_name}</span>
          </div>

          <div className="text-sm text-gray-600 bg-gray-50 border border-gray-200 p-4 rounded-lg leading-relaxed shadow-sm">
            <strong className="block mb-1 text-gray-800">Thông tin sản phẩm</strong>
            <p>
              Giá cả có thể thay đổi: Giá hoa tươi có thể biến động tùy theo thị trường.
              Màu sắc hoa có thể khác biệt: Do ánh sáng và góc chụp, màu có thể khác so với thực tế.
              Hoa theo mùa: Một số loại hoa thay đổi theo mùa, nhưng luôn giữ giá trị tương đương hoặc cao hơn.
              Mẫu hoa thực tế có thể khác ảnh mẫu (giống ≥80%).
              Cảm ơn bạn đã tin tưởng và ủng hộ!
            </p>
          </div>

          <div className="flex items-center justify-between max-w-sm mt-2 mb-1">
            <div className="font-semibold text-gray-700">Số lượng</div>
            <div className="flex items-center gap-2">
              <button
                className="w-10 h-10 rounded-lg border border-gray-300 bg-white hover:bg-gray-100"
                onClick={() => setQty((q) => Math.max(1, q - 1))}
              >
                −
              </button>

              <input
                type="text"
                value={qty}
                onChange={(e) => {
                  const v = parseInt(e.target.value.replace(/\D/g, ""), 10);
                  setQty(Number.isNaN(v) || v <= 0 ? 1 : v);
                }}
                className="w-14 h-10 text-center rounded-lg border border-gray-300"
              />

              <button
                className="w-10 h-10 rounded-lg border border-gray-300 bg-white hover:bg-gray-100"
                onClick={() => setQty((q) => Math.min(q + 1, product.stock_quantity))}

              >
                +
              </button>
            </div>
          </div>

          <div className={`text-sm font-medium ${product.stock_quantity > 0 ? 'text-green-600' : 'text-red-600'}`}>
            {product.stock_quantity > 0
              ? `Còn hàng (${product.stock_quantity} sản phẩm)`
              : 'Hết hàng'}
          </div>

          <div className="flex flex-col sm:flex-row gap-3 mt-4">

            <button
              disabled={isOutOfStock}
              className={`py-3 px-6 rounded-lg font-semibold text-white w-full sm:w-1/2 shadow
                ${isOutOfStock
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-indigo-600 hover:bg-indigo-700'
                }`}
              onClick={async () => {
                if (isOutOfStock) return;

                try {
                  await addToCartApi({
                    product_id: product.product_id,
                    quantity: qty,
                  });
                  window.dispatchEvent(new CustomEvent("cart-updated"));
                  toast.success("Đã thêm vào giỏ hàng!");
                } catch (err) {
                  const status = err?.response?.status;
                  const message = err?.response?.data?.message;

                  if (status === 400) {
                    toast.error(message || "Số lượng sản phẩm vượt quá tồn kho");
                  } else if (status === 401) {
                    // toast.error("Vui lòng đăng nhập");
                    navigate("/login");
                  } else {
                    toast.error("Không thể thêm vào giỏ hàng");
                  }
                }
              }}
            >
              Thêm vào giỏ
            </button>

            <button
              disabled={isOutOfStock}
              onClick={() => {
                if (isOutOfStock) return;
                 if (qty > product.stock_quantity) {
                    toast.error(`Chỉ còn ${product.stock_quantity} sản phẩm trong kho`);
                    return;
                  }

                navigate("/checkout", {
                  state: {
                    buyNow: true,
                    items: [
                      {
                        product_id: product.product_id,
                        name: product.name,
                        unit_price: Number(product.price),
                        quantity: qty,
                        weight: product.weight || 500,
                        image_url:
                          product.images?.[0]?.image_url ||
                          product.primary_image ||
                          "",
                      },
                    ],
                  },
                });
              }}
              className={`py-3 px-6 rounded-lg font-semibold text-white w-full sm:w-1/2 shadow
              ${isOutOfStock
                  ? 'bg-gray-400 cursor-not-allowed'
                  : 'bg-red-500 hover:bg-red-600'
                }`}
            >
              MUA NGAY
            </button>

          </div>

          <button
            disabled={isOutOfStock}
            onClick={() => {
              if (isOutOfStock) return;
              handleAddToWishlist();
            }}
            className={`py-3 px-6 rounded-lg font-semibold w-full shadow mt-2
              ${isOutOfStock
                ? 'border-gray-300 text-gray-400 bg-gray-100 cursor-not-allowed'
                : 'border-pink-500 text-pink-600 hover:bg-pink-50'
              }`}
          >
            Thêm vào yêu thích
          </button>

        </div>
      </div>

      {product.related_products && product.related_products.length > 0 && (
        <section className="mt-10">
          <h3 className="text-3xl font-bold text-gray-800 mb-3 text-center">
            Sản phẩm liên quan
          </h3>

          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-6">
            {product.related_products.map((p) => (
              <Link
                key={p.product_id}
                to={`/product/${p.slug}`}
                className="group border border-gray-200 rounded-xl overflow-hidden bg-white hover:shadow-md transition"
              >
                <div className="aspect-[4/3] bg-gray-50">
                  <img
                    src={p.primary_image}
                    alt={p.name}
                    className="w-full h-full object-cover group-hover:scale-[1.05] transition-transform"
                  />
                </div>

                <div className="p-3">
                  <div className="text-gray-800 truncate">{p.name}</div>
                  <div className="text-orange-600 font-bold">{formatPrice(p.price)}</div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      <SimilarProducts productId={product.product_id} />

    </div>
  );
}

