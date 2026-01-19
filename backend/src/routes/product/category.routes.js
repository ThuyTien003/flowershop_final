import { Router } from 'express';
import categoryController from '../../controllers/product/category.controller.js';
import { verifyToken, isAdmin } from '../../middleware/auth.middleware.js';

const router = Router();

router.get('/', categoryController.getCategories);
router.get('/with-counts', categoryController.getCategoriesWithCounts);
router.get('/slug/:slug', categoryController.getCategoryBySlug);
router.get('/:id', categoryController.getCategoryById);

router.use(verifyToken);

router.use(isAdmin);
router.post('/', categoryController.createCategory);
router.put('/:id', categoryController.updateCategory);
router.delete('/:id', categoryController.deleteCategory);

export default router;
