import { useEffect, useState, useCallback } from "react";
import { listSliders, createSlider, updateSlider, deleteSlider } from "@/services/api";
import AdminHeader from "@/components/admin/AdminHeader";
import AdminCard from "@/components/admin/AdminCard";
import AdminTable from "@/components/admin/AdminTable";
import toast from "react-hot-toast";

export default function Sliders() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    title: "",
    image_url: "",
    link_url: "",
    is_active: 1,
    sort_order: 0,
  });

  const load = useCallback(async () => {
    try {
      setLoading(true);
      const res = await listSliders({ limit: 100 });
      const normalized = (res.data?.data || []).map((s) => ({
        ...s,
        id: s.slider_id,
      }));
      setItems(normalized);
    } catch (e) {
      console.error(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const onSubmit = async (e) => {
    e.preventDefault();
    try {
      await createSlider(form);
      setForm({
        title: "",
        image_url: "",
        link_url: "",
        is_active: 1,
        sort_order: 0,
      });
      await load();
      toast.success("Đã thêm slider mới!");
    } catch (e) {
      toast.error(e?.response?.data?.message || "Tạo slider thất bại");
    }
  };

  const onToggleActive = async (id, current) => {
    try {
      await updateSlider(id, { is_active: current ? 0 : 1 });
      await load();
    } catch (e) {
      console.error(e);
    }
  };

  const onDelete = async (id) => {
    if (!confirm("Xóa slider này?")) return;
    try {
      await deleteSlider(id);
      await load();
    } catch (e) {
      console.error(e);
    }
  };

  const columns = [
    {
      title: "Ảnh",
      render: (s) => (
        <img
          className="w-32 h-20 object-cover rounded-lg border border-gray-200"
          src={s.image_url}
          alt={s.title || "slider"}
        />
      ),
      style: { width: 140 },
    },
    { title: "Tiêu đề", dataIndex: "title" },
    {
      title: "Link",
      render: (s) => (
        <a
          href={s.link_url}
          target="_blank"
          rel="noreferrer"
          className="text-green-700 underline break-words"
        >
          {s.link_url || ""}
        </a>
      ),
    },
    {
      title: "Trạng thái",
      render: (s) => (
        <span
          className={`font-semibold ${
            s.is_active ? "text-green-700" : "text-red-600"
          }`}
        >
          {s.is_active ? "Hoạt động" : "Tắt"}
        </span>
      ),
      style: { width: 120 },
    },
    {
      title: "Thao tác",
      render: (s) => (
        <div className="flex flex-wrap gap-2">
          <button
            className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-gray-100 text-gray-800 border border-gray-300 hover:bg-gray-200"
            onClick={() => onToggleActive(s.id, s.is_active)}
          >
            {s.is_active ? "Tắt" : "Bật"}
          </button>
          <button className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-red-600 text-white hover:bg-red-700" onClick={() => onDelete(s.id)}>
            Xóa
          </button>
        </div>
      ),
      style: { width: 160 },
    },
  ];

  return (
    <div className="overflow-hidden">
      <AdminHeader
        title="Quản lý Sliders"
        subtitle="Thêm / bật tắt / xóa banner hiển thị trên trang chủ"
      />

      <AdminCard title="Thêm Slider">
        <form onSubmit={onSubmit} className="grid gap-3">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              placeholder="Tiêu đề (tuỳ chọn)"
            />
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              value={form.image_url}
              onChange={(e) => setForm({ ...form, image_url: e.target.value })}
              placeholder="Image URL (bắt buộc)"
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-2">
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              value={form.link_url}
              onChange={(e) => setForm({ ...form, link_url: e.target.value })}
              placeholder="Link URL (tuỳ chọn)"
            />
            <input
              className="border border-gray-300 rounded-md px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-brand"
              type="number"
              value={form.sort_order}
              onChange={(e) =>
                setForm({ ...form, sort_order: Number(e.target.value) })
              }
              placeholder="Thứ tự hiển thị"
            />
          </div>

          <label className="flex items-center gap-2">
            <input
              type="checkbox"
              checked={!!form.is_active}
              onChange={(e) =>
                setForm({ ...form, is_active: e.target.checked ? 1 : 0 })
              }
            />{" "}
            Hiển thị slider này
          </label>

          <div>
            <button type="submit" className="px-3 py-2 rounded-md text-sm font-semibold inline-flex items-center justify-center transition-colors duration-200 bg-brand text-white hover:bg-brand-dark">
               Thêm Slider
            </button>
          </div>
        </form>
      </AdminCard>

      <AdminCard title="Danh sách Sliders">
        {loading ? (
          <div className="flex justify-center py-10">
            <div className="inline-block w-5 h-5 border-2 rounded-full animate-spin border-brand border-t-transparent"></div>
          </div>
        ) : (
          <div className="overflow-x-auto w-full">
            <AdminTable
              columns={columns}
              data={items}
              emptyText="Chưa có slider nào."
            />
          </div>
        )}
      </AdminCard>
    </div>
  );
}

