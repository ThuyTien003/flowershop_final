import axios from 'axios';

const api = axios.create({
  baseURL: import.meta.env.VITE_API_BASE_URL || 'https://demo-flower-shop.onrender.com/api',
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token') || sessionStorage.getItem('token');
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

export default api;

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const status = error?.response?.status;
    const url = error?.config?.url || '';
    
    const publicEndpoints = [
      '/coupons/active',
      '/products',
      '/products/featured',
      '/categories',
      '/blog/posts',
      '/sliders/active'
    ];
    
    const isPublicEndpoint = publicEndpoints.some(endpoint => 
      url.includes(endpoint)
    );

    if ((status === 401 || status === 403) && !isPublicEndpoint) {
      localStorage.removeItem('token');
      sessionStorage.removeItem('token');

      const path = window.location.pathname;
      const protectedPrefixes = ['/admin', '/profile', '/wishlist', '/cart', '/checkout', '/orders'];

      if (protectedPrefixes.some((p) => path.startsWith(p)) && !path.startsWith('/login')) {
        const search = window.location.search || '';
        const next = encodeURIComponent(path + search);
        window.location.href = `/login?next=${next}`;
      }
    }

    return Promise.reject(error);
  }
);

export const register = (data) => api.post('/users/register', data);
export const login = (data) => api.post('/users/login', data);
export const getProfile = () => api.get('/users/profile');
export const updateProfile = (data) => api.put('/users/profile', data);
export const changePassword = (data) => api.put('/users/change-password', data);

export const loginWithGoogle = ({ token }) => api.post('/auth/google', { token });

export const fetchCategories = () => api.get('/categories');
export const fetchCategoriesWithCounts = () => api.get('/categories/with-counts');
export const createCategoryAdmin = (payload) => api.post('/categories', payload);
export const updateCategoryAdmin = (id, payload) => api.put(`/categories/${id}`, payload);
export const deleteCategoryAdmin = (id) => api.delete(`/categories/${id}`);

export const fetchProducts = (params) => api.get('/products', { params });
export const fetchFeaturedProducts = (params) => api.get('/products/featured', { params });

export const fetchProductById = (id) => api.get(`/products/${id}`);

export const fetchProductBySlug = (slug) => api.get(`/products/slug/${slug}`);

export const fetchProductsByCategorySlug = (slug, params) =>
  api.get(`/products/category/slug/${slug}`, { params });

export const searchProducts = (q, params) => api.get('/products/search', { params: { q, ...params } });
export const fetchProductsByCategory = (categoryId, params) =>
  api.get(`/products/category/${categoryId}`, { params });

export const adminCreateProduct = (payload) => api.post('/products', payload);
export const adminUpdateProduct = (id, payload) => api.put(`/products/${id}`, payload);
export const adminDeleteProduct = (id) => api.delete(`/products/${id}`);

export const getWishlist = () => api.get('/wishlist');
export const addToWishlist = (product_id) => api.post('/wishlist', { product_id });
export const removeFromWishlist = (productId) => api.delete(`/wishlist/${productId}`);
export const checkWishlist = (productId) => api.get(`/wishlist/check/${productId}`);

export const getCart = () => api.get('/cart');
export const getCartCount = () => api.get('/cart/count');
export const addToCartApi = ({ product_id, quantity = 1 }) =>api.post('/cart/add', { product_id, quantity });
export const updateCartItem = (product_id, quantity) => api.put(`/cart/item/${product_id}`, { quantity });
export const removeCartItem = (product_id) => api.delete(`/cart/item/${product_id}`);
export const clearCart = () => api.delete('/cart/clear');
export const transferCart = (session_id) => api.post('/cart/transfer', { session_id });

export const fetchShippingMethods = () => api.get('/shipping/shipping-methods');
export const calculateShippingFee = (payload) => api.post('/shipping/calc-fee', payload);

export const fetchDistricts = () => api.get('/ghn/districts'); 
export const fetchWards = (districtId) => api.get(`/ghn/wards?district_id=${districtId}`);


export const fetchPaymentMethods = () => api.get('/payments');

export const createOrder = (payload) => api.post('/orders', payload);
export const fetchMyOrders = (params) => api.get('/orders/my', { params });
export const fetchOrderDetail = (order_id) => api.get(`/orders/${order_id}`);
export const cancelOrder = (order_id, reason) => api.post(`/orders/${order_id}/cancel`, { reason });

export const listAllOrders = (params) => api.get('/orders', { params });
export const adminUpdateOrderStatus = (order_id, status) => api.put(`/orders/${order_id}/status`, { status });

export const adminUpdatePaymentStatus = (orderId, status) => api.put(`/orders/${orderId}/payment-status`, { payment_status: status });
export const getOrderStatsSummary = (params) => api.get('/orders/stats/summary', { params });
export const getOrderMonthlyRevenue = (params) => api.get('/orders/stats/revenue', { params });
export const getTopSellingProducts = (params) => api.get('/orders/stats/top-products', { params });

export const fetchBlogCategories = () => api.get('/blog/categories');
export const fetchBlogCategory = (id) => api.get(`/blog/categories/${id}`);
export const createBlogCategory = (payload) => api.post('/blog/categories', payload);
export const updateBlogCategory = (id, payload) => api.put(`/blog/categories/${id}`, payload);
export const deleteBlogCategory = (id) => api.delete(`/blog/categories/${id}`);

export const fetchBlogPosts = (params) => api.get('/blog/posts', { params });
export const fetchBlogPost = (id) => api.get(`/blog/posts/${id}`);
export const createBlogPost = (payload) => api.post('/blog/posts', payload);
export const updateBlogPost = (id, payload) => api.put(`/blog/posts/${id}`, payload);
export const deleteBlogPost = (id) => api.delete(`/blog/posts/${id}`);


export const submitContact = (data) => api.post('/contacts', data);
export const getAdminContacts = (params) => api.get('/contacts', { params });
export const markContactProcessing = (id) => api.put(`/contacts/${id}/processing`);
export const markContactReplied = (id) => api.put(`/contacts/${id}/reply`);
export const getContactDetail = (id) => api.get(`/contacts/${id}`);

export const listCoupons = (params) => api.get('/coupons', { params });
export const createCoupon = (payload) => api.post('/coupons', payload);
export const updateCoupon = (id, payload) => api.put(`/coupons/${id}`, payload);
export const deleteCoupon = (id) => api.delete(`/coupons/${id}`);
export const toggleCouponStatus = (id) => api.patch(`/coupons/${id}/toggle-status`);
export const getCouponStatistics = (id) => api.get(`/coupons/${id}/statistics`);
export const validateCoupon = ({ code, order_amount, user_id = null }) => {
  return api.post('/coupons/validate', { 
    code, 
    order_amount: parseFloat(order_amount),
    user_id
  });
};

export const getActiveCoupons = () => api.get('/coupons/active', {
  headers: { 'Authorization': '' }
});

export const listAdminLogs = (params) => api.get('/admin/logs', { params });

export const listProductHistory = async (params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined)
  );
  return api.get('/admin/product-history', { params: cleanParams });
};

export const listProductHistoryByProduct = async (product_id, params = {}) => {
  const cleanParams = Object.fromEntries(
    Object.entries(params).filter(([, v]) => v !== undefined)
  );
  return api.get(`/admin/product-history/${product_id}`, { params: cleanParams });
};

export const listSliders = (params) => api.get('/admin/sliders', { params });
export const createSlider = (payload) => api.post('/admin/sliders', payload);
export const updateSlider = (id, payload) => api.put(`/admin/sliders/${id}`, payload);
export const deleteSlider = (id) => api.delete(`/admin/sliders/${id}`);

export const getActiveSliders = (params) => api.get('/sliders/active', { params });

export const listAdminUsers = (params) => api.get('/admin/users', { params });
export const updateUserRole = (id, role) => api.put(`/admin/users/${id}/role`, { role });
export const adminResetPassword = (id, newPassword) => api.post(`/admin/users/${id}/reset-password`, { newPassword });
export const createAdminUser = (payload) => api.post('/admin/users', payload);
export const updateAdminUser = (id, payload) => api.put(`/admin/users/${id}`, payload);
export const deleteAdminUser = (id) => api.delete(`/admin/users/${id}`);



export const trackProductView = (productId, sessionId) =>
  api.post('/recommendations/track-view', { productId, sessionId });

export const getPersonalizedRecommendations = (sessionId, limit) =>
  api.get('/recommendations/personalized', {
    params: { sessionId, limit },
    headers: { 'x-session-id': sessionId },
  });

export const getSimilarProducts = (productId, limit) =>
  api.get(`/recommendations/similar/${productId}`, { params: { limit } });

