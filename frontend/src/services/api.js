// api.js
import axios from 'axios';

// Base URL de tu API Gateway
const API_BASE_URL = 'https://fq507jfprh.execute-api.us-east-1.amazonaws.com/dev';

// Helper para nombres por defecto
const getDefaultUserName = (role, email) => {
  const emailPrefix = email ? email.split('@')[0] : 'Usuario';
  switch (role) {
    case 'admin': return 'Administrador';
    case 'empleado': return `Empleado ${emailPrefix}`;
    case 'delivery': return `Delivery ${emailPrefix}`;
    case 'cliente': return `Cliente ${emailPrefix}`;
    default: return emailPrefix;
  }
};

// Configuración del cliente Axios
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// Token management
let authToken = null;

export const setAuthToken = (token) => {
  authToken = token;
  if (token) {
    apiClient.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete apiClient.defaults.headers.common['Authorization'];
  }
};

// Interceptors
apiClient.interceptors.request.use(
  config => {
    if (authToken) config.headers.Authorization = `Bearer ${authToken}`;
    return config;
  },
  error => Promise.reject(error)
);

apiClient.interceptors.response.use(
  response => response,
  error => {
    if (error.response?.status === 401) setAuthToken(null);
    return Promise.reject(error);
  }
);

// =======================
// Servicios
// =======================

// Auth
export const authService = {
  register: async (userData) => {
    const res = await apiClient.post('/auth', { action: 'register', ...userData });
    if (res.data.token) setAuthToken(res.data.token);
    return res;
  },
  login: async (email, password) => {
    const res = await apiClient.post('/auth', { action: 'login', email, password });
    if (res.data.accessToken) setAuthToken(res.data.accessToken);

    if (res.data.user) {
      res.data.user = {
        ...res.data.user,
        full_name: res.data.user.full_name || res.data.user.fullName || getDefaultUserName(res.data.user.role, email),
        phone: res.data.user.phone || '+1234567890',
        address: res.data.user.address || 'Dirección no especificada',
        points: res.data.user.points || 0,
        level: res.data.user.level || 'bronce'
      };
    }
    return res;
  },
  getProfile: () => apiClient.post('/auth', { action: 'profile' }),
  validateRole: () => apiClient.post('/auth', { action: 'validate' }),
  getAllUsers: () => apiClient.post('/auth', { action: 'get-all-users' }),
  updateUserRole: (userId, newRole) => apiClient.post('/auth', { action: 'update-role', user_id: userId, new_role: newRole }),
  updateProfile: (userData) => apiClient.post('/auth', { action: 'update-profile', ...userData }),
  logout: () => setAuthToken(null)
};

// Orders
export const orderService = {
  createOrder: (orderData) => apiClient.post('/orders', orderData),
  getOrders: () => apiClient.get('/orders'),
  getOrder: (orderId) => apiClient.get(`/orders/${orderId}`),
  updateOrderStatus: (orderId, statusData) => apiClient.put(`/orders/${orderId}`, statusData),
};

// AI Analysis
export const aiService = {
  analyzePhoto: (photoData) =>
    apiClient.post('/ai-analysis', { photo_base64: photoData.base64, garment_type: photoData.garmentType, order_id: photoData.orderId }),
};

// QR
export const qrService = {
  generateQR: (orderData) =>
    apiClient.post('/qr-generator', { action: 'generate', ...orderData }),
  validateQR: (qrData) =>
    apiClient.post('/qr-generator', { action: 'validate', ...qrData }),
};

// Payments
export const paymentService = {
  createPaymentIntent: (paymentData) => apiClient.post('/payments/create-payment-intent', paymentData),
  confirmPayment: (paymentData) => apiClient.post('/payments/confirm-payment', paymentData),
  createCustomer: (customerData) => apiClient.post('/payments/create-customer', customerData),
  processRefund: (refundData) => apiClient.post('/payments/refund', refundData),
};

// WhatsApp
export const whatsappService = {
  sendOrderConfirmation: (data) => apiClient.post('/whatsapp', { action: 'send-order-confirmation', ...data }),
  sendStatusUpdate: (data) => apiClient.post('/whatsapp', { action: 'send-status-update', ...data }),
  sendDeliveryNotification: (data) => apiClient.post('/whatsapp', { action: 'send-delivery-notification', ...data }),
  sendPaymentConfirmation: (data) => apiClient.post('/whatsapp', { action: 'send-payment-confirmation', ...data }),
};

// Maps
export const mapsService = {
  geocodeAddress: (address) => apiClient.post('/maps', { action: 'geocode', address }),
  reverseGeocode: (coords) => apiClient.post('/maps', { action: 'reverse-geocode', lat: coords.lat, lng: coords.lng }),
  calculateRoute: (routeData) => apiClient.post('/maps', { action: 'calculate-route', ...routeData }),
};

// Gamification
export const gamificationService = {
  getUserPoints: () => apiClient.get('/gamification/points'),
  getRewards: () => apiClient.get('/gamification/rewards'),
  getLeaderboard: () => apiClient.get('/gamification/leaderboard'),
  redeemReward: (rewardId) => apiClient.post('/gamification/redeem', { rewardId }),
};

// Queue
export const queueService = {
  joinQueue: (userData) => apiClient.post('/queue', { action: 'join', ...userData }),
  getQueueStatus: () => apiClient.get('/queue'),
  leaveQueue: (userData) => apiClient.delete('/queue', { data: userData }),
  updateQueue: (updateData) => apiClient.put('/queue', updateData),
};

