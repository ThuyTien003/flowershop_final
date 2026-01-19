import Order from "../../models/order/order.model.js";
import Cart from "../../models/admin/cart.model.js";
import Shipping from "../../models/order/shipping.model.js";
import Payment from "../../models/order/payment.model.js";
import Coupon from "../../models/order/coupon.model.js";
import { autoCreateGHNOrder } from "./ghn.controller.js";
import AdminLog from "../../models/admin/adminLog.model.js";


const orderController = {
  async applyCoupon(req, res) {
    try {
      const { code, order_total } = req.body;
      if (!code || !order_total) {
        return res.status(400).json({ message: "Thiếu mã hoặc tổng đơn hàng" });
      }

      const result = await Coupon.validateCoupon(code, Number(order_total));

      if (!result.valid) {
        return res.status(400).json({ success: false, message: result.message });
      }

      res.json({
        success: true,
        data: {
          coupon_id: result.coupon.coupon_id,
          code: result.coupon.code,
          discount_amount: result.discount_amount,
          discount_type: result.coupon.discount_type,
          message: `Áp dụng mã ${result.coupon.code} thành công!`,
        },
      });
    } catch (error) {
      console.error("[ApplyCoupon] error:", error);
      res.status(500).json({ message: "Lỗi khi kiểm tra mã giảm giá" });
    }
  },

  async createOrder(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId) {
        return res
          .status(401)
          .json({ message: "Vui lòng đăng nhập để đặt hàng" });
      }

      const {
        shipping_address,
        shipping_id,
        payment_id,
        note,
        cart_id,
        coupon_code,
        receiver_name,
        receiver_phone
      } = req.body;

      const addressData = typeof shipping_address === 'string'
        ? {
          address: shipping_address,
          full_address: shipping_address,
          district_id: 0,
          ward_code: '0'
        }
        : {
          ...shipping_address,
          district_id: shipping_address.district_id || 0,
          ward_code: shipping_address.ward_code || '0'
        };

      if (!addressData?.address) {
        return res.status(400).json({
          message: "Địa chỉ giao hàng là bắt buộc",
        });
      }

      if (!payment_id) {
        return res.status(400).json({
          message: "Vui lòng chọn phương thức thanh toán",
        });
      }

      const finalShippingId = shipping_id || 6;


      let cartItems = [];

      //  MUA NGAY (frontend gửi thẳng items)
      if (req.body.items && req.body.items.length > 0) {
        cartItems = req.body.items.map(item => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: item.unit_price
        }));
      }

      // ĐẶT HÀNG TỪ GIỎ
      else {
        const cart = cart_id
          ? { cart_id }
          : await Cart.getOrCreateCart(userId);
        console.log("đây nè:", cart);
        cartItems = await Cart.getCartItems(cart.cart_id);
      }

      if (!cartItems.length) {
        return res.status(400).json({ message: "Giỏ hàng trống" });
      }

      // Tính tổng tiền
      const subtotal = cartItems.reduce(
        (sum, item) => sum + item.quantity * item.unit_price,
        0
      );

      let shippingFee = 0;
      try {
        console.log(' Đang tính phí vận chuyển với thông tin:', {
          shippingId: finalShippingId,
          addressData
        });

        const shippingCost = await Shipping.calculateShippingCost(finalShippingId, {
          address: addressData.address,
          district_id: addressData.district_id,
          ward_code: addressData.ward_code
        });

        shippingFee = Number(shippingCost?.cost || 0);
        console.log(` Phí vận chuyển: ${shippingFee} VND`);
      } catch (err) {
        console.error("[createOrder] Lỗi khi tính phí vận chuyển:", err);
        console.warn("Sử dụng phí vận chuyển mặc định (0 VND)");
        shippingFee = 0; // fallback an toàn
      }

      // Xử lý mã giảm giá
      let discountAmount = 0;
      let couponId = null;
      if (coupon_code) {
        const validation = await Coupon.validateCoupon(
          coupon_code,
          subtotal + shippingFee
        );
        if (validation.valid) {
          discountAmount = Number(validation.discount_amount);
          couponId = validation.coupon.coupon_id;
        }
      }

      const totalAmount = subtotal + shippingFee - discountAmount;

      // tạo đơn hàng
      const orderData = {
        userId,
        receiver_name,
        receiver_phone,
        totalAmount,
        shippingAddress: shipping_address,
        shippingId: finalShippingId,
        shippingFee,
        paymentId: payment_id,
        note,
        couponId,
        discountAmount,
        items: cartItems.map((item) => ({
          product_id: item.product_id,
          quantity: item.quantity,
          unit_price: Number(item.unit_price),
        })),
      };

      const order = await Order.create(orderData);
      await AdminLog.create({
        admin_id: userId, 
        action: 'create',
        table_name: 'orders',
        record_id: order.order_id,
      });

      if (couponId) {
        await Coupon.applyCoupon({
          coupon_id: couponId,
          user_id: userId,
          order_id: order.order_id
        });
      }

      const paymentResult = await Payment.processPayment(payment_id, {
        order_id: order.order_id,
        total_amount: totalAmount,
        user_id: userId,
      });

      const cart = cart_id
        ? { cart_id }
        : await Cart.getOrCreateCart(userId);
      for (const item of cartItems) {
        await Cart.removeItem(cart.cart_id, item.product_id);
      }

      let ghnOrderResult = null;

      if (finalShippingId === 6) {
        autoCreateGHNOrder(order, addressData)
          .then(res => {
            if (res) {
              console.log('GHN order created:', res.ghn_order_code);
            }
          })
          .catch(err => {
            console.warn('GHN tạm lỗi, sẽ tạo lại sau:', err.message);
          });
      }

      res.status(201).json({
        success: true,
        message: "Đặt hàng thành công",
        data: {
          order,
          payment: paymentResult,
          ghn_order: ghnOrderResult || null,
        },
      });
    } catch (error) {
      console.error("Create order error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi tạo đơn hàng",
        error: error.message,
      });
    }
  },

  async getUserOrders(req, res) {
    try {
      const userId = req.user?.id;
      if (!userId)
        return res.status(401).json({ message: "Vui lòng đăng nhập" });

      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const orders = await Order.findByUserId(userId, page, limit);

      res.json({
        success: true,
        data: orders,
        pagination: {
          page,
          limit,
          total: orders.length,
        },
      });
    } catch (error) {
      console.error("Get user orders error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi lấy danh sách đơn hàng",
        error: error.message,
      });
    }
  },

  async getOrderDetail(req, res) {
    try {
      const { order_id } = req.params;
      const userId = req.user?.id;
      const order = await Order.findById(order_id);

      if (!order)
        return res.status(404).json({ message: "Đơn hàng không tồn tại" });
      if (req.user?.role !== "admin" && order.user_id !== userId) {
        return res
          .status(403)
          .json({ message: "Không có quyền truy cập đơn hàng này" });
      }

      // Trả về cả phí ship GHN
      res.json({
        success: true,
        data: {
          ...order,
          shipping: {
            ...order.shipping_address ? { address: order.shipping_address } : {},
            calculated_cost: order.shipping_fee || 0
          }
        }
      });
    } catch (error) {
      console.error("Get order detail error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi lấy chi tiết đơn hàng",
        error: error.message,
      });
    }
  },

  async cancelOrder(req, res) {
    try {
      const { order_id } = req.params;
      const { reason } = req.body;
      const userId = req.user?.id;
      const order = await Order.findById(order_id);

      if (!order)
        return res.status(404).json({ message: "Đơn hàng không tồn tại" });
      if (req.user?.role !== "admin" && order.user_id !== userId) {
        return res
          .status(403)
          .json({ message: "Không có quyền hủy đơn hàng này" });
      }
      if (!["pending", "processing"].includes(order.status)) {
        return res.status(400).json({
          message: "Không thể hủy đơn hàng ở trạng thái hiện tại",
        });
      }

      const cancelledOrder = await Order.cancel(order_id, reason);
      await AdminLog.create({
        admin_id: req.user.id,
        action: 'delete',
        table_name: 'orders',
        record_id: order_id,
      });
      res.json({
        success: true,
        message: "Đã hủy đơn hàng thành công",
        data: cancelledOrder,
      });
    } catch (error) {
      console.error("Cancel order error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi hủy đơn hàng",
        error: error.message,
      });
    }
  },

  async updateOrderStatus(req, res) {
    try {
      const { order_id } = req.params;
      const { status } = req.body;

      if (req.user?.role !== "admin") {
        return res
          .status(403)
          .json({ message: "Chỉ admin mới có thể cập nhật trạng thái" });
      }

      const validStatuses = [
        "pending",
        "processing",
        "shipped",
        "delivered",
        "cancelled",
      ];
      if (!validStatuses.includes(status)) {
        return res.status(400).json({
          message: "Trạng thái không hợp lệ",
          valid_statuses: validStatuses,
        });
      }

      const order = await Order.updateStatus(order_id, status);
      await AdminLog.create({
        admin_id: req.user.id,
        action: 'update',
        table_name: 'orders',
        record_id: order_id,
      });
      if (!order)
        return res.status(404).json({ message: "Đơn hàng không tồn tại" });

      res.json({
        success: true,
        message: "Đã cập nhật trạng thái đơn hàng",
        data: order,
      });
    } catch (error) {
      console.error("Update order status error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi cập nhật trạng thái đơn hàng",
        error: error.message,
      });
    }
  },

  async updatePaymentStatus(req, res) {
    try {
      const { order_id } = req.params;
      const { payment_status } = req.body;

      if (req.user?.role !== "admin") {
        return res.status(403).json({ message: "Chỉ admin mới có thể cập nhật thanh toán" });
      }

      const validPaymentStatuses = ["unpaid", "paid", "refunded"];
      if (!validPaymentStatuses.includes(payment_status)) {
        return res.status(400).json({
          message: "Trạng thái thanh toán không hợp lệ",
          valid_statuses: validPaymentStatuses,
        });
      }

      const order = await Order.updatePaymentStatus(order_id, payment_status);
      await AdminLog.create({
        admin_id: req.user.id,
        action: 'update',
        table_name: 'orders',
        record_id: order_id,
      });
      if (!order)
        return res.status(404).json({ message: "Đơn hàng không tồn tại" });

      res.json({
        success: true,
        message: "Đã cập nhật trạng thái thanh toán",
        data: order,
      });
    } catch (error) {
      console.error("Update payment status error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi cập nhật trạng thái thanh toán",
        error: error.message,
      });
    }
  },

  async getAllOrders(req, res) {
    try {
      if (req.user?.role !== "admin")
        return res
          .status(403)
          .json({ message: "Chỉ admin mới có thể xem tất cả đơn hàng" });

      const page = parseInt(req.query.page) || 1;
      const limit = parseInt(req.query.limit) || 10;
      const status = req.query.status;

      const result = await Order.findAll(page, limit, status);

      res.json({
        success: true,
        data: result.data,
        pagination: {
          page: result.page,
          limit: result.limit,
          total: result.total,
          totalPages: result.totalPages,
        },
      });
    } catch (error) {
      console.error("Get all orders error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi lấy danh sách đơn hàng",
        error: error.message,
      });
    }
  },


  async getOrderStatistics(req, res) {
    try {
      if (req.user?.role !== "admin")
        return res.status(403).json({ message: "Chỉ admin mới có thể xem" });

      const { start_date, end_date } = req.query;
      const statistics = await Order.getStatistics(start_date, end_date);
      res.json({ success: true, data: statistics });
    } catch (error) {
      console.error("Get order statistics error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi lấy thống kê đơn hàng",
        error: error.message,
      });
    }
  },

  async getMonthlyRevenue(req, res) {
    try {
      if (req.user?.role !== "admin")
        return res.status(403).json({ message: "Chỉ admin mới có thể xem" });
      const year = parseInt(req.query.year) || new Date().getFullYear();
      const revenue = await Order.getMonthlyRevenue(year);
      res.json({ success: true, data: revenue });
    } catch (error) {
      console.error("Get monthly revenue error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi lấy doanh thu theo tháng",
        error: error.message,
      });
    }
  },

  async getTopSellingProducts(req, res) {
    try {
      if (req.user?.role !== "admin")
        return res
          .status(403)
          .json({ message: "Chỉ admin mới có thể xem thống kê sản phẩm" });

      const limit = parseInt(req.query.limit) || 10;
      const products = await Order.getTopSellingProducts(limit);
      res.json({ success: true, data: products });
    } catch (error) {
      console.error("Get top selling products error:", error);
      res.status(500).json({
        success: false,
        message: "Lỗi khi lấy sản phẩm bán chạy",
        error: error.message,
      });
    }
  },
};

export default orderController;