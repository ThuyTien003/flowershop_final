import { Router } from 'express';
import paymentController from '../../controllers/order/payment.controller.js';
import { verifyToken, isAdmin } from '../../middleware/auth.middleware.js';

const router = Router();

router.get('/', paymentController.getPaymentMethods);


router.get('/vnpay/callback', paymentController.paymentCallback);
router.get('/vnpay/ipn', paymentController.paymentIPN);

router.post('/callback', paymentController.paymentCallbackPost);

router.post('/:payment_id/process', paymentController.processPayment);

router.get('/:payment_id', paymentController.getPaymentMethod);
router.post('/sepay/webhook', paymentController.sepayWebhook);


router.use(verifyToken);
router.use(isAdmin);
router.post('/', paymentController.createPaymentMethod);
router.put('/:payment_id', paymentController.updatePaymentMethod);
router.delete('/:payment_id', paymentController.deletePaymentMethod);
router.post('/:payment_id/toggle', paymentController.togglePaymentMethod);

export default router;
