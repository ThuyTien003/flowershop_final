import { useEffect, useState, useCallback, useMemo } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminCard from "@/components/admin/AdminCard";
import AdminTable from "@/components/admin/AdminTable";
import AdminPagination from "@/components/admin/AdminPagination";
import {
  listCoupons,
  createCoupon,
  updateCoupon,
  deleteCoupon,
  toggleCouponStatus,
} from "@/services/api";
import { FaCheck, FaEdit, FaTimes, FaTrash } from "react-icons/fa";
import toast from "react-hot-toast";

export default function AdminCoupons() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });

  const [form, setForm] = useState({
    code: "",
    discount_type: "percentage",
    discount_value: "",
    min_order_value: 0,
    start_date: "",
    end_date: "",
    usage_limit: 0,
    is_active: 1,
  });

  const [editingId, setEditingId] = useState(null);
  const [edit, setEdit] = useState({});

  const load = useCallback(async (pg = 1) => {
    try {
      setLoading(true);
      const res = await listCoupons({ page: pg, limit });
      const data = res.data?.coupons || res.data?.data || [];
      const p = res.data?.pagination || { total: data.length, page: pg, totalPages: 1 };
      setItems(data);
      setPagination(p);
      setPage(pg);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, [limit]);

  useEffect(() => { load(1); }, [load]);

  const onCreate = async (e) => {
    e.preventDefault();

    const {
      code,
      discount_type,
      discount_value,
      start_date,
      end_date,
    } = form;

    if (!code || !discount_value) {
      toast('Vui lòng nhập mã và giá trị giảm.');
      return;
    }

    const dv = Number(discount_value);

      if (discount_type === "percentage" && (dv <= 0 || dv > 100)) {
        toast('Giảm theo % phải lớn hơn 0 và không vượt quá 100%');
        return;
      }

      if (discount_type === "fixed" && dv <= 0) {
        toast('Giá trị giảm phải lớn hơn 0');
        return;
      }

      if (start_date && end_date && new Date(start_date) > new Date(end_date)) {
        toast('Ngày bắt đầu không được lớn hơn ngày kết thúc');
        return;
      }

      try {
        await createCoupon({
          ...form,
          discount_value: dv,
          min_order_value: Number(form.min_order_value || 0),
          usage_limit: Number(form.usage_limit || 0),
        });

      setForm({
        code: "",
        discount_type: "percentage",
        discount_value: "",
        min_order_value: 0,
        start_date: "",
        end_date: "",
        usage_limit: 0,
        is_active: 1,
      });

      await load(1);
    } catch (e) {
      toast(e?.response?.data?.message || "Không thể tạo coupon");
    }
  };


  const startEdit = (c) => {
    setEditingId(c.coupon_id);
    setEdit({ ...c });
  };
  const cancelEdit = () => {
    setEditingId(null);
    setEdit({});
  };

  const saveEdit = useCallback(async () => {
    const dv = Number(edit.discount_value);

    if (edit.discount_type === "percentage" && (dv <= 0 || dv > 100)) {
      toast('Giảm theo % phải từ 1 đến 100%');
      return;
    }

    if (edit.discount_type === "fixed" && dv <= 0) {
      toast('Giá trị giảm phải lớn hơn 0');
      return;
    }

    if (edit.start_date && edit.end_date && new Date(edit.start_date) > new Date(edit.end_date)) {
      toast("Ngày bắt đầu không được lớn hơn ngày kết thúc");
      return;
    }

    try {
      await updateCoupon(editingId, {
        ...edit,
        discount_value: dv,
        min_order_value: Number(edit.min_order_value || 0),
        usage_limit: Number(edit.usage_limit || 0),
      });
      await load(page);
      cancelEdit();
    } catch (e) {
      toast(e?.response?.data?.message || "Cập nhật thất bại");
    }
  }, [editingId, edit, load, page]);


  const onDelete = useCallback(async (c) => {
    if (!confirm(`Xóa mã ${c.code}?`)) return;
    try {
      await deleteCoupon(c.coupon_id);
      await load(page);
    } catch (e) {
      toast(e?.response?.data?.message || "Xóa thất bại");
    }
  }, [load, page]);

  const onToggle = useCallback(async (c) => {
  if (
    c.usage_limit > 0 &&
    c.used_count >= c.usage_limit
  ) {
    toast("Coupon đã hết lượt sử dụng");
    return;
  }

  try {
    await toggleCouponStatus(c.coupon_id);
    await load(page);
  } catch {
    toast.error("Không thể đổi trạng thái");
  }
}, [load, page]);


  const columns = useMemo(() => ([
    { title: "ID", dataIndex: "coupon_id", style: { width: 60 } },
       {
        title: "Mã",
        render: (c) => <strong>{c.code}</strong>
      },

    {
      title: "Loại",
      render: (c) => {
        const isLocked = c.used_count > 0;

        return editingId === c.coupon_id ? (
          <select
            value={edit.discount_type}
            disabled={isLocked}
            onChange={(e) =>
              setEdit(s => ({ ...s, discount_type: e.target.value }))
            }
            className={`px-2 py-1 border rounded w-full 
              ${isLocked ? "bg-gray-100 text-gray-400 cursor-not-allowed" : ""}`}
          >
            <option value="percentage">%</option>
            <option value="fixed">VNĐ</option>
          </select>
        ) : (
          c.discount_type === "percentage" ? "%" : "VNĐ"
        );
      },
    },

    {
      title: "Giá trị",
      render: (c) => {
        const isLocked = c.used_count > 0;

        return editingId === c.coupon_id ? (
          <input
            type="number"
            value={edit.discount_value}
            disabled={isLocked}
            onChange={(e) =>
              setEdit(s => ({ ...s, discount_value: e.target.value }))
            }
            className={`px-2 py-1 border rounded w-full 
              ${isLocked ? "bg-gray-100 text-gray-400 cursor-not-allowed" : ""}`}
          />
        ) : (
          c.discount_type === "percentage"
            ? `${c.discount_value}%`
            : `${c.discount_value.toLocaleString()}đ`
        );
      },
    },

    {
      title: "Tối thiểu",
      render: (c) => {
        const isLocked = c.used_count > 0;

        return editingId === c.coupon_id ? (
          <input
            type="number"
            value={edit.min_order_value}
            disabled={isLocked}
            onChange={(e) =>
              setEdit(s => ({ ...s, min_order_value: e.target.value }))
            }
            className={`px-2 py-1 border rounded w-full 
              ${isLocked ? "bg-gray-100 text-gray-400 cursor-not-allowed" : ""}`}
          />
        ) : (
          `${c.min_order_value.toLocaleString()}đ`
        );
      },
    },

    {
      title: "Ngày", render: (c) => (
        <div className="text-sm leading-tight">
          <div>{c.start_date ? new Date(c.start_date).toLocaleDateString("vi-VN") : "-"}</div>
          <div>{c.end_date ? new Date(c.end_date).toLocaleDateString("vi-VN") : "-"}</div>
        </div>
      ), style: { width: 150 }
    },
    {
      title: "Giới hạn / Dùng", render: (c) => `${c.used_count || 0}/${c.usage_limit || "∞"}`, style: { width: 100 }
    },

    {
      title: "Trạng thái",
      render: (c) => {
        const isExpired =
          c.end_date && new Date(c.end_date) < new Date();

        if (isExpired) {
          return (
            <span className="text-red-600 font-semibold">
              Hết hạn
            </span>
          );
        }

        return (
          <button
            onClick={() => onToggle(c)}
            disabled={loading}
            className={`px-3 py-2 rounded-md text-sm font-semibold
              inline-flex items-center justify-center transition-colors duration-200
              ${c.is_active
                ? "bg-green-600 text-white hover:bg-green-700"
                : "bg-gray-300 text-gray-800 hover:bg-gray-400"}
            `}
          >
            {c.is_active ? "Hoạt động" : "Tạm dừng"}
          </button>
        );
      },
      style: { width: 120 },
    },

    {
      title: "Thao tác", style: { width: 180 },
      render: (c) => {
        const isLocked = c.used_count > 0;

        return (
          <div className="flex flex-wrap justify-center gap-2">
            <div className="flex gap-2">
              {editingId === c.coupon_id ? (
                <>
                  <button onClick={saveEdit} className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-brand text-white hover:bg-brand-dark"><FaCheck /></button>
                  <button onClick={cancelEdit} className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-gray-500 text-white hover:bg-gray-600"><FaTimes /></button>
                </>
              ) : (
                <button onClick={() => startEdit(c)} className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-blue-500 text-white hover:bg-blue-600"><FaEdit /></button>
              )}
              <button onClick={() => onDelete(c)} className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-red-500 text-white hover:bg-red-600"><FaTrash /></button>
            </div>

            {editingId === c.coupon_id && isLocked && (
              <span className="text-xs text-orange-600">
                Coupon đã được sử dụng, chỉ cho phép sửa trạng thái và ngày kết thúc
              </span>
            )}
          </div>
        );
      }
    }
  ]), [editingId, edit, loading, onToggle, saveEdit, onDelete]);


  return (
    <div className="overflow-hidden">
      <AdminHeader title="Quản lý Mã Giảm Giá" subtitle="Tạo / sửa / xóa mã khuyến mãi" />

      <AdminCard title="Tạo Coupon mới">
        <form onSubmit={onCreate} className="grid gap-2 sm:grid-cols-2 md:grid-cols-3">
          <input placeholder="Mã giảm giá" value={form.code} onChange={(e) => setForm(s => ({ ...s, code: e.target.value }))} required />
          <select value={form.discount_type} onChange={(e) => setForm(s => ({ ...s, discount_type: e.target.value }))}>
            <option value="percentage">Phần trăm (%)</option>
            <option value="fixed">Số tiền (VNĐ)</option>
          </select>
          <input type="number" placeholder="Giá trị giảm" value={form.discount_value} onChange={(e) => setForm(s => ({ ...s, discount_value: e.target.value }))} required />
          <input type="number" placeholder="Đơn hàng tối thiểu" value={form.min_order_value} onChange={(e) => setForm(s => ({ ...s, min_order_value: e.target.value }))} />
          <input type="date" value={form.start_date} onChange={(e) => setForm(s => ({ ...s, start_date: e.target.value }))} />
          <input type="date" value={form.end_date || ""} onChange={(e) => setForm(s => ({ ...s, end_date: e.target.value }))} />
          <input type="number" placeholder="Giới hạn lượt dùng (0 = không giới hạn)" value={form.usage_limit} onChange={(e) => setForm(s => ({ ...s, usage_limit: e.target.value }))} />
          <label className="flex items-center gap-2">
            <input type="checkbox" checked={!!form.is_active} onChange={(e) => setForm(s => ({ ...s, is_active: e.target.checked ? 1 : 0 }))} /> Hoạt động
          </label>
          <button type="submit" className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-brand text-white hover:bg-brand-dark sm:col-span-2 md:col-span-3">Thêm mới</button>
        </form>
      </AdminCard>

      <AdminCard title="Danh sách Coupon" className="overflow-hidden">
        {loading ? (
          <div className="flex justify-center py-6"><div className="inline-block w-6 h-6 border-4 rounded-full animate-spin border-green-500 border-t-transparent"></div></div>
        ) : (
          <div className="overflow-x-auto w-full">
            <AdminTable columns={columns} data={items} emptyText="Chưa có mã giảm giá nào." />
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

