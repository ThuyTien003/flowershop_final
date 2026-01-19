import { useEffect, useState, useCallback } from "react";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminCard from "@/components/admin/AdminCard";
import AdminTable from "@/components/admin/AdminTable";
import AdminPagination from "@/components/admin/AdminPagination";
import {
  getAdminContacts,
  getContactDetail,
  markContactProcessing,
  markContactReplied,
} from "@/services/api";
import toast from "react-hot-toast";

export default function AdminContacts() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(20);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [filters, setFilters] = useState({ q: "" });

  const [detailOpen, setDetailOpen] = useState(false);
  const [detail, setDetail] = useState(null);


  const load = useCallback(
    async (pg = 1) => {
      try {
        setLoading(true);
        const res = await getAdminContacts({ page: pg, limit });
        let data = res.data?.data || [];

        if (filters.q) {
          const q = filters.q.toLowerCase();
          data = data.filter(
            (c) =>
              c.name?.toLowerCase().includes(q) ||
              c.email?.toLowerCase().includes(q) ||
              c.message?.toLowerCase().includes(q)
          );
        }

        setItems(data);
        setPagination(res.data?.pagination);
        setPage(pg);
      } catch {
        toast.error("Không tải được danh sách liên hệ");
      } finally {
        setLoading(false);
      }
    },
    [limit, filters]
  );

  useEffect(() => {
    load(1);
  }, [load]);

  const openDetail = async (contactId) => {
    try {
      setLoading(true);
      const res = await getContactDetail(contactId);
      setDetail(res.data?.data);
      setDetailOpen(true);
    } catch {
      toast.error("Không tải được chi tiết liên hệ");
    } finally {
      setLoading(false);
    }
  };

  const columns = [
    { title: "Tên", dataIndex: "name", style: { width: 160 } },
    { title: "Email", dataIndex: "email", style: { width: 180 } },
    { title: "Điện thoại", dataIndex: "phone", style: { width: 120 } },

    {
      title: "Tin nhắn",
      render: (r) => (
        <div className="max-w-xs truncate" title={r.message}>
          {r.message}
        </div>
      ),
    },

    {
      title: "Trạng thái",
      style: { width: 120 },
      render: (r) => {
        if (r.status === "new")
          return <span className="text-blue-600 font-medium">Mới</span>;
        if (r.status === "processing")
          return <span className="text-orange-500 font-medium">Đang xử lý</span>;
        if (r.status === "replied")
          return <span className="text-green-600 font-medium">Đã phản hồi</span>;
        return "—";
      },
    },

    {
      title: "Hành động",
      style: { width: 260 },
      render: (r) => (
        <div className="flex gap-2 flex-wrap">
          <button
            className="px-5 py-2 text-xs rounded-md bg-blue-500 text-white hover:bg-blue-600"
            onClick={() => openDetail(r.contact_id)}
          >
            Xem chi tiết
          </button>

          {r.status === "new" && (
            <button
              className="px-2 py-1 text-xs rounded-md bg-yellow-500 text-white hover:bg-yellow-600"
              onClick={async () => {
                await markContactProcessing(r.contact_id);
                toast.success("Đã chuyển sang đang xử lý");
                load(page);
              }}
            >
              Xử lý
            </button>
          )}

          {r.status !== "replied" && (
            <button
              className="px-2 py-1 text-xs rounded-md bg-green-600 text-white hover:bg-green-700"
              onClick={async () => {
                await markContactReplied(r.contact_id);
                load(page);
              }}
            >
              Đã phản hồi
            </button>
          )}
        </div>
      ),
    },

    {
      title: "Thời gian gửi",
      render: (r) =>
        r.created_at
          ? new Date(r.created_at).toLocaleString("vi-VN")
          : "—",
      style: { width: 180 },
    },
  ];

  const filterBar = (
    <div className="flex flex-wrap gap-2">
      <input
        className="border border-gray-300 rounded-md px-3 py-2 text-sm flex-1 min-w-[180px]"
        placeholder="Tìm theo tên, email hoặc nội dung..."
        value={filters.q}
        onChange={(e) => setFilters((s) => ({ ...s, q: e.target.value }))}
      />
      <button
        className="px-3 py-2 rounded-md text-sm font-semibold bg-brand text-white hover:bg-brand-dark"
        onClick={() => load(1)}
      >
        Lọc
      </button>
      <button
        className="px-3 py-2 rounded-md text-sm font-semibold bg-gray-100 border hover:bg-gray-200"
        onClick={() => {
          setFilters({ q: "" });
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
        title="Quản lý Liên hệ"
        subtitle="Xem danh sách các liên hệ khách hàng gửi đến"
        actions={filterBar}
      />

      <AdminCard title="Danh sách liên hệ">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="animate-spin h-8 w-8 border-4 border-green-500 border-t-transparent rounded-full"></div>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <AdminTable
              columns={columns}
              data={items}
              emptyText="Chưa có liên hệ nào."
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

      {detailOpen && detail && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg w-full max-w-lg p-6">
            <h2 className="text-lg font-semibold mb-4">
              Chi tiết liên hệ
            </h2>

            <div className="space-y-2 text-sm">
              <div><b>Tên:</b> {detail.name}</div>
              <div><b>Email:</b> {detail.email}</div>
              <div><b>Điện thoại:</b> {detail.phone}</div>
              <div><b>Trạng thái:</b> {detail.status}</div>

              <div>
                <b>Nội dung:</b>
                <div className="border rounded-md p-3 bg-gray-50 mt-1">
                  {detail.message}
                </div>
              </div>

              <div className="text-xs text-gray-500">
                Gửi lúc:{" "}
                {new Date(detail.created_at).toLocaleString("vi-VN")}
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                className="px-4 py-2 rounded-md bg-gray-200 hover:bg-gray-300"
                onClick={() => setDetailOpen(false)}
              >
                Đóng
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
