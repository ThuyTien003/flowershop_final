import axios from 'axios';
import dotenv from 'dotenv';
import pool from '../../config/db.config.js';
import Order from '../../models/order/order.model.js';

dotenv.config();

// Cấu hình GHN
const GHN_CONFIG = {
  token: process.env.GHN_TOKEN || '75a45ff3-cd40-11f0-b989-ea7e29c7fb39',
  shop_id: process.env.GHN_SHOP_ID || '198241',
  api_url: 'https://dev-online-gateway.ghn.vn/shiip/public-api/v2/shipping-order/create',
  from_district_id: 1450, // Quận 8
  from_ward_code: '20804', // Phường 4 
  service_type_id: 2, // Chuyển phát thường
  payment_type_id: 1 // Người gửi trả phí (vì tiền ship tính trong đơn luôn rồi nên shop trả)
};

// URL callback về website 5sao.ghn.dev
const CALLBACK_URL = process.env.GHN_WEBHOOK_CALLBACK_URL || 'https://5sao.ghn.dev';

export const createGHNOrder = async (orderData) => {
  try {
    const {
      order_id,
      to_name,
      to_phone,
      to_address,
      to_ward_code,
      to_district_id,
      to_province_id,
      weight = 1000,
      length = 20,
      width = 20,
      height = 10,
      cod_amount = 0,
      note = '',
      items = []
    } = orderData;

    console.log('=== Tạo đơn hàng GHN ===');
    console.log('Order ID:', order_id);

    if (!to_name || !to_phone || !to_address) {
      throw new Error('Thiếu thông tin bắt buộc: to_name, to_phone, to_address');
    }

    if (!to_ward_code || to_ward_code === '0' || !to_district_id || to_district_id === 0) {
      throw new Error('Thiếu thông tin địa chỉ: to_ward_code và to_district_id là bắt buộc');
    }

    const ghnData = {
      payment_type_id: GHN_CONFIG.payment_type_id,
      note: note || `Đơn hàng #${order_id}`,
      required_note: cod_amount > 0 ? 'CHOTHUHANG' : 'KHONGCHOXEMHANG',
      from_name: 'NHÀ HOA TƯƠI',
      from_phone: '0327458490',
      from_address: '180 Đ. Cao Lỗ, Phường 4, Quận 8, Hồ Chí Minh, Vietnam',
      from_ward_code: GHN_CONFIG.from_ward_code,
      from_district_id: GHN_CONFIG.from_district_id,
      from_province_id: 202,
      to_name: String(to_name).trim(),
      to_phone: String(to_phone).trim(),
      to_address: String(to_address).trim(),
      to_ward_code: String(to_ward_code).trim(),
      to_district_id: Number(to_district_id),
      to_province_id: Number(to_province_id || 202),
      weight: Number(weight) || 1000,
      length: Number(length) || 20,
      width: Number(width) || 20,
      height: Number(height) || 10,
      cod_amount: Number(cod_amount) || 0,
      service_type_id: GHN_CONFIG.service_type_id,
      service_id: null,
      client_order_code: String(order_id),
      items: items.length > 0 ? items : [{
        name: 'Hoa tươi',
        code: String(order_id),
        quantity: 1,
        price: 0,
        weight: Number(weight) || 1000
      }]
    };

    const response = await axios.post(GHN_CONFIG.api_url, ghnData, {
      headers: {
        'Content-Type': 'application/json',
        'Token': GHN_CONFIG.token,
        'ShopId': GHN_CONFIG.shop_id
      },
      timeout: 30000
    });

    if (response.data.code === 200 && response.data.data) {
      const ghnOrder = response.data.data;

      await pool.execute(
        'UPDATE orders SET note = CONCAT(IFNULL(note, ""), "\\nGHN Order Code: ", ?) WHERE order_id = ?',
        [ghnOrder.order_code, order_id]
      );

      console.log(`Đã tạo đơn hàng GHN thành công: ${ghnOrder.order_code}`);

      return {
        success: true,
        ghn_order_code: ghnOrder.order_code,
        order_id: order_id,
        total_fee: ghnOrder.total_fee,
        expected_delivery_time: ghnOrder.expected_delivery_time,
        data: ghnOrder
      };
    } else {
      throw new Error(response.data.message || 'Lỗi không xác định từ GHN');
    }

  } catch (error) {
    const ghnError = error.response?.data;

    //  GHN timeout / lỗi hệ thống
    if (ghnError?.code_message === 'SERVER_ERR_COMMON') {
      return {
        success: false,
        skipped: true,
        reason: 'GHN_SYSTEM_ERROR'
      };
    }

    console.error(' Lỗi khi tạo đơn hàng GHN:', ghnError || error.message);
    throw error;
  }

};

// tự động tạo đơn GHN
export const autoCreateGHNOrder = async (order, shippingAddress) => {
  try {
    const paymentMethod = String(order.payment_method || '').toUpperCase();

    const isCOD = paymentMethod === 'COD' || paymentMethod === '3' || order.payment_id === 3;

    if (!isCOD && order.payment_status !== 'paid') {
      console.log('⏳ Đơn online chưa paid, không tạo GHN');
      return null;
    }

    if (order.shipping_id !== 6) {
      return null;
    }

    const addressData = typeof shippingAddress === 'string'
      ? { address: shippingAddress }
      : shippingAddress;

    let to_ward_code = addressData.ward_code;
    let to_district_id = addressData.district_id;

    if (!to_ward_code || to_ward_code === '0' || !to_district_id || to_district_id === 0) {
      const addressLower = (addressData.address || addressData.full_address || '').toLowerCase();

      if (addressLower.includes('quận 1') || addressLower.includes('q1')) {
        to_district_id = 1442;
        to_ward_code = '20101';
      } else if (addressLower.includes('quận 3') || addressLower.includes('q3')) {
        to_district_id = 1444;
        to_ward_code = '20301';
      } else if (addressLower.includes('quận 5') || addressLower.includes('q5')) {
        to_district_id = 1447;
        to_ward_code = '20501';
      } else if (addressLower.includes('quận 7') || addressLower.includes('q7')) {
        to_district_id = 1449;
        to_ward_code = '20701';
      } else if (addressLower.includes('quận 8') || addressLower.includes('q8')) {
        to_district_id = 1450;
        to_ward_code = '20801';
      } else {
        to_district_id = 1442;
        to_ward_code = '20101';
        console.log(' Không tìm thấy quận trong địa chỉ, sử dụng mặc định: Quận 1');
      }
    }

    const orderData = {
      order_id: order.order_id,
      to_name: order.receiver_name || 'Khách hàng',
      to_phone: order.receiver_phone || '',
      to_address: addressData.address || addressData.full_address || '',
      to_ward_code: to_ward_code,
      to_district_id: to_district_id,
      to_province_id: 202,
      weight: 1000,
      cod_amount: isCOD ? order.total_amount : 0,

      note: order.note || `Đơn hàng #${order.order_id}`
    };

    return await createGHNOrder(orderData);

  } catch (error) {
    console.error(' Lỗi khi tự động tạo đơn hàng GHN:', error.message);
    return null;
  }
};

// Controller để tạo đơn hàng GHN từ order_id
export const createGHNOrderFromOrderId = async (req, res) => {
  try {
    
    const { order_id } = req.params;

    if (!order_id) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu order_id'
      });
    }

    const order = await Order.findById(order_id);

    if (!order) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy đơn hàng'
      });
    }

    if (order.payment_method !== 'COD' && order.payment_status !== 'paid') {
      return res.status(400).json({
        success: false,
        message: 'Đơn hàng chưa thanh toán, không thể tạo GHN'
      });
    }
    let shippingAddress = order.shipping_address;

    if (typeof shippingAddress === 'string') {
      try {
        shippingAddress = JSON.parse(shippingAddress);
      } catch {
        return res.status(400).json({
          success: false,
          message: 'Địa chỉ giao hàng không hợp lệ'
        });
      }
    }

    const orderData = {
      order_id: order.order_id,
      to_name: order.receiver_name || 'Khách hàng',
      to_phone: order.receiver_phone || '',
      to_address: shippingAddress.full_address || shippingAddress.address || '',
      to_ward_code: shippingAddress.ward_code,
      to_district_id: shippingAddress.district_id,
      to_province_id: 202,
      weight: 1000,
      cod_amount: isCOD ? order.total_amount : 0,

      note: order.note || `Đơn hàng #${order.order_id}`
    };

    const result = await createGHNOrder(orderData);

    res.json({
      success: true,
      message: 'Đã tạo đơn hàng GHN thành công',
      data: result
    });

  } catch (error) {
    console.error('Create GHN order error:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi tạo đơn hàng GHN',
      error: error.response?.data?.message || error.message
    });
  }
};

// WEBHOOK GHN 
// Xử lý webhook callback từ GHN

export const handleGHNWebhook = async (req, res) => {
  try {
    console.log('=== GHN Webhook Received ===');
    console.log('Body:', JSON.stringify(req.body, null, 2));

    const webhookData = req.body;
    const {
      order_code,
      order_id,
      status,
      payment_status
    } = webhookData;

    if (payment_status === 'paid' || status === 'delivered' || status === 'ready_to_pick' || status === 'picking') {
      let order = null;

      if (order_id) {
        order = await Order.findById(order_id);
      } else if (order_code) {
        const orderIdFromCode = parseInt(order_code);
        if (!isNaN(orderIdFromCode)) {
          order = await Order.findById(orderIdFromCode);
        }
        if (!order) {
          const [orders] = await pool.execute(
            `SELECT * FROM orders 
             WHERE note LIKE ? OR shipping_address LIKE ?
             ORDER BY order_id DESC LIMIT 1`,
            [`%${order_code}%`, `%${order_code}%`]
          );
          if (orders.length > 0) {
            order = await Order.findById(orders[0].order_id);
          }
        }
      }

      if (order) {
        if (status === 'picking') {
          await Order.updateStatus(order.order_id, 'shipping');
        }

        if (status === 'delivered') {
          await Order.updateStatus(order.order_id, 'delivered');
          console.log(` Đơn hàng ${order.order_id} đã được cập nhật: Đã giao hàng`);
        }

        try {
          await axios.post(`${CALLBACK_URL}/api/ghn/callback`, {
            success: true,
            order_id: order.order_id,
            order_code: order_code || null,
            status: status,
            payment_status: payment_status,
            message: 'Đơn hàng đã được cập nhật thành công',
            timestamp: new Date().toISOString()
          }, {
            timeout: 5000,
            headers: { 'Content-Type': 'application/json' }
          });
          console.log(` Đã gửi response về ${CALLBACK_URL}/api/ghn/callback`);
        } catch (callbackError) {
          console.error('Lỗi khi gửi callback về website:', callbackError.message);
        }
      }
    }

    res.status(200).json({
      code: 200,
      message: 'Webhook đã được xử lý thành công',
      data: { order_code: order_code, status: 'processed' }
    });

  } catch (error) {
    console.error(' Lỗi xử lý GHN webhook:', error);
    res.status(200).json({
      code: 500,
      message: 'Lỗi khi xử lý webhook',
      error: error.message
    });
  }
};

export const testGHNWebhook = async (req, res) => {
  try {
    const { order_id, order_code, payment_status, status } = req.body;

    if (!order_id && !order_code) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu order_id hoặc order_code'
      });
    }

    await handleGHNWebhook({
      body: {
        order_id,
        order_code,
        payment_status: payment_status || 'paid',
        status: status || 'delivered',
        cod_amount: 0,
        total_fee: 0
      }
    }, res);

  } catch (error) {
    console.error('Lỗi khi test webhook:', error);
    res.status(500).json({
      success: false,
      message: 'Lỗi khi test webhook',
      error: error.message
    });
  }
};
