import express from 'express';
import { trackView, getPersonalizedRecommendations, getSimilarProducts } from '../../controllers/product/recommendation.controller.js';
import { optionalAuth } from '../../middleware/auth.middleware.js';

const router = express.Router();

router.post('/track-view', optionalAuth, trackView);
router.get('/personalized', optionalAuth, getPersonalizedRecommendations);
router.get('/similar/:productId', getSimilarProducts);

export default router;
