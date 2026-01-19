import ProductHistory from "../../models/product/productHistory.model.js";

const productHistoryController = {
  async list(req, res) {
    try {
      const { page = 1, limit = 20, product_id, startDate, endDate } = req.query;

      console.log(" [ProductHistory Controller] Filters:", {
        product_id,
        startDate,
        endDate,
      });

      const result = await ProductHistory.listAll({
        page,
        limit,
        product_id: product_id ? Number(product_id) : undefined,
        startDate,
        endDate,
      });

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error(" [ProductHistory] List error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi lấy lịch sử sản phẩm",
        error: error.message,
      });
    }
  },

  async listByProduct(req, res) {
    try {
      const { product_id } = req.params;
      const { page = 1, limit = 20, startDate, endDate } = req.query;

      console.log("[ProductHistory ByProduct] Filters:", {
        product_id,
        startDate,
        endDate,
      });

      const result = await ProductHistory.listByProduct(product_id, {
        page,
        limit,
        startDate,
        endDate,
      });

      res.json({
        success: true,
        data: result.data,
        pagination: result.pagination,
      });
    } catch (error) {
      console.error("[ProductHistory] ListByProduct error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi lấy lịch sử sản phẩm",
        error: error.message,
      });
    }
  },
};

export default productHistoryController;
