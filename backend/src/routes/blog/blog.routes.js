import { Router } from 'express';
import blogController from '../../controllers/blog/blog.controller.js';
import { verifyToken, isAdmin } from '../../middleware/auth.middleware.js';

const router = Router();

router.get('/blog/categories', blogController.listCategories);
router.get('/blog/categories/:id', blogController.getCategory);

router.get('/blog/posts', blogController.listPosts);
router.get('/blog/posts/:id', blogController.getPost);

router.post('/blog/categories', verifyToken, isAdmin, blogController.createCategory);
router.put('/blog/categories/:id', verifyToken, isAdmin, blogController.updateCategory);
router.delete('/blog/categories/:id', verifyToken, isAdmin, blogController.deleteCategory);

router.post('/blog/posts', verifyToken, isAdmin, blogController.createPost);
router.put('/blog/posts/:id', verifyToken, isAdmin, blogController.updatePost);
router.delete('/blog/posts/:id', verifyToken, isAdmin, blogController.deletePost);

export default router;
