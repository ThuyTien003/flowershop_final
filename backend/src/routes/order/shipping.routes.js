import { Router } from 'express';
import { getShippingMethods, calculateShippingFee } from '../../controllers/order/shipping.controller.js';

const router = Router();

router.get('/shipping-methods', getShippingMethods);

router.post('/calc-fee', calculateShippingFee);

export default router;
