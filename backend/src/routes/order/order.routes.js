import { Router } from 'express';
import orderController from '../../controllers/order/order.controller.js';
import { verifyToken, isAdmin } from '../../middleware/auth.middleware.js';

const router = Router();

router.use(verifyToken);

router.post('/', orderController.createOrder);
router.get('/my', orderController.getUserOrders);
router.get('/:order_id', orderController.getOrderDetail);
router.post('/:order_id/cancel', orderController.cancelOrder);

router.use(isAdmin);

router.put('/:order_id/payment-status', orderController.updatePaymentStatus);
router.put('/:order_id/status', orderController.updateOrderStatus);
router.get('/', orderController.getAllOrders);

router.get('/stats/summary', orderController.getOrderStatistics);
router.get('/stats/revenue', orderController.getMonthlyRevenue);
router.get('/stats/top-products', orderController.getTopSellingProducts);

export default router;
