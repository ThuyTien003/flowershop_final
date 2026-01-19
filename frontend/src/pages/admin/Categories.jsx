import { useCallback, useEffect, useMemo, useState } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminCard from "@/components/admin/AdminCard";
import AdminTable from "@/components/admin/AdminTable";
import AdminPagination from "@/components/admin/AdminPagination";
import {
  fetchCategories,
  createCategoryAdmin,
  updateCategoryAdmin,
  deleteCategoryAdmin,
} from "@/services/api";
import { FaEdit, FaTrash, FaCheck, FaTimes } from "react-icons/fa";

export default function Categories() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [form, setForm] = useState({
    name: "",
    slug: "",
    parent_id: "",
    description: "",
  });
  const [editingId, setEditingId] = useState(null);
  const [edit, setEdit] = useState({
    name: "",
    slug: "",
    parent_id: "",
    description: "",
  });

  const load = useCallback(
    async (pg = 1) => {
      try {
        setLoading(true);
        const res = await fetchCategories();
        const data = res.data?.data || [];
        setItems(data);

        const total = data.length;
        setPagination({
          total,
          page: pg,
          totalPages: Math.max(1, Math.ceil(total / limit)),
        });
        setPage(pg);
      } catch (e) {
        console.error(e);
      } finally {
        setLoading(false);
      }
    },
    [limit]
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const onCreate = async (e) => {
    e.preventDefault();
    if (!form.name || !form.slug) {
      alert("Tên và slug là bắt buộc");
      return;
    }
    try {
      await createCategoryAdmin({
        name: form.name,
        slug: form.slug,
        parent_id: form.parent_id ? Number(form.parent_id) : null,
        description: form.description || null,
      });
      setForm({ name: "", slug: "", parent_id: "", description: "" });
      await load(1);
      alert("Đã tạo danh mục");
    } catch (e) {
      alert(e?.response?.data?.message || "Tạo danh mục thất bại");
    }
  };

  const startEdit = (c) => {
    setEditingId(c.category_id);
    setEdit({
      name: c.name || "",
      slug: c.slug || "",
      parent_id: c.parent_id || "",
      description: c.description || "",
    });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEdit({ name: "", slug: "", parent_id: "", description: "" });
  };

  const saveEdit = useCallback(async () => {
    try {
      await updateCategoryAdmin(editingId, {
        name: edit.name,
        slug: edit.slug,
        parent_id: edit.parent_id ? Number(edit.parent_id) : null,
        description: edit.description || null,
      });
      await load(page);
      cancelEdit();
      alert("Đã cập nhật danh mục");
    } catch (e) {
      alert(e?.response?.data?.message || "Cập nhật danh mục thất bại");
    }
  }, [editingId, edit, load, page]);

  const onDelete = useCallback(
    async (c) => {
      if (!confirm(`Xóa danh mục "${c.name}"?`)) return;
      try {
        await deleteCategoryAdmin(c.category_id);
        await load(page);
        alert("Đã xóa danh mục");
      } catch (e) {
        alert(e?.response?.data?.message || "Xóa danh mục thất bại");
      }
    },
    [load, page]
  );

  const columns = useMemo(
    () => [
      { title: "ID", dataIndex: "category_id", style: { width: 80 } },
      {
        title: "Tên",
        render: (c) =>
          editingId === c.category_id ? (
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              value={edit.name}
              onChange={(e) =>
                setEdit((s) => ({ ...s, name: e.target.value }))
              }
            />
          ) : (
            c.name
          ),
      },
      {
        title: "Đường dẫn (Slug)",
        render: (c) =>
          editingId === c.category_id ? (
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              value={edit.slug}
              onChange={(e) =>
                setEdit((s) => ({ ...s, slug: e.target.value }))
              }
            />
          ) : (
            c.slug
          ),
      },
      {
        title: "Danh mục cha",
        render: (c) =>
          editingId === c.category_id ? (
            <input
              type="number"
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand w-24"
              value={edit.parent_id}
              onChange={(e) =>
                setEdit((s) => ({ ...s, parent_id: e.target.value }))
              }
            />
          ) : (
            c.parent_id || ""
          ),
        style: { width: 120 },
      },
      {
        title: "Mô tả",
        render: (c) =>
          editingId === c.category_id ? (
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              value={edit.description}
              onChange={(e) =>
                setEdit((s) => ({ ...s, description: e.target.value }))
              }
            />
          ) : (
            c.description || ""
          ),
      },
      {
        title: "Thao tác",
        style: { width: 180 },
        render: (c) => (
          <div className="flex flex-wrap gap-2">
            {editingId === c.category_id ? (
              <>
                <button
                  title="Lưu"
                  onClick={saveEdit}
                  className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-brand text-white hover:bg-brand-dark"
                >
                  <FaCheck />
                </button>
                <button
                  title="Hủy"
                  onClick={cancelEdit}
                  className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-red-600 text-white hover:bg-red-700"
                >
                  <FaTimes />
                </button>
              </>
            ) : (
              <button
                title="Sửa"
                onClick={() => startEdit(c)}
                className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-brand text-white hover:bg-brand-dark"
              >
                <FaEdit />
              </button>
            )}
            <button
              title="Xóa"
              onClick={() => onDelete(c)}
              className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-red-600 text-white hover:bg-red-700"
            >
              <FaTrash />
            </button>
          </div>
        ),
      },
    ],
    [editingId, edit, saveEdit, onDelete]
  );

  return (
    <div className="overflow-hidden">
      <AdminHeader
        title="Quản lý Danh mục"
        subtitle="Tạo, chỉnh sửa hoặc xóa danh mục sản phẩm"
      />

      <AdminCard title="Tạo danh mục">
        <form
          onSubmit={onCreate}
          className="grid gap-2 sm:grid-cols-1 md:grid-cols-3"
        >
          <input
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="Tên"
            value={form.name}
            onChange={(e) =>
              setForm((s) => ({ ...s, name: e.target.value }))
            }
            required
          />
          <input
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="Đường dẫn (slug)"
            value={form.slug}
            onChange={(e) =>
              setForm((s) => ({ ...s, slug: e.target.value }))
            }
            required
          />
          <input
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            type="number"
            placeholder="ID danh mục cha (tuỳ chọn)"
            value={form.parent_id}
            onChange={(e) =>
              setForm((s) => ({ ...s, parent_id: e.target.value }))
            }
          />
          <input
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand col-span-full"
            placeholder="Mô tả"
            value={form.description}
            onChange={(e) =>
              setForm((s) => ({ ...s, description: e.target.value }))
            }
          />
          <button type="submit" className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-brand text-white hover:bg-brand-dark w-full sm:w-auto">
            Tạo danh mục
          </button>
        </form>
      </AdminCard>

      <AdminCard title="Danh sách Danh mục">
        {loading ? (
          <div className="flex justify-center py-8">
            <div className="inline-block w-5 h-5 border-2 border-brand border-t-transparent rounded-full animate-spin"></div>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <AdminTable
              columns={columns}
              data={items.slice(
                (page - 1) * limit,
                (page - 1) * limit + limit
              )}
              emptyText="Chưa có danh mục."
            />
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

