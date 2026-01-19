import { useCallback, useEffect, useMemo, useState } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminCard from "@/components/admin/AdminCard";
import AdminTable from "@/components/admin/AdminTable";
import AdminPagination from "@/components/admin/AdminPagination";
import { FaEdit, FaTrash, FaCheck, FaTimes } from "react-icons/fa";
import {
  fetchProducts,
  fetchProductsByCategory,
  searchProducts,
  fetchCategories,
  adminCreateProduct,
  adminUpdateProduct,
  adminDeleteProduct,
} from "@/services/api";
import toast from "react-hot-toast";

export default function AdminProducts() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [categories, setCategories] = useState([]);
  const [filters, setFilters] = useState({ q: "", categoryId: "" });
  const [form, setForm] = useState({
    name: "",
    slug: "",
    price: "",
    category_id: "",
    stock_quantity: 0,
    is_active: 1,
    description: "",
    images_text: "",
  });
  const [editingId, setEditingId] = useState(null);
  const [edit, setEdit] = useState({
    name: "",
    price: "",
    category_id: "",
    stock_quantity: 0,
    is_active: 1,
    description: "",
    images_text: "",
  });

  const loadCategories = useCallback(async () => {
    try {
      const res = await fetchCategories();
      setCategories(res.data?.data || []);
    } catch (e) {
      console.error(e);
    }
  }, []);

  const load = useCallback(
    async (pg = 1) => {
      try {
        setLoading(true);
        let res;
        if (filters.q) {
          res = await searchProducts(filters.q, { page: pg, limit });
          const data = res.data?.data?.products || [];
          const pag =
            res.data?.pagination || {
              total: data.length,
              page: pg,
              totalPages: Math.max(1, Math.ceil(data.length / limit)),
            };
          setItems(data);
          // console.log("setItems info:", items);
          setPagination(pag);
          setPage(pg);
          return;
        } else if (filters.categoryId) {
          console.log("fetchProductsByCategory call");
          res = await fetchProductsByCategory(filters.categoryId, { page: pg, limit });
        } else {
          console.log("fetchProducts call");
          res = await fetchProducts({ page: pg, limit });
        }
        console.log("Fetched products:", res);

        const data = res.data?.data || [];
        console.log("Fetched products:", res.data);
        const pag =
          res.data?.pagination || {
            total: data.length,
            page: pg,
            totalPages: Math.max(1, Math.ceil(data.length / limit)),
          };
        setItems(data);
        // console.log("setItems info:", items);
        setPagination(pag);
        setPage(pg);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    },
    [limit, filters]
  );

  useEffect(() => {
    loadCategories();
    load(1);
  }, [loadCategories, load]);

  const parseImages = (text) => {
    const lines = String(text || "")
      .split(/\n|,/)
      .map((s) => s.trim())
      .filter(Boolean);
    return lines.map((url, idx) => ({
      image_url: url,
      is_primary: idx === 0 ? 1 : 0,
      alt_text: "",
    }));
  };

  const onCreate = async (e) => {
    e.preventDefault();
    if (!form.slug || !form.name || !form.price || !form.category_id) {
      toast("Vui lòng nhập đầy đủ thông tin");
      return;
    }
    try {
      const payload = {
        name: form.name,
        slug: form.slug,
        description: form.description || null,
        price: Number(form.price),
        category_id: Number(form.category_id),
        stock_quantity: Number(form.stock_quantity || 0),
        is_active: form.is_active ? 1 : 0,
      };
      const images = parseImages(form.images_text);
      await adminCreateProduct({ ...payload, images });
      setForm({
        name: "",
        slug: "",
        price: "",
        category_id: "",
        stock_quantity: 0,
        is_active: 1,
        description: "",
        images_text: "",
      });
      await load(1);
      toast("Đã tạo sản phẩm");
    } catch (e) {
      toast(e?.response?.data?.message || "Tạo sản phẩm thất bại");
    }
  };

  const startEdit = (p) => {
    setEditingId(p.product_id);
    setEdit({
      name: p.name || "",
      price: p.price || "",
      category_id: p.category_id || "",
      stock_quantity: p.stock_quantity || 0,
      is_active: p.is_active ? 1 : 0,
      description: p.description || "",
      images_text: "",
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEdit({
      name: "",
      price: "",
      category_id: "",
      stock_quantity: 0,
      is_active: 1,
      description: "",
      images_text: "",
    });
  };

  const saveEdit = useCallback(async () => {
    try {
      const payload = {
        name: edit.name,
        description: edit.description || null,
        price: Number(edit.price),
        category_id: Number(edit.category_id),
        stock_quantity: Number(edit.stock_quantity || 0),
        is_active: edit.is_active ? 1 : 0,
      };
      const images = parseImages(edit.images_text);
      await adminUpdateProduct(editingId, images.length ? { ...payload, images } : payload);
      await load(page);
      cancelEdit();
      toast("Đã cập nhật sản phẩm");
    } catch (e) {
      toast(e?.response?.data?.message || "Cập nhật sản phẩm thất bại");
    }
  }, [editingId, edit, load, page]);

  const onDelete = useCallback(
    async (p) => {
      if (!confirm(`Bạn có chắc chắn muốn xóa sản phẩm "${p.name}"?`)) return;
      try {
        await adminDeleteProduct(p.product_id);
        await load(page);
        toast("Đã xóa sản phẩm");
      } catch (e) {
        toast(e?.response?.data?.message || "Xóa sản phẩm thất bại");
      }
    },
    [load, page]
  );

  const columns = useMemo(
    () => [
      { title: "ID", dataIndex: "product_id", style: { width: 70 } },
      {
        title: "Tên",
        render: (p) =>
          editingId === p.product_id ? (
            <input className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" value={edit.name} onChange={(e) => setEdit((s) => ({ ...s, name: e.target.value }))} />
          ) : (
            p.name
          ),
      },
      {
        title: "Giá",
        render: (p) =>
          editingId === p.product_id ? (
            <input className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand w-24" type="number" value={edit.price} onChange={(e) => setEdit((s) => ({ ...s, price: e.target.value }))} />
          ) : (
            new Intl.NumberFormat("vi-VN").format(p.price)
          ),
        style: { width: 120 },
      },
      {
        title: "Danh mục",
        render: (p) =>
          editingId === p.product_id ? (
            <select className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" value={edit.category_id} onChange={(e) => setEdit((s) => ({ ...s, category_id: e.target.value }))}>
              <option value="">-- Chọn --</option>
              {categories.map((c) => (
                <option key={c.category_id} value={c.category_id}>
                  {c.name}
                </option>
              ))}
            </select>
          ) : (
            p.category_name || p.category_id
          ),
        style: { width: 180 },
      },
      {
        title: "Kho",
        render: (p) =>
          editingId === p.product_id ? (
            <input className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand w-20" type="number" value={edit.stock_quantity} onChange={(e) => setEdit((s) => ({ ...s, stock_quantity: e.target.value }))} />
          ) : (
            p.stock_quantity
          ),
        style: { width: 100 },
      },
      {
        title: "Kích hoạt",
        render: (p) =>
          editingId === p.product_id ? (
            <input type="checkbox" checked={!!edit.is_active} onChange={(e) => setEdit((s) => ({ ...s, is_active: e.target.checked ? 1 : 0 }))} />
          ) : p.is_active ? (
            "Đang bán"
          ) : (
            "Ngừng bán"
          ),
        style: { width: 90 },
      },
      {
        title: "Thao tác",
        style: { width: 160 },
        render: (p) => (
          <div className="flex flex-wrap gap-2">
            {editingId === p.product_id ? (
              <>
                <button title="Lưu" onClick={saveEdit} className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-brand text-white hover:bg-brand-dark">
                  <FaCheck />
                </button>
                <button title="Hủy" onClick={cancelEdit} className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-red-600 text-white hover:bg-red-700">
                  <FaTimes />
                </button>
              </>
            ) : (
              <button title="Sửa" onClick={() => startEdit(p)} className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-brand text-white hover:bg-brand-dark">
                <FaEdit />
              </button>
            )}
            <button title="Xóa" onClick={() => onDelete(p)} className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-red-600 text-white hover:bg-red-700">
              <FaTrash />
            </button>
          </div>
        ),
      },
    ],
    [editingId, edit, categories, saveEdit, onDelete]
  );

  const filterBar = (
    <div className="flex flex-wrap gap-2 w-full">
      <input
        className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand flex-1 min-w-[160px]"
        placeholder="Tìm theo tên hoặc mô tả"
        value={filters.q}
        onChange={(e) => setFilters((s) => ({ ...s, q: e.target.value }))}
      />
      <select
        className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand flex-1 min-w-[140px]"
        value={filters.categoryId}
        onChange={(e) => setFilters((s) => ({ ...s, categoryId: e.target.value }))}
      >
        <option value="">Tất cả danh mục</option>
        {categories.map((c) => (
          <option key={c.category_id} value={c.category_id}>
            {c.name}
          </option>
        ))}
      </select>
      <button
        onClick={() => {
          setFilters({ q: "", categoryId: "" });
          load(1);
        }}
        className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-gray-100 text-gray-800 border border-gray-300 hover:bg-gray-200"
      >
        Xóa
      </button>
    </div>
  );

  return (
    <div className="overflow-hidden">
      <AdminHeader
        title="Quản lý Sản phẩm"
        subtitle="Tạo, chỉnh sửa hoặc xóa sản phẩm và hình ảnh"
        actions={filterBar}
      />

      <AdminCard title="Tạo sản phẩm">
        <form onSubmit={onCreate} className="grid gap-2 sm:grid-cols-1 md:grid-cols-3">
          <input className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" placeholder="Tên" value={form.name} onChange={(e) => setForm((s) => ({ ...s, name: e.target.value }))} required />
          <input className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" placeholder="Đường dẫn (slug)" value={form.slug} onChange={(e) => setForm((s) => ({ ...s, slug: e.target.value }))} required />
          <input className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" type="number" placeholder="Giá" value={form.price} onChange={(e) => setForm((s) => ({ ...s, price: e.target.value }))} required />
          <select className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" value={form.category_id} onChange={(e) => setForm((s) => ({ ...s, category_id: e.target.value }))} required>
            <option value="">-- Chọn danh mục --</option>
            {categories.map((c) => (
              <option key={c.category_id} value={c.category_id}>
                {c.name}
              </option>
            ))}
          </select>
          <input className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand" type="number" placeholder="Tồn kho" value={form.stock_quantity} onChange={(e) => setForm((s) => ({ ...s, stock_quantity: e.target.value }))} />
          <label className="flex items-center gap-1 text-sm">
            <input type="checkbox" checked={!!form.is_active} onChange={(e) => setForm((s) => ({ ...s, is_active: e.target.checked ? 1 : 0 }))} /> Kích hoạt
          </label>
          <input className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand col-span-full" placeholder="Mô tả" value={form.description} onChange={(e) => setForm((s) => ({ ...s, description: e.target.value }))} />
          <textarea
            rows={3}
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand col-span-full"
            placeholder="Danh sách URL ảnh (mỗi dòng 1 URL, dòng đầu là ảnh chính)"
            value={form.images_text}
            onChange={(e) => setForm((s) => ({ ...s, images_text: e.target.value }))}
          />
          <button type="submit" className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-brand text-white hover:bg-brand-dark w-full sm:w-auto">
            Tạo sản phẩm
          </button>
        </form>
      </AdminCard>

      <AdminCard title="Danh sách sản phẩm">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="inline-block w-5 h-5 border-2 border-brand border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <AdminTable columns={columns} data={items} emptyText="Chưa có sản phẩm." />
          </div>
        )}
        <div className="border-t border-gray-200">
          <AdminPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPrev={() => load(page - 1)}
            onNext={() => load(page + 1)}
          />
        </div>
      </AdminCard>
    </div>
  );
}

