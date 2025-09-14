import axios from 'axios';

// Real API Gateway URL with PostgreSQL backend
const API_BASE_URL = 'https://0fid3tl2ph.execute-api.us-east-1.amazonaws.com/dev';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000,
  headers: {
    'Content-Type': 'application/json',
  },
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

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    console.log(`🚀 Making ${config.method?.toUpperCase()} request to ${config.url}`);
    if (authToken) {
      config.headers.Authorization = `Bearer ${authToken}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => {
    console.log(`✅ Response received from ${response.config.url}`);
    return response;
  },
  (error) => {
    console.error('❌ API Error:', error.response?.data || error.message);
    if (error.response?.status === 401) {
      // Token expired, clear auth
      setAuthToken(null);
    }
    return Promise.reject(error);
  }
);

// REAL Authentication Service with PostgreSQL
export const authService = {
  register: async (userData) => {
    const response = await apiClient.post('/auth', {
      action: 'register',
      email: userData.email,
      password: userData.password,
      fullName: userData.fullName,
      role: userData.role || 'cliente',
      phone: userData.phone,
      address: userData.address
    });
    
    if (response.data.token) {
      setAuthToken(response.data.token);
    }
    
    return response;
  },

  login: async (email, password) => {
    const response = await apiClient.post('/auth', {
      action: 'login',
      email,
      password
    });
    
    if (response.data.accessToken) {
      setAuthToken(response.data.accessToken);
    }
    
    return response;
  },
  
  getProfile: () => 
    apiClient.post('/auth', { action: 'profile' }),
  
  validateRole: () =>
    apiClient.post('/auth', { action: 'validate' }),
  
  getAllUsers: () =>
    apiClient.post('/auth', { action: 'get-all-users' }),
  
  updateUserRole: (userId, newRole) =>
    apiClient.post('/auth', { action: 'update-role', user_id: userId, new_role: newRole }),
  
  updateProfile: (userData) =>
    apiClient.post('/auth', { action: 'update-profile', ...userData }),

  logout: () => {
    setAuthToken(null);
  }
};

// REAL Order Service with PostgreSQL
export const orderService = {
  createOrder: (orderData) => 
    apiClient.post('/orders', orderData),
  
  getOrders: () => 
    apiClient.get('/orders'),
  
  getOrder: (orderId) => 
    apiClient.get(`/orders/${orderId}`),
  
  updateOrderStatus: (orderId, statusData) => 
    apiClient.put(`/orders/${orderId}`, statusData),
};

// REAL AI Analysis Service
export const aiService = {
  analyzePhoto: (photoData) =>
    apiClient.post('/ai-analysis', {
      photo_base64: photoData.base64,
      garment_type: photoData.garmentType,
      order_id: photoData.orderId
    }),
};

// REAL QR Code Service
export const qrService = {
  generateQR: (orderData) =>
    apiClient.post('/qr-generator', {
      action: 'generate',
      order_id: orderData.orderId,
      client_id: orderData.clientId,
      total_amount: orderData.totalAmount,
      created_at: orderData.createdAt
    }),
  
  validateQR: (qrData) =>
    apiClient.post('/qr-generator', {
      action: 'validate',
      qr_code_string: qrData.qrString,
      scanner_user_id: qrData.scannerUserId,
      scanner_role: qrData.scannerRole
    }),
};

// REAL Stripe Payment Service
export const paymentService = {
  createPaymentIntent: (paymentData) =>
    apiClient.post('/payments/create-payment-intent', paymentData),
  
  confirmPayment: (paymentData) =>
    apiClient.post('/payments/confirm-payment', paymentData),
  
  createCustomer: (customerData) =>
    apiClient.post('/payments/create-customer', customerData),
  
  processRefund: (refundData) =>
    apiClient.post('/payments/refund', refundData),
};

// REAL WhatsApp Notification Service
export const whatsappService = {
  sendOrderConfirmation: (notificationData) =>
    apiClient.post('/whatsapp', {
      action: 'send-order-confirmation',
      ...notificationData
    }),
  
  sendStatusUpdate: (notificationData) =>
    apiClient.post('/whatsapp', {
      action: 'send-status-update',
      ...notificationData
    }),
  
  sendDeliveryNotification: (notificationData) =>
    apiClient.post('/whatsapp', {
      action: 'send-delivery-notification',
      ...notificationData
    }),
  
  sendPaymentConfirmation: (notificationData) =>
    apiClient.post('/whatsapp', {
      action: 'send-payment-confirmation',
      ...notificationData
    }),
};

// REAL Google Maps Service
export const mapsService = {
  geocodeAddress: (address) =>
    apiClient.post('/maps', {
      action: 'geocode',
      address: address
    }),
  
  reverseGeocode: (coordinates) =>
    apiClient.post('/maps', {
      action: 'reverse-geocode',
      lat: coordinates.lat,
      lng: coordinates.lng
    }),
  
  calculateRoute: (routeData) =>
    apiClient.post('/maps', {
      action: 'calculate-route',
      origin: routeData.origin,
      destination: routeData.destination,
      waypoints: routeData.waypoints,
      optimizeWaypoints: routeData.optimizeWaypoints
    }),
};

// REAL Gamification Service
export const gamificationService = {
  getUserPoints: () => 
    apiClient.get('/gamification/points'),
  
  getRewards: () => 
    apiClient.get('/gamification/rewards'),
  
  getLeaderboard: () => 
    apiClient.get('/gamification/leaderboard'),
  
  redeemReward: (rewardId) => 
    apiClient.post('/gamification/redeem', { rewardId }),
};

// REAL Queue Service
export const queueService = {
  joinQueue: (userData) => 
    apiClient.post('/queue', { action: 'join', ...userData }),
  
  getQueueStatus: () => 
    apiClient.get('/queue'),
  
  leaveQueue: (userData) => 
    apiClient.delete('/queue', { data: userData }),
  
  updateQueue: (updateData) =>
    apiClient.put('/queue', updateData),
};
