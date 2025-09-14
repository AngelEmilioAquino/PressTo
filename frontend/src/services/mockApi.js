// Mock API for testing without backend
const delay = (ms) => new Promise(resolve => setTimeout(resolve, ms));

// Mock data storage
let mockUsers = [
  {
    id: '1',
    cognito_id: 'mock-client-1',
    email: 'cliente@pressto.com',
    full_name: 'Huascar Cliente',
    role: 'cliente',
    points: 450,
    level: 'plata'
  },
  {
    id: '2',
    cognito_id: 'mock-employee-1',
    email: 'empleado@pressto.com',
    full_name: 'Ana Empleada',
    role: 'empleado',
    points: 0,
    level: 'bronce'
  },
  {
    id: '3',
    cognito_id: 'mock-delivery-1',
    email: 'delivery@pressto.com',
    full_name: 'Luis Delivery',
    role: 'delivery',
    points: 0,
    level: 'bronce'
  },
  {
    id: '4',
    cognito_id: 'mock-admin-1',
    email: 'admin@pressto.com',
    full_name: 'Santa Admin',
    role: 'admin',
    points: 0,
    level: 'bronce'
  }
];

let mockOrders = [
  {
    id: '1',
    qr_code: 'PRESSTO-001',
    client_id: '1',
    client_name: 'Juan Cliente',
    status: 'lavando',
    total_amount: '25.00',
    created_at: new Date().toISOString(),
    estimated_delivery: new Date(Date.now() + 2 * 60 * 60 * 1000).toISOString()
  },
  {
    id: '2',
    qr_code: 'PRESSTO-002',
    client_id: '1',
    client_name: 'Juan Cliente',
    status: 'listo',
    total_amount: '18.50',
    created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  }
];

let mockRewards = [
  {
    id: '1',
    name: 'Descuento Bronce',
    description: '5% de descuento en tu próximo pedido',
    points_required: 100,
    discount_percentage: 5,
    can_redeem: true
  },
  {
    id: '2',
    name: 'Descuento Plata',
    description: '10% de descuento en tu próximo pedido',
    points_required: 500,
    discount_percentage: 10,
    can_redeem: false
  }
];

let mockTransactions = [
  {
    id: '1',
    points: 10,
    description: 'Pedido creado',
    created_at: new Date().toISOString()
  },
  {
    id: '2',
    points: 50,
    description: 'Pedido completado',
    created_at: new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString()
  }
];

// Mock API functions
export const mockAuthService = {
  login: async (email, password) => {
    await delay(1000);
    const user = mockUsers.find(u => u.email === email);
    if (user && password === 'password123') {
      return {
        data: {
          accessToken: 'mock-token-' + user.id,
          user: user
        }
      };
    }
    throw new Error('Invalid credentials');
  },

  register: async (userData) => {
    await delay(1000);
    const newUser = {
      id: String(mockUsers.length + 1),
      cognito_id: 'mock-user-' + (mockUsers.length + 1),
      email: userData.email,
      full_name: userData.fullName,
      role: userData.role || 'cliente',
      points: 0,
      level: 'bronce'
    };
    mockUsers.push(newUser);
    return { data: { user: newUser } };
  },

  getProfile: async () => {
    await delay(500);
    return { data: { user: mockUsers[0] } };
  }
};

export const mockOrderService = {
  createOrder: async (orderData) => {
    await delay(1000);
    const newOrder = {
      id: String(mockOrders.length + 1),
      qr_code: `PRESSTO-${String(mockOrders.length + 1).padStart(3, '0')}`,
      client_id: '1',
      client_name: 'Juan Cliente',
      status: 'recibido',
      total_amount: orderData.totalAmount,
      created_at: new Date().toISOString(),
      estimated_delivery: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString()
    };
    mockOrders.push(newOrder);
    return { data: { order: newOrder, qrCode: 'data:image/png;base64,mock-qr' } };
  },

  getOrders: async () => {
    await delay(500);
    return { data: { orders: mockOrders } };
  },

  getOrder: async (orderId) => {
    await delay(500);
    const order = mockOrders.find(o => o.id === orderId);
    return {
      data: {
        order: order,
        items: [
          { id: '1', garment_type: 'Camisa', quantity: 2, price: '6.00' },
          { id: '2', garment_type: 'Pantalón', quantity: 1, price: '4.00' }
        ],
        history: [
          { id: '1', status: 'recibido', created_at: order.created_at, changed_by_name: 'Sistema' },
          { id: '2', status: order.status, created_at: new Date().toISOString(), changed_by_name: 'María Empleada' }
        ]
      }
    };
  },

  updateOrderStatus: async (orderId, statusData) => {
    await delay(500);
    const order = mockOrders.find(o => o.id === orderId);
    if (order) {
      order.status = statusData.status;
    }
    return { data: { message: 'Status updated successfully' } };
  }
};

export const mockGamificationService = {
  getUserPoints: async () => {
    await delay(500);
    return {
      data: {
        points: 450,
        level: 'plata',
        transactions: mockTransactions,
        activeCoupons: [
          {
            id: '1',
            code: 'PRESSTO10OFF',
            reward_name: 'Descuento Bronce',
            discount_percentage: 5,
            expires_at: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString()
          }
        ]
      }
    };
  },

  getRewards: async () => {
    await delay(500);
    return {
      data: {
        userPoints: 450,
        rewards: mockRewards
      }
    };
  },

  getLeaderboard: async () => {
    await delay(500);
    return {
      data: {
        leaderboard: [
          { rank: 1, full_name: 'Juan Cliente', level: 'oro', points: 1250 },
          { rank: 2, full_name: 'Ana García', level: 'plata', points: 890 },
          { rank: 3, full_name: 'Carlos López', level: 'plata', points: 650 },
          { rank: 4, full_name: 'María Rodríguez', level: 'bronce', points: 320 }
        ]
      }
    };
  },

  redeemReward: async (rewardId) => {
    await delay(1000);
    return {
      data: {
        couponCode: 'PRESSTO' + Math.random().toString(36).substr(2, 8).toUpperCase(),
        expiresAt: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString(),
        discount: 5
      }
    };
  }
};
