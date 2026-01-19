import express from 'express';
import CouponController from '../../controllers/order/coupon.controller.js';
import { verifyToken, isAdmin } from '../../middleware/auth.middleware.js';
import pool from '../../config/db.config.js';

const router = express.Router();

router.get('/test-db', async (req, res) => {
  try {
    const [rows] = await pool.query('SELECT 1 as test');
    
    const [tables] = await pool.query(
      `SELECT TABLE_NAME 
       FROM INFORMATION_SCHEMA.TABLES 
       WHERE TABLE_SCHEMA = '${process.env.DB_NAME || 'cuahangbanhoa'}' 
         AND TABLE_NAME IN ('coupons', 'coupon_usages')`
    );

    const tableNames = tables.map(t => t.TABLE_NAME);
    const missingTables = ['coupons', 'coupon_usages'].filter(t => !tableNames.includes(t));

    if (missingTables.length > 0) {
      return res.status(500).json({
        success: false,
        message: `Thiếu bảng bắt buộc: ${missingTables.join(', ')}`,
        tables: {
          coupons: tableNames.includes('coupons'),
          coupon_usages: tableNames.includes('coupon_usages')
        }
      });
    }

    const [couponColumns] = await pool.query('DESCRIBE coupons');
    const requiredCouponColumns = ['coupon_id', 'code', 'discount_type', 'discount_value', 'usage_limit', 'used_count', 'is_active'];
    const missingColumns = requiredCouponColumns.filter(col => 
      !couponColumns.some(c => c.Field === col)
    );

    if (missingColumns.length > 0) {
      return res.status(500).json({
        success: false,
        message: `Thiếu cột bắt buộc trong bảng coupons: ${missingColumns.join(', ')}`,
        existingColumns: couponColumns.map(c => c.Field)
      });
    }

    res.json({
      success: true,
      message: 'Kết nối cơ sở dữ liệu và các bảng đều ổn.',
      tables: {
        coupons: true,
        coupon_usages: true
      },
      test: rows[0].test
    });

  } catch (error) {
    console.error('Lỗi kiểm tra cơ sở dữ liệu:', error);
    res.status(500).json({
      success: false,
      message: 'Kết nối cơ sở dữ liệu không thành công',
      error: process.env.NODE_ENV === 'development' ? error.message : undefined
    });
  }
});

router.get('/active', CouponController.getActiveCoupons);
router.post('/validate', CouponController.validateCoupon);
router.post('/apply', verifyToken, CouponController.applyCoupon);


router.use(verifyToken, isAdmin); 
router.get('/', CouponController.getAllCoupons);
router.post('/', CouponController.createCoupon);
router.get('/:id', CouponController.getCouponById);
router.put('/:id', CouponController.updateCoupon);
router.delete('/:id', CouponController.deleteCoupon);
router.patch('/:id/toggle-status', CouponController.toggleStatus);
router.get('/:id/statistics', CouponController.getCouponStatistics);

export default router;
