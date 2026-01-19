import { useState, useEffect, useCallback } from "react";
import { listProductHistory } from "@/services/api";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminCard from "@/components/admin/AdminCard";
import AdminTable from "@/components/admin/AdminTable";
import AdminPagination from "@/components/admin/AdminPagination";

const FIELD_LABELS = {
  name: "Tên sản phẩm",
  price: "Giá",
  stock_quantity: "Số lượng tồn",
  description: "Mô tả",
  category_id: "Danh mục",
  category_name: "Tên danh mục",
  is_active: "Trạng thái",
  images: "Hình ảnh",
  updated_at: "Ngày cập nhật",
};

const formatValue = (field, value) => {
  if (value === null || value === undefined) return "—";

  switch (field) {
    case "price":
      return new Intl.NumberFormat("vi-VN").format(value) + " ₫";

    case "stock_quantity":
      return `${value} sp`;

    case "is_active":
      return Number(value) === 1 ? "Đang bán" : "Ngừng bán";

    case "updated_at":
      return new Date(value).toLocaleString("vi-VN");

    case "images":
      return "Thay đổi hình ảnh sản phẩm";

    default:
      if (typeof value === "object") return "Thay đổi dữ liệu";
      return String(value);
  }
};



export default function ProductHistory() {
  const [records, setRecords] = useState([]);
  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({ total: 0, page: 1, totalPages: 1 });
  const [loading, setLoading] = useState(false);
  const [filters, setFilters] = useState({
    product_id: "",
    startDate: "",
    endDate: "",
  });

  const load = useCallback(async (pg = 1) => {
    try {
      setLoading(true);
      const params = {
        page: pg,
        limit: 10,
        product_id: filters.product_id?.trim() || "",
        startDate: filters.startDate || "",
        endDate: filters.endDate || "",
      };
      console.log("[Giao diện] Tham số gửi lên API:", params);

      const res = await listProductHistory(params);
      setRecords(res.data?.data || []);
      setPagination(res.data?.pagination || { total: 0, page: 1, totalPages: 1 });
      setPage(pg);
    } catch (err) {
      console.error("Lỗi tải lịch sử thay đổi:", err);
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    load(1);
  }, [load]);

  const renderDiffDetails = (change_description) => {
  if (!change_description)
    return <span className="text-gray-400 italic">Không có dữ liệu</span>;

  let parsed;
  try {
    parsed =
      typeof change_description === "string"
        ? JSON.parse(change_description)
        : change_description;
  } catch {
    return (
      <pre className="text-gray-500 text-sm whitespace-pre-wrap">
        {change_description}
      </pre>
    );
  }

  const before = parsed.before || {};
  const after = parsed.after || {};
  const diffs = [];

  for (const key of Object.keys(after)) {
    if (before[key] === undefined) continue;

    const oldVal = before[key];
    const newVal = after[key];

    const isEqual =
      typeof oldVal === "object"
        ? JSON.stringify(oldVal) === JSON.stringify(newVal)
        : oldVal === newVal;

    if (!isEqual) {
      diffs.push({ field: key, oldVal, newVal });
    }
  }


  if (diffs.length === 0)
    return <span className="text-gray-400 italic">Không có thay đổi đáng kể</span>;

  return (
    <ul className="text-sm text-gray-700 space-y-1">
      {diffs.map((d, i) => (
        <li key={i}>
          <strong className="text-blue-600">
            {FIELD_LABELS[d.field] || d.field}
          </strong>
          :{" "}
          <span className="text-red-500 line-through">
            {formatValue(d.field, d.oldVal)}
          </span>{" "}
          <span className="text-gray-400">→</span>{" "}
          <span className="text-green-600">
            {formatValue(d.field, d.newVal)}
          </span>
        </li>
      ))}
    </ul>
  );
};


  const columns = [
    {
      title: "Thời gian thay đổi",
      render: (r) =>
        r.changed_at
          ? `${new Date(r.changed_at).toLocaleTimeString("vi-VN")} ${new Date(r.changed_at).toLocaleDateString("vi-VN")}`
          : "—",
      style: { width: 180 },
    },
    {
      title: "Mã sản phẩm",
      render: (r) => `#${r.product_id}`,
      style: { width: 100 },
    },
    {
      title: "Người thực hiện",
      render: (r) => (
        <span className="text-gray-700">
          {r.admin_name
          ? r.admin_name
          : `Quản trị viên #${r.changed_by ?? "-"}`}
        </span>
      ),
      style: { width: 160 },
    },

    {
      title: "Chi tiết thay đổi",
      render: (r) => renderDiffDetails(r.change_description),
    },
  ];

  const filterBar = (
    <div className="flex flex-wrap gap-2">
      <input
        className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
        placeholder="Nhập mã sản phẩm"
        value={filters.product_id}
        onChange={(e) =>
          setFilters((s) => ({ ...s, product_id: e.target.value }))
        }
      />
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
        onChange={(e) =>
          setFilters((s) => ({ ...s, endDate: e.target.value }))
        }
      />

      <button
        onClick={() => load(1)}
        className="px-3 py-2 rounded-md text-sm font-semibold bg-brand text-white hover:bg-brand-dark"
      >
        Lọc dữ liệu
      </button>
      
      <button
        onClick={() => {
          setFilters({ product_id: "", startDate: "", endDate: "" });
          load(1);
        }}
        className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-gray-100 text-gray-800 border border-gray-300 hover:bg-gray-200"
      >
        Xóa lọc
      </button>
    </div>
  );

  return (
    <div className="overflow-hidden">
      <AdminHeader
        title="Lịch sử thay đổi sản phẩm"
        subtitle="Ghi lại các thao tác thêm, sửa, xóa sản phẩm"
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
              data={records}
              emptyText="Chưa có lịch sử thay đổi nào."
            />
          </div>
        )}
        <div className="border-t border-gray-200">
          <AdminPagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPrev={() => page > 1 && load(page - 1)}
            onNext={() =>
              page < pagination.totalPages && load(page + 1)
            }
          />
        </div>
      </AdminCard>
    </div>
  );
}

