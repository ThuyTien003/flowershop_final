import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
dotenv.config();

import userRoutes from './src/routes/user/user.routes.js';
import productRoutes from './src/routes/product/product.routes.js';
import categoryRoutes from './src/routes/product/category.routes.js';
import wishlistRoutes from './src/routes/user/wishlist.routes.js';
import cartRoutes from './src/routes/user/cart.routes.js';
import orderRoutes from './src/routes/order/order.routes.js';
import shippingRoutes from './src/routes/order/shipping.routes.js';
import ghnRouter from './src/routes/order/ghn.route.js';
import paymentRoutes from './src/routes/order/payment.routes.js';
import blogRoutes from './src/routes/blog/blog.routes.js';
import contactRoutes from './src/routes/contact/contact.routes.js';
import adminRoutes from './src/routes/admin/admin.routes.js';
import sliderPublicRoutes from './src/routes/admin/slider.routes.js';
import recommendationRoutes from './src/routes/product/recommendation.routes.js';
import couponRoutes from './src/routes/order/coupon.routes.js';
import { errorHandler, notFoundHandler } from './src/middleware/errorHandler.middleware.js';

import authRouter from './src/routes/auth/auth.routes.js';


const app = express();
const PORT = process.env.PORT || 3000;

const allowedOrigins = [
  'http://localhost:5173',
];

app.use(cors({
  origin(origin, callback) {
    if (!origin || allowedOrigins.includes(origin)) {
      callback(null, true);
    } else {
      callback(new Error(`CORS blocked from: ${origin}`));
    }
  },
  methods: ['GET', 'POST', 'PUT', 'DELETE', 'OPTIONS'],
  credentials: true,
}));

app.use(express.json({ limit: '1mb' }));
app.use(express.urlencoded({ extended: true }));

app.get('/', (req, res) => {
  res.json({ message: 'Flower Shop API is running', version: '1.0.0' });
});

app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', timestamp: new Date().toISOString() });
});

app.use('/api/users', userRoutes);
app.use('/api/products', productRoutes);
app.use('/api/categories', categoryRoutes);
app.use('/api/wishlist', wishlistRoutes);
app.use('/api/cart', cartRoutes);
app.use('/api/carts', cartRoutes);
app.use('/api/orders', orderRoutes);
app.use('/api/shipping', shippingRoutes);
app.use('/api/ghn', ghnRouter);
app.use('/api/payment', paymentRoutes);
app.use('/api', blogRoutes);
app.use('/api', contactRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api', sliderPublicRoutes);
app.use('/api/recommendations', recommendationRoutes);
app.use('/api/coupons', couponRoutes);
app.use('/api/auth', authRouter);

app.use('/api', notFoundHandler);

app.use(errorHandler);

app.listen(PORT, () => {
  console.log(` Server running on port ${PORT}`);
});
