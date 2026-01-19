import express from 'express';
import WishlistController from '../../controllers/user/wishlist.controller.js';
import { verifyToken } from '../../middleware/auth.middleware.js';

const router = express.Router();

router.use(verifyToken);

router.get('/', WishlistController.getUserWishlist);
router.get('/count', WishlistController.getCount);
router.get('/check/:product_id', WishlistController.checkProduct);
router.post('/', WishlistController.addItem);
router.delete('/:product_id', WishlistController.removeItem);
router.delete('/', WishlistController.clearWishlist);
router.post('/move-to-cart', WishlistController.moveToCart);

export default router;
