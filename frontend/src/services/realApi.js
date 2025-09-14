import axios from 'axios';

// Real API Gateway URL
const API_BASE_URL = 'https://0fid3tl2ph.execute-api.us-east-1.amazonaws.com/dev';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  timeout: 30000, // Increased for AI processing
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor
apiClient.interceptors.request.use(
  (config) => {
    console.log(`🚀 Making ${config.method?.toUpperCase()} request to ${config.url}`);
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
    return Promise.reject(error);
  }
);

// Real Authentication Service
export const authService = {
  login: (email, password) => 
    apiClient.post('/auth', { action: 'login', email, password }),
  
  register: (userData) => 
    apiClient.post('/auth', { action: 'register', ...userData }),
  
  getProfile: () => 
    apiClient.get('/auth/profile'),
};

// Real Order Service with AI Analysis
export const orderService = {
  createOrder: (orderData) => 
    apiClient.post('/orders', orderData),
  
  getOrders: () => 
    apiClient.get('/orders'),
  
  getOrder: (orderId) => 
    apiClient.get(`/orders/${orderId}`),
  
  updateOrderStatus: (orderId, statusData) => 
    apiClient.put(`/orders/${orderId}`, statusData),
  
  // Real AI Analysis
  analyzePhoto: (photoData) =>
    apiClient.post('/ai-analysis', {
      photo_base64: photoData.base64,
      garment_type: photoData.garmentType,
      order_id: photoData.orderId
    }),
};

// Real QR Code Service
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

// Real Stripe Payment Service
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

// Real WhatsApp Notification Service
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

// Real Google Maps Service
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
  
  getDistanceMatrix: (matrixData) =>
    apiClient.post('/maps', {
      action: 'get-distance-matrix',
      origins: matrixData.origins,
      destinations: matrixData.destinations
    }),
  
  findNearbyPlaces: (searchData) =>
    apiClient.post('/maps', {
      action: 'find-nearby-places',
      lat: searchData.lat,
      lng: searchData.lng,
      radius: searchData.radius,
      type: searchData.type
    }),
};

// Real Gamification Service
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

// Real Queue Service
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

// Real WebSocket Service for Real-time Updates
export class RealTimeService {
  constructor() {
    this.ws = null;
    this.reconnectAttempts = 0;
    this.maxReconnectAttempts = 5;
    this.reconnectInterval = 5000;
  }

  connect(userId, role, orderId = 'all') {
    const wsUrl = `wss://your-websocket-api-id.execute-api.us-east-1.amazonaws.com/dev?userId=${userId}&role=${role}&orderId=${orderId}`;
    
    this.ws = new WebSocket(wsUrl);
    
    this.ws.onopen = () => {
      console.log('🔌 WebSocket connected');
      this.reconnectAttempts = 0;
    };
    
    this.ws.onmessage = (event) => {
      const data = JSON.parse(event.data);
      console.log('📨 Real-time update received:', data);
      this.handleMessage(data);
    };
    
    this.ws.onclose = () => {
      console.log('🔌 WebSocket disconnected');
      this.attemptReconnect(userId, role, orderId);
    };
    
    this.ws.onerror = (error) => {
      console.error('❌ WebSocket error:', error);
    };
  }

  handleMessage(data) {
    switch (data.type) {
      case 'ORDER_STATUS_UPDATE':
        this.onOrderStatusUpdate?.(data);
        break;
      case 'NOTIFICATION':
        this.onNotification?.(data);
        break;
      case 'GLOBAL_ORDER_UPDATE':
        this.onGlobalOrderUpdate?.(data);
        break;
      default:
        console.log('Unknown message type:', data.type);
    }
  }

  attemptReconnect(userId, role, orderId) {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      console.log(`🔄 Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts})`);
      
      setTimeout(() => {
        this.connect(userId, role, orderId);
      }, this.reconnectInterval);
    }
  }

  sendMessage(message) {
    if (this.ws && this.ws.readyState === WebSocket.OPEN) {
      this.ws.send(JSON.stringify(message));
    }
  }

  updateOrderStatus(orderId, newStatus, updatedBy, notes) {
    this.sendMessage({
      action: 'updateOrderStatus',
      orderId,
      newStatus,
      updatedBy,
      notes
    });
  }

  sendNotification(targetUserId, targetRole, message, type) {
    this.sendMessage({
      action: 'sendNotification',
      targetUserId,
      targetRole,
      message,
      type
    });
  }

  disconnect() {
    if (this.ws) {
      this.ws.close();
      this.ws = null;
    }
  }
}

// Export singleton instance
export const realTimeService = new RealTimeService();
