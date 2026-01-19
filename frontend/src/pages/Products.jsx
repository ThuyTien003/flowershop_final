import { useEffect, useMemo, useState } from "react";
import { 
  fetchProducts, 
  searchProducts, 
  fetchProductsByCategorySlug, 
  fetchCategoriesWithCounts 
} from "@/services/api";
import { useLocation, useNavigate, useParams } from "react-router-dom";
import CategoryFilter from "@/components/CategoryFilter";
import ProductCard from "@/components/ProductCard";

function useQuery() {
  const { search } = useLocation();
  return useMemo(() => new URLSearchParams(search), [search]);
}

export default function Products() {
  const query = useQuery();
  const navigate = useNavigate();
  const { slug } = useParams();

  const [items, setItems] = useState([]);
  const [pagination, setPagination] = useState({ page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(true);
  const [categories, setCategories] = useState([]);

  const q = query.get("q") || "";
  const page = Number(query.get("page") || 1);
  const sort = query.get("sort") || "default";

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const res = await fetchCategoriesWithCounts();
        setCategories(res.data?.data || []);
      } catch (error) {
        console.error('Error loading categories:', error);
      }
    };
    loadCategories();
  }, []);

  const currentCategoryId = useMemo(() => {
    if (!slug) return '';
    const category = categories.find(cat => cat.slug === slug);
    return category ? category.category_id.toString() : '';
  }, [slug, categories]);

  useEffect(() => {
    const load = async () => {
      setLoading(true);
      try {
        let apiCall;
        if (q) {
          apiCall = searchProducts(q, { 
            page, 
            limit: 12
          });
        } else if (slug) {
          apiCall = fetchProductsByCategorySlug(slug, { 
            page, 
            limit: 12
          });
        } else {
          apiCall = fetchProducts({ 
            page, 
            limit: 12
          });
        }

        const res = await apiCall;
        if (res.data && res.data.data) {
          if (res.data.data.products) {
            setItems(res.data.data.products || []);
            if (res.data.data.meta && res.data.data.meta.pagination) {
              setPagination({
                page: res.data.data.meta.pagination.page || 1,
                totalPages: res.data.data.meta.pagination.totalPages || 1,
                total: res.data.data.meta.pagination.total || 0,
                limit: res.data.data.meta.pagination.limit || 12
              });
            } else {
              setPagination({
                page: 1,
                totalPages: 1,
                total: 0,
                limit: 12
              });
            }
          } 
          else if (Array.isArray(res.data.data)) {
            setItems(res.data.data);
            setPagination(res.data.pagination || { 
              page: 1, 
              totalPages: 1,
              total: res.data.data.length,
              limit: 12
            });
          }
        } else {
          setItems([]);
          setPagination({ 
            page: 1, 
            totalPages: 1,
            total: 0,
            limit: 12
          });
        }
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    };
    load();
  }, [slug, q, page, sort]);

  const sortedItems = useMemo(() => {
    const arr = [...items];
    switch (sort) {
      case "name-asc":
        arr.sort((a, b) => (a.name || "").localeCompare(b.name || ""));
        break;
      case "name-desc":
        arr.sort((a, b) => (b.name || "").localeCompare(a.name || ""));
        break;
      case "newest":
        arr.sort((a, b) => (b.product_id || 0) - (a.product_id || 0));
        break;
      case "price-asc":
        arr.sort((a, b) => (Number(a.price) || 0) - (Number(b.price) || 0));
        break;
      case "price-desc":
        arr.sort((a, b) => (Number(b.price) || 0) - (Number(a.price) || 0));
        break;
      default:
        break;
    }
    return arr;
  }, [items, sort]);

  const goPage = (p) => {
    const params = new URLSearchParams({ ...Object.fromEntries(query.entries()) });
    params.set("page", String(p));
    navigate(`${slug ? `/category/${slug}` : "/products"}?${params.toString()}`);
  };

  const onSortChange = (value) => {
    const params = new URLSearchParams();
    if (q) params.set('q', q);
    if (value && value !== 'default') params.set('sort', value);
    params.delete("page");
    navigate(`${slug ? `/category/${slug}` : "/products"}?${params.toString()}`);
  };

  const handleCategoryChange = (categoryId) => {
    if (categoryId) {
      const selectedCategory = categories.find(cat => cat.category_id.toString() === categoryId);
      if (selectedCategory) {
        navigate(`/category/${selectedCategory.slug}`);
      }
    } else {
      navigate('/products');
    }
  };

    const currentCategoryName = useMemo(() => {
    if (!slug) return "SẢN PHẨM";
    const category = categories.find(c => c.slug === slug);
    return category ? category.name : "SẢN PHẨM";
  }, [slug, categories]);


  return (
    <div className="max-w-[1200px] mx-auto p-4 sm:p-6">
      <div className="flex items-center justify-between mb-4">
        <h1 className="text-3xl font-bold m-0">
          {currentCategoryName}
        </h1>
        <CategoryFilter value={currentCategoryId} onChange={handleCategoryChange} />
      </div>

      {q && (
        <div className="my-2 mb-4 text-gray-600">
          Kết quả tìm kiếm cho: "{q}" {loading ? "" : `(${sortedItems.length})`}
        </div>
      )}

      <div className="flex flex-wrap justify-end sm:justify-between items-center gap-2 py-2 border-t border-b border-gray-300 mb-4">
        <div className="flex gap-2 items-center flex-wrap">
          <span className="text-gray-600 mr-2">Xếp theo</span>
          <button
            onClick={() => onSortChange("default")}
            className={`px-2.5 py-1.5 rounded-full border border-gray-300 font-semibold ${
              sort === "default" ? "bg-green-700 text-white" : ""
            }`}
          >
            Mặc định
          </button>
          <button
            onClick={() => onSortChange("newest")}
            className={`px-2.5 py-1.5 rounded-full border border-gray-300 font-semibold ${
              sort === "newest" ? "bg-green-700 text-white" : ""
            }`}
          >
            Hàng mới
          </button>
          <button
            onClick={() => onSortChange("price-asc")}
            className={`px-2.5 py-1.5 rounded-full border border-gray-300 font-semibold ${
              sort === "price-asc" ? "bg-green-700 text-white" : ""
            }`}
          >
            Giá thấp → cao
          </button>
          <button
            onClick={() => onSortChange("price-desc")}
            className={`px-2.5 py-1.5 rounded-full border border-gray-300 font-semibold ${
              sort === "price-desc" ? "bg-green-700 text-white" : ""
            }`}
          >
            Giá cao → thấp
          </button>
        </div>
      </div>

      {loading ? (
        <div>Đang tải...</div>
      ) : (
        <>
          {sortedItems.length === 0 ? (
            <div className="text-center text-gray-500 mt-10">
              Không tìm thấy sản phẩm nào.
            </div>
          ) : (
            <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6">
              {sortedItems.map((p) => (
                <ProductCard key={p.product_id} product={p} />
              ))}
            </div>
          )}

          {pagination.totalPages > 1 && (
            <div className="flex justify-center items-center gap-3 mt-6">
              <button
                disabled={pagination.page <= 1}
                onClick={() => goPage(pagination.page - 1)}
                className="px-3 py-1.5 border rounded disabled:opacity-50"
              >
                Trước
              </button>
              <span>
                Trang {pagination.page} / {pagination.totalPages}
              </span>
              <button
                disabled={pagination.page >= pagination.totalPages}
                onClick={() => goPage(pagination.page + 1)}
                className="px-3 py-1.5 border rounded disabled:opacity-50"
              >
                Sau
              </button>
            </div>
          )}
        </>
      )}
    </div>
  );
}

