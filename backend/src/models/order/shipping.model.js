import pool from '../../config/db.config.js';
import fetch from 'node-fetch';

export const Shipping = {
  getActiveGHN: async () => {
    try {
      const [rows] = await pool.query(`
        SELECT shipping_id, name, description, applies_to, type, delivery_time_text
        FROM shipping_methods
        WHERE shipping_id = 6 AND is_active = 1
      `);
      return rows[0]; 
    } catch (error) {
      console.error('Lỗi khi lấy thông tin phương thức vận chuyển:', error);
      throw error;
    }
  },

  calculateShippingCost: async (shippingId, shippingAddress) => {
    try {
      console.log('=== Bắt đầu tính phí vận chuyển GHN ===');
      console.log('Thông tin nhận được:', { shippingId, shippingAddress });
      
      // Xử lý trường hợp shippingAddress là string hoặc không có dữ liệu
      if (!shippingAddress || typeof shippingAddress === 'string') {
        console.warn('Địa chỉ giao hàng không hợp lệ, sử dụng giá trị mặc định');
        shippingAddress = {
          address: shippingAddress || '',
          district_id: 0,
          ward_code: '0'
        };
      }

      // Đảm bảo các trường bắt buộc tồn tại
      const address = {
        address: shippingAddress.address || '',
        district_id: Number(shippingAddress.district_id) || 0,
        ward_code: String(shippingAddress.ward_code || '0')
      };

      console.log(' Thông tin địa chỉ đã xử lý:', address);

      // Thông tin cửa hàng 
      const shopInfo = {
        district_id: 1450,  
        ward_code: '20804',  
        shop_id: '198241',
        token: '75a45ff3-cd40-11f0-b989-ea7e29c7fb39',
        service_type_id: 2,  // Chuyển phát thường
        weight: 1000,  // 1kg
        insurance_value: 0  // Không bảo hiểm
      };

      // Kiểm tra thông tin quận/huyện và phường/xã
      if (!address.district_id || address.ward_code === '0') {
        console.warn(' Thiếu thông tin quận/huyện hoặc phường/xã, sử dụng phí mặc định');
        return {
          success: true,
          cost: 0,
          message: 'Thiếu thông tin địa chỉ, sử dụng phí mặc định'
        };
      }

      // Chuẩn bị dữ liệu gọi API
      const requestData = {
        from_district_id: shopInfo.district_id,
        from_ward_code: shopInfo.ward_code,
        to_district_id: address.district_id,
        to_ward_code: address.ward_code,
        weight: shopInfo.weight,
        service_type_id: shopInfo.service_type_id,
        insurance_value: shopInfo.insurance_value,
        coupon: null
      };

      console.log('Gọi API GHN với dữ liệu:', JSON.stringify(requestData, null, 2));

      // Gọi API GHN
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), 10000); // Timeout sau 10s

      try {
        const response = await fetch('https://dev-online-gateway.ghn.vn/shiip/public-api/v2/shipping-order/fee', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            'Token': shopInfo.token,
            'ShopId': shopInfo.shop_id
          },
          body: JSON.stringify(requestData),
          signal: controller.signal
        });
        clearTimeout(timeout);

        if (!response.ok) {
          const errorData = await response.text();
          console.error(' Lỗi từ API GHN:', response.status, response.statusText, errorData);
          throw new Error(`Lỗi HTTP: ${response.status} - ${response.statusText}`);
        }

        const data = await response.json();
        console.log('Phản hồi từ GHN:', JSON.stringify(data, null, 2));
        
        if (data.code === 200 && data.data) {
          console.log('Tính phí vận chuyển thành công:', {
            total: data.data.total,
            service_fee: data.data.service_fee,
            insurance_fee: data.data.insurance_fee,
            estimated_delivery_time: data.data.leadtime
          });
          
          return {
            success: true,
            cost: data.data.total,
            service_fee: data.data.service_fee,
            insurance_fee: data.data.insurance_fee,
            estimated_delivery_time: data.data.leadtime,
            message: 'Tính phí vận chuyển thành công'
          };
        } else {
          console.warn('Lỗi từ API GHN:', data.message || 'Không có thông báo lỗi');
          throw new Error(data.message || 'Lỗi không xác định từ GHN');
        }
      } catch (error) {
        clearTimeout(timeout);
        console.error(' Lỗi khi gọi API GHN:', error);
        throw error;
      }
    } catch (error) {
      console.error('Lỗi khi tính phí vận chuyển:', error);
      
      // Trả về phí mặc định để không làm gián đoạn quá trình đặt hàng
      return {
        success: true,
        cost: 0,
        service_fee: 0,
        insurance_fee: 0,
        estimated_delivery_time: null,
        message: `Sử dụng phí vận chuyển mặc định (${error.message || 'lỗi không xác định'})`
      };
    }
  }
};

export default Shipping;