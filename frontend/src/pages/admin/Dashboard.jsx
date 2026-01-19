import { useCallback, useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminCard from "@/components/admin/AdminCard";
import {
  getOrderStatsSummary,
  listAllOrders,
  fetchProducts,
  listAdminUsers,
} from "@/services/api";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  PieChart,
  Pie,
  Cell,
  Legend,
} from "recharts";

const STOCK_COLORS = ["#16a34a", "#dc2626"];


export default function Dashboard() {
  const navigate = useNavigate();
  const [loading, setLoading] = useState(false);
  const [metrics, setMetrics] = useState({
    orders_total: 0,
    orders_processing: 0,
    orders_completed: 0,
    orders_cancelled: 0,
  });
  const [stock, setStock] = useState({
    inStock: 0,
    outOfStock: 0,
    totalProducts: 0,
  });
  const [customers, setCustomers] = useState({ total: 0, newIn30Days: 0 });
  const [revenueTotal, setRevenueTotal] = useState(0);
  const [chartData, setChartData] = useState([]);

  const formatCurrency = (n) =>
    new Intl.NumberFormat("vi-VN", {
      style: "currency",
      currency: "VND",
    }).format(Number(n || 0));

  const loadOrderMetrics = useCallback(async () => {
    try {
      const res = await getOrderStatsSummary();
      const data = res?.data?.data || res?.data || {};
      const total = Number(data.total_orders ?? data.total ?? 0);
      const processing =
        Number(data.pending_orders ?? 0) +
        Number(data.processing_orders ?? 0) +
        Number(data.shipped_orders ?? 0);
      const completed = Number(
        data.delivered_orders ?? data.completed_orders ?? 0
      );
      const cancelled = Number(data.cancelled_orders ?? 0);
      setMetrics({
        orders_total: total,
        orders_processing: processing,
        orders_completed: completed,
        orders_cancelled: cancelled,
      });
    } catch {
      try {
        const resAll = await listAllOrders({ page: 1, limit: 100 });
        const list = resAll?.data?.data || [];
        const total = list.length;
        const processing = list.filter((o) =>
          ["processing", "pending", "confirmed", "shipped"].includes(
            String(o.status || "").toLowerCase()
          )
        ).length;
        const completed = list.filter((o) =>
          ["completed", "delivered", "success"].includes(
            String(o.status || "").toLowerCase()
          )
        ).length;
        const cancelled = list.filter((o) =>
          ["cancelled", "canceled"].includes(
            String(o.status || "").toLowerCase()
          )
        ).length;
        setMetrics({
          orders_total: total,
          orders_processing: processing,
          orders_completed: completed,
          orders_cancelled: cancelled,
        });
      } catch {
        console.warn("Không thể tải dữ liệu đơn hàng.");
      }
    }
  }, []);

  const loadStock = useCallback(async () => {
    try {
      const res = await fetchProducts({ page: 1, limit: 500 });
      const items = res?.data?.data || [];
      const inStock = items.filter((p) => Number(p.stock_quantity || 0) > 0)
        .length;
      const outOfStock = items.length - inStock;
      setStock({ inStock, outOfStock, totalProducts: items.length });
    } catch {
      setStock({ inStock: 0, outOfStock: 0, totalProducts: 0 });
    }
  }, []);

  const loadCustomers = useCallback(async () => {
    try {
      const res = await listAdminUsers({ page: 1, limit: 1000 });
      const items = res?.data?.data || [];
      const total = items.length;
      const now = new Date();
      const days30Ago = new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
      const newInRange = items.filter((u) => {
        const created = new Date(u.created_at);
        return created >= days30Ago && created <= now;
      }).length;
      setCustomers({ total, newIn30Days: newInRange });
    } catch {
      setCustomers({ total: 0, newIn30Days: 0 });
    }
  }, []);

  const loadRevenue = useCallback(async () => {
  const resAll = await listAllOrders({ page: 1, limit: 1000 });
  const list = resAll?.data?.data || [];

  const ok = ["completed", "delivered", "success"];
  const filtered = list.filter((o) =>
    ok.includes(String(o.status || "").toLowerCase())
  );

  const map = {};
  filtered.forEach((o) => {
    const d = new Date(o.created_at);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    map[key] = (map[key] || 0) + Number(o.total_amount || o.total || 0);
  });

    const result = Object.keys(map)
      .sort() 
      .map((key) => ({
        month: key, 
        revenue: map[key],
      }));

    setChartData(result);
    setRevenueTotal(result.reduce((s, r) => s + r.revenue, 0));
  }, []);


  const loadAll = useCallback(async () => {
    setLoading(true);
    await Promise.all([
      loadOrderMetrics(),
      loadStock(),
      loadCustomers(),
      loadRevenue(),
    ]);
    setLoading(false);
  }, [loadOrderMetrics, loadStock, loadCustomers, loadRevenue]);

  useEffect(() => {
    loadAll();
  }, [loadAll]);


  function RevenueChart({ data }) {
  if (!data.length) {
    return (
      <div className="text-gray-500 text-sm text-center py-6">
        Không có dữ liệu hiển thị
      </div>
    );
  }

  return (
    <div className="w-full h-[300px]">
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data}>
          <CartesianGrid strokeDasharray="3 3" />
          
          <XAxis
            dataKey="month"
            tickFormatter={(v) => {
              const [, m] = v.split("-");
              return `Th${Number(m)}`;
            }}
          />

          <YAxis
            width={80}
            tickFormatter={(v) => `${(v / 1_000_000).toFixed(1)} tr`}
          />

          <Tooltip
            formatter={(value) =>
              new Intl.NumberFormat("vi-VN", {
                style: "currency",
                currency: "VND",
              }).format(value)
            }
            labelFormatter={(label) => {
              const [, m] = label.split("-");
              return `Tháng ${Number(m)}`;
            }}
          />

          <Line
            type="monotone"
            dataKey="revenue"
            stroke="#2563eb"
            strokeWidth={3}
            dot={{ r: 5 }}
            activeDot={{ r: 7 }}
          />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}

const stockChartData = [
  { name: "Còn hàng", value: stock.inStock },
  { name: "Hết hàng", value: stock.outOfStock },
];


  return (
    <div className="p-4 space-y-6">
      <AdminHeader
        title="Bảng điều khiển quản trị"
        subtitle="Tổng quan doanh thu, đơn hàng, kho và khách hàng mới"
      />

      {loading ? (
        <div className="flex justify-center items-center py-10">
          <div className="w-10 h-10 border-4 border-blue-500 border-t-transparent rounded-full animate-spin"></div>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
            <AdminCard onClick={() => navigate("/admin/orders")}>
              <div className="text-gray-500 text-sm">Tổng số đơn hàng</div>
              <div className="text-2xl font-bold">{metrics.orders_total}</div>
            </AdminCard>
            <AdminCard
              onClick={() =>
                navigate("/admin/orders?statuses=pending,processing,shipped")
              }
            >
              <div className="text-gray-500 text-sm">Đơn đang xử lý</div>
              <div className="text-2xl font-bold">{metrics.orders_processing}</div>
            </AdminCard>
            <AdminCard
              onClick={() =>
                navigate("/admin/orders?statuses=delivered,completed,success")
              }
            >
              <div className="text-gray-500 text-sm">Đơn đã hoàn thành</div>
              <div className="text-2xl font-bold">{metrics.orders_completed}</div>
            </AdminCard>
            <AdminCard onClick={() => navigate("/admin/orders?status=cancelled")}>
              <div className="text-gray-500 text-sm">Đơn đã hủy</div>
              <div className="text-2xl font-bold">{metrics.orders_cancelled}</div>
            </AdminCard>
            <AdminCard>
              <div className="text-gray-500 text-sm">
                Khách hàng mới (30 ngày)
              </div>
              <div className="text-2xl font-bold">{customers.newIn30Days}</div>
            </AdminCard>
          </div>

          <AdminCard title="Tổng doanh thu">
            <div className="flex items-center gap-4 px-4">
              <span className="text-gray-500 text-sm">Tổng:</span>
              <span className="font-bold text-2xl">
                {formatCurrency(revenueTotal)}
              </span>
            </div>
            <div className="mt-6">
              <RevenueChart data={chartData} />
            </div>
          </AdminCard>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <AdminCard title="Tồn kho sản phẩm">
              <div className="flex flex-wrap items-center gap-6">
                <StockDonutChart data={stockChartData} />

                <div className="space-y-2">
                  <Badge color="#16a34a" label="Còn hàng" value={stock.inStock} />
                  <Badge color="#dc2626" label="Hết hàng" value={stock.outOfStock} />
                  <Badge
                    color="#1f2937"
                    label="Tổng sản phẩm"
                    value={stock.totalProducts}
                  />
                </div>
              </div>
            </AdminCard>

            <AdminCard title="Khách hàng">
              <div className="flex flex-wrap items-center gap-4">
                <Badge color="#0f52ba" label="Tổng KH" value={customers.total} />
                <Badge
                  color="#0f3524"
                  label="Mới 30 ngày"
                  value={customers.newIn30Days}
                />
              </div>
            </AdminCard>
          </div>
        </>
      )}
    </div>
  );
}

function Badge({ color, label, value }) {
  return (
    <div className="flex items-center gap-2 border rounded-full px-3 py-1 bg-white">
      <span
        className="w-2.5 h-2.5 rounded-full"
        style={{ background: color }}
      ></span>
      <span className="text-gray-600 text-sm">{label}</span>
      <span className="font-bold text-sm">{value}</span>
    </div>
  );
}

function StockDonutChart({ data }) {
  if (!data?.length) return null;

  return (
    <div className="w-[140px] h-[140px] shrink-0">
      <ResponsiveContainer width="100%" aspect={1}>
        <PieChart>
          <Pie
            data={data}
            dataKey="value"
            nameKey="name"
            innerRadius={35}
            outerRadius={50}
            paddingAngle={4}
            legendType="none"   
          >
            {data.map((_, i) => (
              <Cell
                key={i}
                fill={STOCK_COLORS[i % STOCK_COLORS.length]}
              />
            ))}
          </Pie>

          <Tooltip formatter={(v) => `${v} sản phẩm`} />
        </PieChart>
      </ResponsiveContainer>
    </div>
  );
}



