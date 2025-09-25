

// src/services/api.js
import axios from 'axios';

// Create axios instance with base configuration
const api = axios.create({
  baseURL: process.env.REACT_APP_API_BASE_URL || 'http://localhost:3001',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor for error handling
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      // Token expired or invalid
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API calls
export const authAPI = {
  register: (userData) => api.post('/api/auth/register', userData),
  login: (credentials) => api.post('/api/auth/login', credentials),
  getProfile: () => api.get('/api/auth/me'),
  updateProfile: (data) => api.put('/api/auth/profile', data),
  changePassword: (data) => api.put('/api/auth/change-password', data),
};

// Parking API calls
export const parkingAPI = {
  getAllSpots: (params) => api.get('/api/parking', { params }),
  getSpotById: (id) => api.get(`/api/parking/spots/${id}`),
  createSpot: (spotData) => {
    // For FormData (with images), don't set content-type - let browser handle it
    const config = {};
    if (spotData instanceof FormData) {
      config.headers = { 'Content-Type': 'multipart/form-data' };
    }
    return api.post('/api/parking', spotData, config);
  },
  updateSpot: (id, spotData) => api.put(`/api/parking/spots/${id}`, spotData),
  deleteSpot: (id) => api.delete(`/api/parking/spots/${id}`),
  getMySpots: (params) => api.get('/api/parking/my/spots', { params }),
  addImages: (id, formData) => api.post(`/api/parking/spots/${id}/images`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteImage: (spotId, imageId) => api.delete(`/api/parking/spots/${spotId}/images/${imageId}`),
  setMainImage: (spotId, imageId) => api.put(`/api/parking/spots/${spotId}/images/${imageId}/main`),
};

// Booking API calls
export const bookingAPI = {
  createBooking: (bookingData) => api.post('/api/bookings', bookingData),
  checkAvailability: (availabilityData) => api.post('/api/bookings/check-availability', availabilityData),
  getMyBookings: (params) => api.get('/api/bookings/my', { params }),
  getOwnerBookings: (params) => api.get('/api/bookings/owner', { params }),
  getOwnerAnalytics: (params) => api.get('/api/bookings/owner/analytics', { params }),
  bulkUpdateBookings: (bookingIds, action, reason) => api.put('/api/bookings/bulk-update', {
    bookingIds,
    action,
    reason
  }),
  updateBookingStatus: (id, status, reason) => api.put(`/api/bookings/${id}/status`, { status, reason }),
  getBookingById: (id) => api.get(`/api/bookings/${id}`),
  cancelBooking: (id, reason, category = 'user_request', customRefundPercentage = null) =>
    api.delete(`/api/bookings/${id}`, {
      data: {
        reason,
        category,
        customRefundPercentage
      }
    }),
};

// Payment API calls
export const paymentAPI = {
  createOrder: (bookingId) => api.post('/api/payments/create-order', { bookingId }),
  verifyPayment: (paymentData) => api.post('/api/payments/verify', paymentData),
  handleFailure: (failureData) => api.post('/api/payments/failure', failureData),
  getPayment: (id) => api.get(`/api/payments/${id}`),
  getPaymentHistory: (params) => api.get('/api/payments/my/history', { params }),
  getPaymentMethods: (params) => api.get('/api/payments/methods', { params }),
  submitScreenshot: (screenshotData) => api.post('/api/payments/screenshot', screenshotData),
  approveScreenshot: (paymentId) => api.put(`/api/payments/screenshot/${paymentId}/approve`),
};

// Owner Payment API calls
export const ownerPaymentAPI = {
  getPaymentSettings: () => api.get('/api/owner/payments'),
  updatePaymentSettings: (spotId, formData) => api.put(`/api/owner/payments/${spotId}`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  deleteQRCode: (spotId) => api.delete(`/api/owner/payments/${spotId}/qr-code`),
};

// Utility functions
export const setAuthToken = (token) => {
  if (token) {
    localStorage.setItem('token', token);
  } else {
    localStorage.removeItem('token');
  }
};

export const getAuthToken = () => {
  return localStorage.getItem('token');
};

export const isAuthenticated = () => {
  return !!getAuthToken();
};

export default api;