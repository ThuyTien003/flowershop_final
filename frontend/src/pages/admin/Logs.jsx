import { useEffect, useState, useCallback } from "react";
import { listAdminLogs } from "@/services/api";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminCard from "@/components/admin/AdminCard";
import AdminTable from "@/components/admin/AdminTable";
import AdminPagination from "@/components/admin/AdminPagination";

const ACTION_LABELS = {
  create: "Thêm mới",
  update: "Cập nhật",
  delete: "Xóa",
};

const RESOURCE_LABELS = {
  products: "Sản phẩm",
  categories: "Danh mục",
  orders: "Đơn hàng",
  users: "Người dùng",
  coupons: "Mã giảm giá",
  sliders: "Slider",
};


export default function Logs() {
  const [logs, setLogs] = useState([]);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    action: "",
    resource: "",
    user: "",
    startDate: "",
    endDate: "",
  });

  const load = useCallback(
    async (pg = 1) => {
      try {
        setLoading(true);
        const params = { page: pg, limit };
        if (filters.action) params.action = filters.action;
        if (filters.resource) params.resource = filters.resource;
        if (filters.user) params.user = filters.user;
        if (filters.startDate) params.startDate = filters.startDate;
        if (filters.endDate) params.endDate = filters.endDate;

        const res = await listAdminLogs(params);
        setLogs(res.data?.data || []);
        setPagination(
          res.data?.pagination || { total: 0, page: 1, totalPages: 1 }
        );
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
    load(1);
  }, [load]);

  const exportCSV = () => {
    const headers = [
      "log_time",
      "action",
      "resource",
      "record_id",
      "admin_name",
      "detail",
    ];
    const rows = logs.map((r) => [
      r.time || r.log_time || "",
      r.action || "",
      r.resource || "",
      r.record_id ?? "",
      r.admin_name || "Quản trị viên",
      r.detail || "",
    ]);
    const csv = [headers, ...rows]
      .map((cols) =>
        cols
          .map((v) => {
            const s = String(v ?? "");
            if (s.includes(",") || s.includes('"') || s.includes("\n")) {
              return '"' + s.replace(/"/g, '""') + '"';
            }
            return s;
          })
          .join(",")
      )
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `admin_logs_${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const columns = [
    {
      title: "Thời gian",
      render: (r) =>
        r.time
          ? new Date(r.time).toLocaleString("vi-VN")
          : r.log_time
          ? new Date(r.log_time).toLocaleString("vi-VN")
          : "—",
      style: { width: 180 },
    },
    {
      title: "Hành động",
      render: (r) => {
        if (!r.action) return "—";

        const label = ACTION_LABELS[r.action] || r.action;

        const color =
          r.action === "create"
            ? "text-green-600"
            : r.action === "update"
            ? "text-blue-600"
            : r.action === "delete"
            ? "text-red-600"
            : "text-gray-700";

        return <span className={`font-semibold ${color}`}>{label}</span>;
      },
      style: { width: 120 },
    },

    {
      title: "Tài nguyên",
      render: (r) => {
        const resourceLabel =
          RESOURCE_LABELS[r.resource] || r.resource || "—";

        return (
          <span className="text-gray-800">
            {resourceLabel}
            {r.record_id ? ` #${r.record_id}` : ""}
          </span>
        );
      },
      style: { width: 160 },
    },

    {
      title: "Chi tiết",
      render: (r) => (
        <span className="text-gray-700 break-words">
          <b>{r.admin_name || "Quản trị viên"}</b>
          {r.detail ? ` • ${r.detail}` : ""}
        </span>
      ),
    },
  ];

  const filterBar = (
    <div className="flex flex-wrap gap-2">
      <select
        className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        value={filters.action}
        onChange={(e) => setFilters((s) => ({ ...s, action: e.target.value }))}
      >
        <option value="">Tất cả hành động</option>
        <option value="create">Thêm mới</option>
        <option value="update">Cập nhật</option>
        <option value="delete">Xóa</option>
      </select>

      <select
        className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        value={filters.resource}
        onChange={(e) => setFilters((s) => ({ ...s, resource: e.target.value }))}
      >
        <option value="">Tất cả tài nguyên</option>
        <option value="products">Sản phẩm</option>
        <option value="categories">Danh mục</option>
        <option value="orders">Đơn hàng</option>
        <option value="users">Người dùng</option>
      </select>

      <input
        className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        type="date"
        value={filters.startDate}
        onChange={(e) =>
          setFilters((s) => ({ ...s, startDate: e.target.value }))
        }
      />

      <input
        className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        type="date"
        value={filters.endDate}
        onChange={(e) => setFilters((s) => ({ ...s, endDate: e.target.value }))}
      />

      <button
        onClick={() => {
          setFilters({
            action: "",
            resource: "",
            user: "",
            startDate: "",
            endDate: "",
          });
          load(1);
        }}
        className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-gray-100 text-gray-800 border border-gray-300 hover:bg-gray-200"
      >
        Xóa bộ lọc
      </button>
      <button onClick={exportCSV} className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-brand text-white hover:bg-brand-dark">
        Xuất CSV
      </button>
    </div>
  );

  return (
    <div className="overflow-hidden">
      <AdminHeader
        title="Nhật ký hệ thống"
        subtitle="Theo dõi thao tác thêm, sửa, xóa trên toàn hệ thống"
        actions={filterBar}
      />
      <AdminCard>
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="inline-block w-5 h-5 border-2 rounded-full animate-spin border-brand border-t-transparent"></div>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <AdminTable
              columns={columns}
              data={logs}
              emptyText="Chưa có nhật ký hệ thống."
            />
          </div>
        )}
        <div className="border-t border-gray-200">
          <AdminPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPrev={() => page > 1 && load(page - 1)}
            onNext={() => page < pagination.totalPages && load(page + 1)
            }
          />
        </div>
      </AdminCard>
    </div>
  );
}

