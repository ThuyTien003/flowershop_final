import { Shipping } from '../../models/order/shipping.model.js';
import axios from 'axios';
import dotenv from 'dotenv';
dotenv.config();

export const getShippingMethods = async (req, res) => {
  try {
    const methods = await Shipping.getActiveGHN();
    res.json({ success: true, data: methods });
  } catch (err) {
    console.error('Nhận lỗi phương thức vận chuyển:', err);
    res.status(500).json({ success: false, message: 'Lỗi máy chủ' });
  }
};

export const calculateShippingFee = async (req, res) => {
  try {
    let { to_district_id, to_ward_code, weight } = req.body;

    // Kiểm tra dữ liệu bắt buộc 
    if (!to_district_id || !to_ward_code || !weight) {
      return res.status(400).json({
        success: false,
        message: 'Thiếu dữ liệu cần thiết: to_district_id, to_ward_code, weight'
      });
    }

    //Ép kiểu dữ liệu 
    to_district_id = Number(to_district_id);
    weight = Number(weight);

    if (isNaN(to_district_id) || isNaN(weight)) {
      return res.status(400).json({
        success: false,
        message: 'Dữ liệu to_district_id hoặc weight không hợp lệ'
      });
    }

    const from_district_id = 1450; // Quận 8 Dev
    const from_ward_code = '20804'; // Phường 4 Quận 8

    console.log('=== GHN calculateShippingFee ===');
    console.log('From District/Ward:', from_district_id, from_ward_code);
    console.log('To District/Ward:', to_district_id, to_ward_code);
    console.log('Weight (gram):', weight);

    //Sử dụng thông tin mẫu từ GHN Sandbox 
    // Thông tin mẫu từ tài liệu GHN Sandbox
    const test_token = '75a45ff3-cd40-11f0-b989-ea7e29c7fb39';
    const test_shop_id = '198241';
    const test_from_district_id = 1450; // Quận 8 Dev
    const test_from_ward_code = '20804'; // Phường 4 Quận 8
    
    //Gọi API tính phí vận chuyển trên môi trường Sandbox 
    const response = await axios.get(
      'https://dev-online-gateway.ghn.vn/shiip/public-api/v2/shipping-order/fee',
      {
        params: {
          from_district_id: test_from_district_id,
          from_ward_code: test_from_ward_code,
          to_district_id: Number(to_district_id),
          to_ward_code: String(to_ward_code),
          weight: Number(weight) > 100 ? Number(weight) : 100, // Tối thiểu 100g
          service_type_id: 2, // Giao hàng tiết kiệm
          insurance_value: 0, // Giá trị đơn hàng 
          coupon: null // Mã giảm giá (nếu có)
        },
        headers: {
          'Token': test_token,
          'ShopId': test_shop_id,
          'Content-Type': 'application/json'
        }
      }
    );

    //Kiểm tra dữ liệu trả về 
    if (response.data?.code !== 200 || !response.data?.data) {
      console.error('GHN Dev API trả về lỗi:', response.data);
      return res.status(200).json({
        success: false,
        shipping_fee: 0,
        message: 'Không thể tính phí vận chuyển cho địa chỉ này'
      });
    }

    const total = response.data.data.total || 0;

    // Trả kết quả 
    res.json({ success: true, shipping_fee: total });

  } catch (err) {
    console.error('calculateShippingFee error:', err.response?.data || err.message);

    res.status(200).json({
      success: false,
      shipping_fee: 0,
      message: 'Lỗi GHN Dev'
    });
  }
};
