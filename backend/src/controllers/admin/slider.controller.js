import Slider from "../../models/admin/slider.model.js";

const sliderController = {
  async listPublicActive(req, res) {
    try {
      const { limit = 10 } = req.query;
      const result = await Slider.list({
        page: 1,
        limit,
        activeOnly: true,
      });
      res.json({ success: true, data: result.data });
    } catch (error) {
      console.error("[SliderController] lỗi listPublicActive:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi lấy danh sách slider hoạt động.",
        error: error.message,
      });
    }
  },

  async list(req, res) {
    try {
      const { page = 1, limit = 20, activeOnly } = req.query;
      const result = await Slider.list({
        page,
        limit,
        activeOnly: String(activeOnly) === "1",
      });
      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("[SliderController] lỗi list error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi lấy danh sách slider.",
        error: error.message,
      });
    }
  },

  async create(req, res) {
    try {
      const { title, image_url, link_url, is_active } = req.body;
      if (!image_url)
        return res
          .status(400)
          .json({ success: false, message: "Thiếu trường image_url." });

      const slider = await Slider.create({
        title,
        image_url,
        link_url,
        is_active,
      });

      res.status(201).json({
        success: true,
        message: "Tạo slider thành công.",
        data: slider,
      });
    } catch (error) {
      console.error("[SliderController] lỗi create error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tạo slider.",
        error: error.message,
      });
    }
  },

  async detail(req, res) {
    try {
      const { id } = req.params;
      const slider = await Slider.findById(id);
      if (!slider) {
        return res.status(404).json({
          success: false,
          message: "Không tìm thấy slider.",
        });
      }
      res.json({ success: true, data: slider });
    } catch (error) {
      res.status(500).json({ success: false, message: "Lỗi server" });
    }
  },

  async update(req, res) {
    try {
      const { id } = req.params;
      // const updated = await Slider.update(id, req.body || {});
      const { title, image_url, link_url, is_active } = req.body;

      const updated = await Slider.update(id, {
        title,
        image_url,
        link_url,
        is_active,
      });

      if (!updated)
        return res
          .status(404)
          .json({ success: false, message: "Không tìm thấy slider." });

      res.json({
        success: true,
        message: "Cập nhật slider thành công.",
        data: updated,
      });
    } catch (error) {
      console.error(" [SliderController] lỗi update error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi cập nhật slider.",
        error: error.message,
      });
    }
  },

  async remove(req, res) {
    try {
      const { id } = req.params;
      const ok = await Slider.remove(id);
      if (!ok)
        return res
          .status(404)
          .json({ success: false, message: "Không tìm thấy slider để xóa." });

      res.json({ success: true, message: "Đã xóa slider." });
    } catch (error) {
      console.error("[SliderController] lỗi remove error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi xóa slider.",
        error: error.message,
      });
    }
  },

  async toggleActive(req, res) {
    const { id } = req.params;
    const slider = await Slider.findById(id);
    if (!slider) {
      return res.status(404).json({ success: false, message: "Không tìm thấy slider." });
    }

    const updated = await Slider.update(id, {
      is_active: slider.is_active ? 0 : 1,
    });

    res.json({
      success: true,
      message: "Đã đổi trạng thái slider.",
      data: updated,
    });
  }

};

export default sliderController;
