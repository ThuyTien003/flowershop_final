import { useCallback, useEffect, useMemo, useState } from "react";
import {
  FaUserShield,
  FaKey,
  FaEdit,
  FaTrash,
  FaCheck,
  FaTimes,
} from "react-icons/fa";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminCard from "@/components/admin/AdminCard";
import AdminTable from "@/components/admin/AdminTable";
import AdminPagination from "@/components/admin/AdminPagination";
import {
  listAdminUsers,
  updateUserRole,
  adminResetPassword,
  createAdminUser,
  updateAdminUser,
  deleteAdminUser,
} from "@/services/api";
import toast from "react-hot-toast";

export default function Users() {
  const [items, setItems] = useState([]);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [filters, setFilters] = useState({ q: "", role: "" });
  const [form, setForm] = useState({
    username: "",
    email: "",
    password: "",
    role: "user",
    full_name: "",
    phone: "",
    address: "",
  });
  const [editingId, setEditingId] = useState(null);
  const [editData, setEditData] = useState({
    username: "",
    email: "",
    full_name: "",
    phone: "",
    address: "",
  });

  const load = useCallback(
    async (pg = 1) => {
      try {
        setLoading(true);
        const res = await listAdminUsers({ page: pg, limit, ...filters });
        setItems(res.data?.data || []);
        setPagination(
          res.data?.pagination || { total: 0, page: 1, totalPages: 1 }
        );
        setPage(pg);
      } catch (e) {
        console.error(e);
        setError('Không tải được danh sách người dùng');
      } finally {
        setLoading(false);
      }
    },
    [limit, filters]
  );

  useEffect(() => {
    load(1);
  }, [load, filters.q, filters.role]);

  const onChangeRole = useCallback(
    async (user) => {
      const nextRole = user.role === "admin" ? "user" : "admin";
      const message =
          user.role === 'admin'
            ? `HẠ CẤP admin ${user.username} xuống user?`
            : `Nâng ${user.username} lên admin?`;

        if (!confirm(message)) return;
      try {
        await updateUserRole(user.user_id, nextRole);
        await load(page);
      } catch (e) {
        toast.error(e?.response?.data?.message || "Cập nhật vai trò thất bại");
      }
    },
    [page, load]
  );

  const onResetPassword = useCallback(async (user) => {
    const newPassword = prompt(
      `Nhập mật khẩu mới cho ${user.username} (>= 6 ký tự):`
    );
    if (!newPassword) return;
    try {
      await adminResetPassword(user.user_id, newPassword);
      toast.success("Đã đặt lại mật khẩu");
    } catch (e) {
      toast.error(e?.response?.data?.message || "Đặt lại mật khẩu thất bại");
    }
  }, []);

  const onCreateUser = async (e) => {
    e.preventDefault();
    if (!form.username || !form.email || !form.password || form.password.length < 6) {
      toast("Vui lòng nhập username, email và mật khẩu (>=6 ký tự)");
      return;
    }
    try {
      await createAdminUser(form);
      setForm({
        username: "",
        email: "",
        password: "",
        role: "user",
        full_name: "",
        phone: "",
        address: "",
      });
      await load(1);
      toast.success("Đã tạo user");
    } catch (e) {
      toast.error(e?.response?.data?.message || "Tạo user thất bại");
    }
  };

  const onStartEdit = (u) => {
    setEditingId(u.user_id);
    setEditData({
      username: u.username || "",
      email: u.email || "",
      full_name: u.full_name || "",
      phone: u.phone || "",
      address: u.address || "",
    });
  };

  const onCancelEdit = () => {
    setEditingId(null);
    setEditData({
      username: "",
      email: "",
      full_name: "",
      phone: "",
      address: "",
    });
  };

  const onSaveEdit = useCallback(async () => {
    try {
      await updateAdminUser(editingId, editData);
      await load(page);
      onCancelEdit();
      toast.success("Đã cập nhật user");
    } catch (e) {
      toast.error(e?.response?.data?.message || "Cập nhật user thất bại");
    }
  }, [editingId, editData, load, page]);

  const onDeleteUser = useCallback(
    async (u) => {
      if (u.role === 'admin') {
        toast.error('Không thể xóa tài khoản admin');
        return;
      }
      if (!confirm(`Xóa user ${u.username}? Hành động này không thể hoàn tác.`))
        return;
      try {
        await deleteAdminUser(u.user_id);
        await load(page);
      } catch (e) {
        toast.error(e?.response?.data?.message || "Xóa user thất bại");
      }
    },
    [load, page]
  );

  const columns = useMemo(
    () => [
      {
        title: "Tên đăng nhập",
        render: (u) =>
          editingId === u.user_id ? (
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              value={editData.username}
              onChange={(e) =>
                setEditData((s) => ({ ...s, username: e.target.value }))
              }
            />
          ) : (
            u.username
          ),
      },
      {
        title: "Email",
        render: (u) =>
          editingId === u.user_id ? (
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              value={editData.email}
              onChange={(e) =>
                setEditData((s) => ({ ...s, email: e.target.value }))
              }
            />
          ) : (
            u.email
          ),
      },
      {
        title: "Họ tên",
        render: (u) =>
          editingId === u.user_id ? (
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              value={editData.full_name}
              onChange={(e) =>
                setEditData((s) => ({ ...s, full_name: e.target.value }))
              }
            />
          ) : (
            u.full_name || ""
          ),
      },
      {
        title: "Điện thoại",
        render: (u) =>
          editingId === u.user_id ? (
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              value={editData.phone}
              onChange={(e) =>
                setEditData((s) => ({ ...s, phone: e.target.value }))
              }
            />
          ) : (
            u.phone || ""
          ),
      },
      {
        title: "Địa chỉ",
        render: (u) =>
          editingId === u.user_id ? (
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              value={editData.address}
              onChange={(e) =>
                setEditData((s) => ({ ...s, address: e.target.value }))
              }
            />
          ) : (
            u.address || ""
          ),
      },
      {
        title: "Vai trò",
        render: (u) => <strong>{u.role}</strong>,
      },
      {
        title: "Ngày tạo",
        render: (u) => new Date(u.created_at).toLocaleString("vi-VN"),
      },
      {
  title: "Thao tác",
  render: (u) => (
    <div className="grid grid-cols-2 gap-2 min-w-[120px]">
      <button
        title={u.role === "admin" ? "Chuyển thành người dùng" : "Chuyển thành quản trị"}
        onClick={() => onChangeRole(u)}
        className="px-3 py-2 rounded-md text-sm font-semibold flex justify-center bg-brand text-white hover:bg-brand-dark"
      >
        <FaUserShield />
      </button>

      <button
        title="Reset mật khẩu"
        onClick={() => onResetPassword(u)}
        className="px-3 py-2 rounded-md text-sm font-semibold flex justify-center bg-brand text-white hover:bg-brand-dark"
      >
        <FaKey />
      </button>

      {editingId === u.user_id ? (
        <>
          <button
            title="Lưu"
            onClick={onSaveEdit}
            className="px-3 py-2 rounded-md text-sm font-semibold flex justify-center bg-brand text-white hover:bg-brand-dark"
          >
            <FaCheck />
          </button>

          <button
            title="Hủy"
            onClick={onCancelEdit}
            className="px-3 py-2 rounded-md text-sm font-semibold flex justify-center bg-red-600 text-white hover:bg-red-700"
          >
            <FaTimes />
          </button>
        </>
      ) : (
        <>
          <button
            title="Sửa"
            onClick={() => onStartEdit(u)}
            className="px-3 py-2 rounded-md text-sm font-semibold flex justify-center bg-brand text-white hover:bg-brand-dark"
          >
            <FaEdit />
          </button>

          <button
            title="Xóa"
            onClick={() => onDeleteUser(u)}
            className="px-3 py-2 rounded-md text-sm font-semibold flex justify-center bg-red-600 text-white hover:bg-red-700"
          >
            <FaTrash />
          </button>
        </>
      )}
    </div>
  ),
}

    ],
    [editingId, editData, onChangeRole, onResetPassword, onSaveEdit, onDeleteUser]
  );

  const filterBar = (
    <div className="flex flex-wrap gap-2 w-full">
      <input
        className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand flex-1 min-w-[150px]"
        placeholder="Tìm username/email/họ tên"
        value={filters.q}
        onChange={(e) => setFilters((s) => ({ ...s, q: e.target.value }))}
      />
      <select
        className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand flex-1 min-w-[120px]"
        value={filters.role}
        onChange={(e) => setFilters((s) => ({ ...s, role: e.target.value }))}
      >
        <option value="">Tất cả vai trò</option>
        <option value="user">Người dùng</option>
        <option value="admin">Quản trị viên</option>
      </select>
     
      <button
        onClick={() => {
          setFilters({ q: "", role: "" });
          load(1);
        }}
      >
        Xóa lọc
      </button>
    </div>
  );

  return (
    <div className="overflow-hidden">
      <AdminHeader
        title="Quản lý người dùng"
        subtitle="Danh sách người dùng và phân quyền"
        actions={filterBar}
      />

      <AdminCard title="Tạo người dùng mới">
        <form
          onSubmit={onCreateUser}
          className="grid gap-2 sm:grid-cols-1 md:grid-cols-3"
        >
          <input
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="Tên đăng nhập"
            value={form.username}
            onChange={(e) => setForm((s) => ({ ...s, username: e.target.value }))}
            required
          />
          <input
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            type="email"
            placeholder="Email"
            value={form.email}
            onChange={(e) => setForm((s) => ({ ...s, email: e.target.value }))}
            required
          />
          <input
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            type="password"
            placeholder="Mật khẩu (tối thiểu 6 ký tự)"
            value={form.password}
            onChange={(e) => setForm((s) => ({ ...s, password: e.target.value }))}
            required
          />
          <input
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="Họ tên"
            value={form.full_name}
            onChange={(e) => setForm((s) => ({ ...s, full_name: e.target.value }))}
          />
          <input
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            placeholder="Điện thoại"
            value={form.phone}
            onChange={(e) => setForm((s) => ({ ...s, phone: e.target.value }))}
          />
          <select
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
            value={form.role}
            onChange={(e) => setForm((s) => ({ ...s, role: e.target.value }))}
          >
            <option value="user">User</option>
            <option value="admin">Admin</option>
          </select>
          <input
            className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand col-span-full"
            placeholder="Địa chỉ"
            value={form.address}
            onChange={(e) => setForm((s) => ({ ...s, address: e.target.value }))}
          />
          <button type="submit" className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-brand text-white hover:bg-brand-dark w-full sm:w-auto">
            Tạo người dùng
          </button>
        </form>
      </AdminCard>

      <AdminCard title="Danh sách người dùng">
        {loading ? (
            <div className="flex justify-center py-8">
              <div className="inline-block w-5 h-5 border-2 rounded-full animate-spin border-brand border-t-transparent"></div>
            </div>
          ) : error ? (
            <div className="text-center py-6 text-red-600">{error}</div>
          ) : (
          <div className="overflow-x-auto w-full">
            <AdminTable columns={columns} data={items} emptyText="Chưa có người dùng." />
          </div>
        )}
        <div className="border-t border-gray-200">
          <AdminPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPrev={() => page > 1 && load(page - 1)}
            onNext={() => page < pagination.totalPages && load(page + 1)}
          />
        </div>
      </AdminCard>
    </div>
  );
}

