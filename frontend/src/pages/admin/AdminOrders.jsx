import { useCallback, useEffect, useMemo, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminCard from "@/components/admin/AdminCard";
import AdminTable from "@/components/admin/AdminTable";
import AdminPagination from "@/components/admin/AdminPagination";
import {
  listAllOrders,
  adminUpdateOrderStatus,
  adminUpdatePaymentStatus,
  fetchOrderDetail,
  cancelOrder,
} from "@/services/api";
import toast from "react-hot-toast";

export default function AdminOrders() {
  const location = useLocation();
  const navigate = useNavigate();

  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [pagination, setPagination] = useState({
    total: 0,
    page: 1,
    totalPages: 1,
  });
  const [filters, setFilters] = useState({ status: "", statuses: "", q: "" });

  const [detailOpen, setDetailOpen] = useState(false);
  const [orderDetail, setOrderDetail] = useState(null);

  const fetchOrders = useCallback(
    async (pg = 1, nextFilters = {}) => {
      try {
        setLoading(true);
        const params = { page: pg, limit };
        if (nextFilters.status) params.status = nextFilters.status;
        if (nextFilters.q) params.q = nextFilters.q;

        const res = await listAllOrders(params);
        const data = res.data?.data || [];

        setItems(data);
        setPagination(res.data?.pagination);
        setPage(pg);
      } catch {
        toast("Tải danh sách đơn hàng thất bại");
      } finally {
        setLoading(false);
      }
    },
    [limit]
  );

  useEffect(() => {
    const sp = new URLSearchParams(location.search);
    const status = sp.get("status") || "";
    const q = sp.get("q") || "";
    const next = { status, q };
    setFilters(next);
    fetchOrders(1, next);
  }, [location.search, fetchOrders]);

  const onUpdateStatus = useCallback(
    async (order, status) => {
      await adminUpdateOrderStatus(order.order_id, status);
      await fetchOrders(page, filters);
      toast("Đã cập nhật trạng thái đơn hàng");
    },
    [fetchOrders, page, filters]
  );

  const onUpdatePayment = useCallback(
    async (order, payment_status) => {
      await adminUpdatePaymentStatus(order.order_id, payment_status);
      await fetchOrders(page, filters);
      toast("Đã cập nhật trạng thái thanh toán");
    },
    [fetchOrders, page, filters]
  );

  const onViewDetail = useCallback(async (order) => {
    try {
      setLoading(true);
      const res = await fetchOrderDetail(order.order_id);
      setOrderDetail(res.data?.data);
      setDetailOpen(true);
    } catch {
      toast("Xem chi tiết đơn hàng thất bại");
    } finally {
      setLoading(false);
    }
  }, []);

  const onCancelOrder = useCallback(
    async (order) => {
      const reason = prompt("Lý do hủy đơn hàng:");
      if (!reason) return;
      await cancelOrder(order.order_id, reason);
      await fetchOrders(page, filters);
      toast("Đã hủy đơn hàng");
    },
    [fetchOrders, page, filters]
  );

  const columns = useMemo(
    () => [
      { title: "Mã", dataIndex: "order_id" },
      { title: "Khách hàng", render: (o) => o.user_id },
      {
        title: "Tổng tiền",
        render: (o) =>
          new Intl.NumberFormat("vi-VN").format(o.total_amount) + " ₫",
      },
      {
        title: "Thanh toán",
        render: (o) => (
          <select
            value={o.payment_status}
            onChange={(e) => onUpdatePayment(o, e.target.value)}
            className="border rounded-md px-2 py-1"
          >
            <option value="unpaid">Chưa thanh toán</option>
            <option value="paid">Đã thanh toán</option>
            <option value="refunded">Hoàn tiền</option>
          </select>
        ),
      },
      {
        title: "Trạng thái",
        render: (o) => (
          <select
            value={o.status}
            onChange={(e) => onUpdateStatus(o, e.target.value)}
            className="border rounded-md px-2 py-1"
          >
            <option value="pending">Chờ xác nhận</option>
            <option value="processing">Đang xử lý</option>
            <option value="shipped">Đang giao</option>
            <option value="delivered">Đã giao</option>
            <option value="cancelled">Đã hủy</option>
          </select>
        ),
      },
      {
        title: "Ngày tạo",
        render: (o) =>
          new Date(o.created_at).toLocaleString("vi-VN"),
      },
      {
        title: "Thao tác",
        render: (o) => (
          <div className="flex gap-2">
            <button
              onClick={() => onViewDetail(o)}
              className="px-3 py-1 bg-blue-600 text-white rounded-md"
            >
              Xem
            </button>
            {(o.status === "pending" || o.status === "processing") && (
              <button
                onClick={() => onCancelOrder(o)}
                className="px-3 py-1 bg-red-600 text-white rounded-md"
              >
                Hủy
              </button>
            )}
          </div>
        ),
      },
    ],
    [onUpdateStatus, onUpdatePayment, onViewDetail, onCancelOrder]
  );

  const applyFiltersToUrl = (next) => {
    const sp = new URLSearchParams();
    if (next.status) sp.set("status", next.status);
    navigate(`/admin/orders?${sp.toString()}`);
  };

  const filterBar = (
    <div className="flex gap-2">
      <select
        value={filters.status}
        onChange={(e) =>
          setFilters((s) => ({ ...s, status: e.target.value }))
        }
        className="border rounded-md px-3 py-2"
      >
        <option value="">Tất cả</option>
        <option value="pending">Chờ xác nhận</option>
        <option value="processing">Đang xử lý</option>
        <option value="shipped">Đang giao</option>
        <option value="delivered">Đã giao</option>
        <option value="cancelled">Đã hủy</option>
      </select>

      <button
        onClick={() => applyFiltersToUrl(filters)}
        className="px-3 py-2 bg-brand text-white rounded-md"
      >
        Lọc
      </button>
    </div>
  );

  return (
    <div>
      <AdminHeader
        title="Quản lý Đơn hàng"
        subtitle="Xem và cập nhật trạng thái đơn hàng"
        actions={filterBar}
      />

      <AdminCard title="Danh sách đơn hàng">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="inline-block w-6 h-6 border-2 rounded-full animate-spin border-brand border-t-transparent"></div>
          </div>
        ) : (
          <>
            <AdminTable columns={columns} data={items} emptyText="Chưa có đơn hàng." />
            <AdminPagination
              page={pagination.page}
              totalPages={pagination.totalPages}
              onPrev={() => fetchOrders(page - 1, filters)}
              onNext={() => fetchOrders(page + 1, filters)}
            />
          </>
        )}
      </AdminCard>

      {detailOpen && orderDetail && (
        <div className="fixed inset-0 bg-black/40 flex justify-center items-center z-50">
          <div className="bg-white rounded-lg p-6 w-full max-w-xl">
            <h2 className="text-lg font-semibold mb-4">
              Chi tiết đơn hàng #{orderDetail.order_id}
            </h2>

            <div className="space-y-2 text-sm">
              <div><b>Khách hàng:</b> {orderDetail.user_id}</div>
              <div><b>Tổng tiền:</b> {orderDetail.total_amount} ₫</div>
              <div><b>Thanh toán:</b> {orderDetail.payment_status}</div>
              <div><b>Trạng thái:</b> {orderDetail.status}</div>

              <div>
                <b>Sản phẩm:</b>
                <ul className="list-disc ml-5">
                  {orderDetail.items?.map((i) => (
                    <li key={i.product_id}>
                      {i.product_name} × {i.quantity}
                    </li>
                  ))}
                </ul>
              </div>
            </div>

            <div className="flex justify-end mt-6">
              <button
                onClick={() => setDetailOpen(false)}
                className="px-4 py-2 bg-gray-200 rounded-md"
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
