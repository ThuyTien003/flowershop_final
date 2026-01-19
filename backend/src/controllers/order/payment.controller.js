import Payment from '../../models/order/payment.model.js';
import Order from '../../models/order/order.model.js';
import { autoCreateGHNOrder } from '../order/ghn.controller.js';

const CLIENT_URL = process.env.CLIENT_URL || 'http://localhost:5173';

const paymentController = {
  async getPaymentMethods(req, res) {
    try {
      const data = await Payment.findAll();
      res.json({ success: true, data });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // FE POST callback: xác nhận theo payload từ FE 
  async paymentCallbackPost(req, res) {
    try {
      const body = req.body || {};
      const raw = body.raw || body || {};
      let verifyResult = { isValid: false, data: raw };

      if ((body.gateway || '').toLowerCase() === 'vnpay' || raw.vnp_TmnCode) {
        verifyResult = Payment.verifyVNPayCallback(raw);
      }

      if (!verifyResult.isValid) {
        return res.status(400).json({
          success: false,
          message: 'Sai chữ ký bảo mật (invalid signature)'
        });
      }

      const data = verifyResult.data || raw;
      const transactionStatus =
        data.vnp_ResponseCode === '00' ? 'success' : 'failed';

      const orderId = Number(data.vnp_TxnRef || body.order_id);

      await Payment.confirmPayment(orderId, transactionStatus, data);

      if (transactionStatus === 'success') {
        const order = await Order.findById(orderId);

        if (order && order.shipping_id === 6 && !order.ghn_order_code) {
          const shippingAddress = {
            address: order.shipping_address,        // string OK
            district_id: order.shipping_district_id,
            ward_code: order.shipping_ward_code,
            receiver_name: order.recipient_name,
            receiver_phone: order.recipient_phone,
          };


          await autoCreateGHNOrder(order, shippingAddress);
        }
      }

      return res.json({ success: true, status: transactionStatus });
    } catch (err) {
      console.error('paymentCallbackPost error:', err);
      return res.status(500).json({
        success: false,
        message: err.message
      });
    }
  },


  // IPN từ VNPay (server-to-server)
  async paymentIPN(req, res) {
    try {
      const query = req.query;
      const { isValid, data } = Payment.verifyVNPayCallback(query);

      if (!isValid) {
        return res.status(200).json({ RspCode: '97', Message: 'Invalid checksum' });
      }

      const orderId = Number(data.vnp_TxnRef);
      const order = await Order.findById(orderId);

      if (!order) {
        return res.status(200).json({ RspCode: '01', Message: 'Order not found' });
      }

      const paidAmount = Number(data.vnp_Amount);
      const expectedAmount = Number(order.total_amount) * 100;

      if (paidAmount !== expectedAmount) {
        return res.status(200).json({ RspCode: '04', Message: 'Invalid amount' });
      }

      await Payment.confirmPayment(orderId, 'success', data);

      if (order.shipping_id === 6) {
        let shippingAddress = order.shipping_address;
        if (typeof shippingAddress === 'string') {
          shippingAddress = JSON.parse(shippingAddress);
        }

        await autoCreateGHNOrder(order, shippingAddress);
      }
      return res.status(200).json({ RspCode: '00', Message: 'OK' });
    } catch (err) {
      console.error(err);
      return res.status(200).json({ RspCode: '99', Message: 'Unknown error' });
    }
  },

  async getPaymentMethod(req, res) {
    try {
      const { payment_id } = req.params;
      const method = await Payment.findById(payment_id);
      if (!method) return res.status(404).json({ success: false, message: 'Không tìm thấy phương thức thanh toán' });
      res.json({ success: true, data: method });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async processPayment(req, res) {
    console.log("processPayment: ", req.params);
    console.log("processPayment: ", req.body);
    try {
      const payment_id = req.params.payment_id;
      const orderData = {
        order_id: req.body.order_id,
        total_amount: req.body.total_amount
      };
      const result = await Payment.processPayment(payment_id, orderData);
      console.log("Payment result: ", result);
      res.json({ success: true, ...result });
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Callback trả về từ VNPay
  async paymentCallback(req, res) {
    try {
      const query = req.query;
      const { isValid, data } = Payment.verifyVNPayCallback(query);

      if (!isValid) {
        return res.status(400).json({ success: false, message: 'Sai chữ ký bảo mật (invalid signature)' });
      }

      const transactionStatus = data.vnp_ResponseCode === '00' ? 'success' : 'failed';

      await Payment.confirmPayment(data.vnp_TxnRef, transactionStatus, data);

      return res.redirect(`${CLIENT_URL}/payment/result?status=${transactionStatus}&orderId=${data.vnp_TxnRef}`);
    } catch (err) {
      console.error(err);
      res.status(500).json({ success: false, message: err.message });
    }
  },

  // Admin
  async createPaymentMethod(req, res) {
    try {
      const newMethod = await Payment.create(req.body);
      res.json({ success: true, data: newMethod });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async updatePaymentMethod(req, res) {
    try {
      const { payment_id } = req.params;
      const updated = await Payment.update(payment_id, req.body);
      res.json({ success: true, data: updated });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async deletePaymentMethod(req, res) {
    try {
      const { payment_id } = req.params;
      const ok = await Payment.delete(payment_id);
      res.json({ success: ok });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },

  async togglePaymentMethod(req, res) {
    try {
      const { payment_id } = req.params;
      const data = await Payment.toggleStatus(payment_id);
      res.json({ success: true, data });
    } catch (err) {
      res.status(500).json({ success: false, message: err.message });
    }
  },
};

paymentController.sepayWebhook = async function sepayWebhook(req, res) {
  try {
    console.log('WEBHOOK HIT:', req.body);

    const auth = req.headers['authorization'];
    if (auth !== `Apikey ${process.env.SEPAY_WEBHOOK_SECRET}`) {
      console.log(' AUTH FAIL:', auth);
      return res.status(401).json({ message: 'Unauthorized' });
    }

    const { content, transferAmount, transferType } = req.body;

    if (transferType !== 'in') {
      console.log('Not incoming money');
      return res.json({ success: true });
    }

    const match = content?.match(/don hang\s*(\d+)/i);
    if (!match) {
      console.log(' NO ORDER ID:', content);
      return res.json({ success: true });
    }

    const orderId = Number(match[1]);
    console.log('ORDER ID:', orderId);

    const order = await Order.findById(orderId);
    if (!order) {
      console.log('ORDER NOT FOUND');
      return res.json({ success: true });
    }

    console.log(' DB TOTAL:', order.total_amount, 'TRANSFER:', transferAmount);

    if (Number(transferAmount) < Number(order.total_amount)) {
      console.log('INVALID AMOUNT');
      return res.json({ success: true });
    }

    await Order.updatePaymentFromWebhook(orderId);

    const updatedOrder = await Order.findById(orderId);

    if (updatedOrder && updatedOrder.shipping_id === 6) {
      let shippingAddress = updatedOrder.shipping_address;
      if (typeof shippingAddress === 'string') {
        shippingAddress = JSON.parse(shippingAddress);
      }

      await autoCreateGHNOrder(updatedOrder, shippingAddress);
    }

    console.log('DB UPDATED: PAID', orderId);

    return res.json({ success: true });
  } catch (err) {
    console.error('WEBHOOK ERROR:', err);
    return res.json({ success: true });
  }
};

export default paymentController;
