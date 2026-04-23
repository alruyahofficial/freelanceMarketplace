import api from './axios';

export const authAPI = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  logout: () => api.post('/auth/logout'),
  me: () => api.get('/auth/me'),
  refresh: () => api.post('/auth/refresh'),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }),
  resetPassword: (token, password) => api.post('/auth/reset-password', { token, password }),
  verifyEmail: (token) => api.post('/auth/verify-email', { token }),
};

export const userAPI = {
  getProfile: (id) => api.get(`/users/${id}`),
  updateProfile: (data) => api.put('/users/profile', data),
  uploadAvatar: (formData) => api.post('/users/avatar', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  addPortfolioItem: (formData) => api.post('/users/portfolio', formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  deletePortfolioItem: (itemId) => api.delete(`/users/portfolio/${itemId}`),
  changePassword: (data) => api.patch('/users/change-password', data),
};

export const gigAPI = {
  getAll: (params) => api.get('/gigs', { params }),
  getById: (id) => api.get(`/gigs/${id}`),
  getMy: () => api.get('/gigs/my'),
  create: (data) => api.post('/gigs', data),
  update: (id, data) => api.put(`/gigs/${id}`, data),
  delete: (id) => api.delete(`/gigs/${id}`),
  uploadGallery: (id, formData) => api.post(`/gigs/${id}/gallery`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
};

export const orderAPI = {
  create: (data) => api.post('/orders', data),
  getMy: (params) => api.get('/orders/my', { params }),
  getById: (id) => api.get(`/orders/${id}`),
  submitRequirements: (id, requirements) => api.patch(`/orders/${id}/requirements`, { requirements }),
  deliver: (id, formData) => api.patch(`/orders/${id}/deliver`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  accept: (id) => api.patch(`/orders/${id}/accept`),
  revision: (id, reason) => api.patch(`/orders/${id}/revision`, { reason }),
  cancel: (id, reason) => api.patch(`/orders/${id}/cancel`, { reason }),
  dispute: (id, reason) => api.post(`/orders/${id}/dispute`, { reason }),
};

export const messageAPI = {
  getConversations: () => api.get('/conversations'),
  getOrCreate: (recipientId, gigId) => api.post('/conversations', { recipientId, gigId }),
  getMessages: (convId, params) => api.get(`/conversations/${convId}/messages`, { params }),
  sendMessage: (convId, text) => api.post(`/conversations/${convId}/messages`, { text }),
  uploadFile: (convId, formData) => api.post(`/conversations/${convId}/upload`, formData, { headers: { 'Content-Type': 'multipart/form-data' } }),
  sendOffer: (convId, data) => api.post(`/conversations/${convId}/offer`, data),
  respondToOffer: (convId, offerId, action) => api.patch(`/conversations/${convId}/offer/${offerId}`, { action }),
};

export const reviewAPI = {
  submit: (data) => api.post('/reviews', data),
  getByGig: (gigId, params) => api.get(`/reviews/gig/${gigId}`, { params }),
  getByUser: (userId) => api.get(`/reviews/user/${userId}`),
  respond: (id, response) => api.patch(`/reviews/${id}/respond`, { response }),
};

export const paymentAPI = {
  createOrder: (orderId) => api.post('/payments/create-order', { orderId }),
  verify: (data) => api.post('/payments/verify', data),
  getHistory: (params) => api.get('/payments/history', { params }),
  refund: (orderId, reason) => api.post(`/payments/refund/${orderId}`, { reason }),
};

export const notificationAPI = {
  getAll: (params) => api.get('/notifications', { params }),
  markAllRead: () => api.patch('/notifications/read-all'),
  markOneRead: (id) => api.patch(`/notifications/${id}/read`),
};

export const adminAPI = {
  getStats: () => api.get('/admin/stats'),
  getUsers: (params) => api.get('/admin/users', { params }),
  toggleUser: (id) => api.patch(`/admin/users/${id}/toggle`),
  getDisputes: () => api.get('/admin/disputes'),
  resolveDispute: (id, resolution) => api.patch(`/admin/disputes/${id}/resolve`, { resolution }),
  getGigs: (params) => api.get('/admin/gigs', { params }),
};
