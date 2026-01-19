import { Router } from 'express';
import contactController from '../../controllers/contact/contact.controller.js';
import { verifyToken, isAdmin } from '../../middleware/auth.middleware.js';

const router = Router();

router.post('/contacts', contactController.create);

router.get('/contacts', verifyToken, isAdmin, contactController.list);
router.get('/contacts/:id', verifyToken, isAdmin, contactController.detail);

router.put('/contacts/:id/processing', verifyToken, isAdmin, contactController.markProcessing);
router.put('/contacts/:id/reply', verifyToken, isAdmin, contactController.markReplied);

export default router;