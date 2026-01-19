import { dateFormat } from 'vnpay';
import pool from '../../config/db.config.js';
import qs from 'qs';
import crypto from 'crypto';

const Payment = {
  async findAll() {
    const [rows] = await pool.execute(
      'SELECT * FROM payment_methods WHERE is_active = 1 ORDER BY payment_id ASC'
    );
    return rows;
  },

  async findById(paymentId) {
    const [rows] = await pool.execute(
      'SELECT * FROM payment_methods WHERE payment_id = ?',
      [paymentId]
    );
    return rows[0];
  },

  async create({ name, description }) {
    const [result] = await pool.execute(
      'INSERT INTO payment_methods (name, description) VALUES (?, ?)',
      [name, description]
    );
    return this.findById(result.insertId);
  },

  async update(paymentId, updateData) {
    const current = await this.findById(paymentId);
    if (!current) {
      return null;
    }

    const updates = [];
    const values = [];

    if (updateData.name !== undefined) {
      updates.push('name = ?');
      values.push(updateData.name);
    }
    if (updateData.display_name !== undefined) {
      updates.push('name = ?');
      values.push(updateData.display_name);
    }
    if (updateData.description !== undefined) {
      updates.push('description = ?');
      values.push(updateData.description);
    }
    if (updateData.is_active !== undefined) {
      updates.push('is_active = ?');
      values.push(updateData.is_active);
    }

    if (updates.length === 0) return current;

    values.push(paymentId);

    await pool.execute(
      `UPDATE payment_methods SET ${updates.join(', ')} WHERE payment_id = ?`,
      values
    );

    return this.findById(paymentId);
  },

  async delete(paymentId) {
    const [result] = await pool.execute(
      'DELETE FROM payment_methods WHERE payment_id = ?',
      [paymentId]
    );
    return result.affectedRows > 0;
  },

  async toggleStatus(paymentId) {
    await pool.execute(
      'UPDATE payment_methods SET is_active = NOT is_active WHERE payment_id = ?',
      [paymentId]
    );
    return this.findById(paymentId);
  },

  // Xử lý thanh toán 
  async processPayment(paymentId, orderData) {
    const payment = await this.findById(paymentId);
    if (!payment) {
      throw new Error('Phương thức thanh toán không tồn tại');
    }

    switch (payment.name.toLowerCase()) {
      case 'cod':
      case 'thanh toán khi nhận hàng':
        return {
          status: 'pending',
          message: 'Đơn hàng sẽ được thanh toán khi nhận hàng',
          transaction_id: null
        };

      case 'bank':
      case 'chuyển khoản ngân hàng':
        return {
          status: 'pending',
          message: 'Vui lòng chuyển khoản theo thông tin được cung cấp',
          transaction_id: this.generateTransactionId(),
        };

      case 'vnpay':
        return {
          status: 'redirect',
          message: 'Chuyển hướng đến VNPay để thanh toán',
          payment_url: this.generateVNPayUrl(orderData),
          transaction_id: this.generateTransactionId()
        };

      default:
        // return {
        //   status: 'pending',
        //   message: 'Đơn hàng đang chờ xử lý thanh toán',
        //   transaction_id: this.generateTransactionId()
        // };
        throw new Error(`Payment method không hỗ trợ: ${payment.name}`);
    }
  },

  // Tạo transaction ID
  generateTransactionId() {
    return 'TXN' + Date.now() + Math.random().toString(36).substr(2, 9).toUpperCase();
  },

  // Tạo URL thanh toán VNPay (mô phỏng)
 generateVNPayUrl(orderData) {
  console.log("generateVNPayUrl orderData: ", orderData);
  const tmnCode = process.env.VNP_TMN_CODE;
  const secretKey = process.env.VNP_HASH_SECRET.trim();
  const vnpUrl = process.env.VNP_URL;
  const returnUrl = process.env.VNP_RETURN_URL;

  // FE gửi total_amount (không phải amount)
  const amount = Math.round(Number(orderData.total_amount) * 100);

  // Lấy đúng order_id FE gửi (dưới dạng string theo khuyến nghị của VNPay)
  const orderId = String(orderData.order_id);

  const date = new Date();
  const createDate = this.formatDate(date);
  const expireDate = this.formatDate(new Date(date.getTime() + 15 * 60 * 1000));

  const ipAddr = "127.0.0.1";

  const params = {
    vnp_Version: "2.1.0",
    vnp_Command: "pay",
    vnp_TmnCode: tmnCode,
    vnp_Locale: "vn",
    vnp_CurrCode: "VND",
    vnp_TxnRef: orderId,
    vnp_OrderInfo: `Thanh toan don hang ${orderId}`,
    vnp_OrderType: "billpayment",
    vnp_Amount: amount,
    vnp_ReturnUrl: returnUrl,
    vnp_IpAddr: ipAddr,
    vnp_CreateDate: createDate,
    vnp_ExpireDate: expireDate,
  };

  // Sort keys
  const sorted = Object.keys(params)
    .sort()
    .reduce((r, k) => {
      r[k] = params[k];
      return r;
    }, {});

  const toSign = Object.keys(sorted).reduce((acc, k) => {
    acc[k] = encodeURIComponent(sorted[k]).replace(/%20/g, "+");
    return acc;
  }, {});
  const signData = qs.stringify(toSign, { encode: false });
  console.log("Sign Data: ", signData);
  const hmac = crypto.createHmac("sha512", secretKey);
  const signed = hmac.update(signData).digest("hex");
  const signedUpper = signed.toUpperCase();
  console.log("VNP_SECURE_HASH: ", signedUpper);

  const toSend = { ...toSign };
  toSend["vnp_SecureHashType"] = "HmacSHA512";
  toSend["vnp_SecureHash"] = signedUpper;

  return `${vnpUrl}?${qs.stringify(toSend, { encode: false })}`;
},


formatDate(date) {
  const d = new Date(date);
  const y = d.getFullYear();
  const m = ("0" + (d.getMonth() + 1)).slice(-2);
  const da = ("0" + d.getDate()).slice(-2);
  const h = ("0" + d.getHours()).slice(-2);
  const mi = ("0" + d.getMinutes()).slice(-2);
  const s = ("0" + d.getSeconds()).slice(-2);
  return `${y}${m}${da}${h}${mi}${s}`;
},
  // Xác nhận thanh toán (callback từ VNPay)
  async confirmPayment(orderId, status, paymentData = {}) {
    if (status !== 'success') return;

    const [result] = await pool.execute(
      `
      UPDATE orders
      SET payment_status = 'paid'
      WHERE order_id = ?
        AND payment_status = 'unpaid'
      `,
      [orderId]
    );

    return {
      order_id: orderId,
      updated: result.affectedRows > 0,
      confirmed_at: new Date(),
      payment_data: paymentData
    };
  },
}

Payment.verifyVNPayCallback = function verifyVNPayCallback(query) {
  const secretKey = (process.env.VNP_HASH_SECRET || '').trim();
  if (!secretKey) {
    return { isValid: false, data: null };
  }

  const secureHash = query.vnp_SecureHash;
  const params = Object.keys(query)
    .filter((k) => k.startsWith('vnp_') && k !== 'vnp_SecureHash' && k !== 'vnp_SecureHashType')
    .reduce((acc, k) => {
      acc[k] = query[k];
      return acc;
    }, {});

  const sorted = Object.keys(params)
    .sort()
    .reduce((r, k) => {
      r[k] = params[k];
      return r;
    }, {});

  const toSign = Object.keys(sorted).reduce((acc, k) => {
    acc[k] = encodeURIComponent(String(sorted[k])).replace(/%20/g, '+');
    return acc;
  }, {});
  const signData = qs.stringify(toSign, { encode: false });

  const signed = crypto.createHmac('sha512', secretKey).update(signData).digest('hex');

  try {
    console.log('[VNPay][Callback] signData:', signData);
    console.log('[VNPay][Callback] received vnp_SecureHash:', secureHash);
    console.log('[VNPay][Callback] computed hash:', signed);
  } catch (_) {}

  const isValid = String(secureHash || '').toLowerCase() === signed.toLowerCase();
  return { isValid, data: query };
};

export default Payment;
