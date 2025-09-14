// Orders management function
exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS'
  };

  if (event.httpMethod === 'OPTIONS') {
    return { statusCode: 200, headers, body: '' };
  }

  try {
    const { httpMethod, pathParameters } = event;
    const orderId = pathParameters?.id;

    switch (httpMethod) {
      case 'GET':
        return orderId ? await getOrder(orderId, headers) : await getOrders(headers);
      case 'POST':
        return await createOrder(JSON.parse(event.body), headers);
      case 'PUT':
        return await updateOrder(orderId, JSON.parse(event.body), headers);
      default:
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }
  } catch (error) {
    console.error('Orders error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Internal server error' }) };
  }
};

// Mock database - in production this would be PostgreSQL
let mockOrders = [
  {
    id: '1',
    qr_code: 'PRESSTO-001',
    client_id: 'cliente-1',
    client_name: 'Juan Cliente',
    status: 'recibido',
    total_amount: '25.00',
    items: [
      { id: '1', garment_type: 'Camisa', quantity: 2, price: '6.00', ai_analysis: null },
      { id: '2', garment_type: 'Pantalón', quantity: 1, price: '4.00', ai_analysis: null }
    ],
    photos: [],
    pickup_address: 'Av. Principal 123, Santo Domingo',
    delivery_address: 'Av. Principal 123, Santo Domingo',
    created_at: new Date().toISOString(),
    estimated_delivery: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    history: [
      { id: '1', status: 'recibido', created_at: new Date().toISOString(), changed_by_name: 'Sistema', notes: 'Pedido recibido' }
    ]
  }
];

async function getOrders(headers) {
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ orders: mockOrders })
  };
}

async function getOrder(orderId, headers) {
  const order = mockOrders.find(o => o.id === orderId);
  if (!order) {
    return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
  }

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      order: order,
      items: order.items,
      history: order.history
    })
  };
}

async function createOrder(orderData, headers) {
  const newOrder = {
    id: String(mockOrders.length + 1),
    qr_code: `PRESSTO-${String(mockOrders.length + 1).padStart(3, '0')}`,
    client_id: orderData.client_id || 'cliente-1',
    client_name: orderData.client_name || 'Cliente',
    status: 'recibido',
    total_amount: orderData.total_amount || '0.00',
    items: orderData.items || [],
    photos: orderData.photos || [],
    pickup_address: orderData.pickup_address,
    delivery_address: orderData.delivery_address,
    created_at: new Date().toISOString(),
    estimated_delivery: new Date(Date.now() + 4 * 60 * 60 * 1000).toISOString(),
    history: [
      { id: '1', status: 'recibido', created_at: new Date().toISOString(), changed_by_name: 'Sistema', notes: 'Pedido creado' }
    ]
  };

  // Process photos with AI analysis
  if (orderData.photos && orderData.photos.length > 0) {
    newOrder.ai_analysis = await analyzePhotos(orderData.photos);
  }

  mockOrders.push(newOrder);

  // Generate QR code data
  const qrData = `data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==`;

  return {
    statusCode: 201,
    headers,
    body: JSON.stringify({
      order: newOrder,
      qrCode: qrData
    })
  };
}

async function updateOrder(orderId, updateData, headers) {
  const orderIndex = mockOrders.findIndex(o => o.id === orderId);
  if (orderIndex === -1) {
    return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
  }

  const order = mockOrders[orderIndex];
  
  // Update status
  if (updateData.status) {
    order.status = updateData.status;
    order.history.push({
      id: String(order.history.length + 1),
      status: updateData.status,
      created_at: new Date().toISOString(),
      changed_by_name: updateData.changed_by || 'Empleado',
      notes: updateData.notes || `Estado cambiado a ${updateData.status}`
    });
  }

  // Add photos and AI analysis
  if (updateData.photos) {
    order.photos = [...(order.photos || []), ...updateData.photos];
    const aiAnalysis = await analyzePhotos(updateData.photos);
    order.ai_analysis = { ...order.ai_analysis, ...aiAnalysis };
  }

  mockOrders[orderIndex] = order;

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ order: order })
  };
}

async function analyzePhotos(photos) {
  // Mock AI analysis - in production this would use AWS Rekognition
  const analysis = {};
  
  photos.forEach((photo, index) => {
    analysis[`photo_${index}`] = {
      stains_detected: Math.random() > 0.5,
      stain_types: ['grease', 'dirt', 'food'].filter(() => Math.random() > 0.7),
      fabric_type: ['cotton', 'polyester', 'silk', 'wool'][Math.floor(Math.random() * 4)],
      color_dominant: ['white', 'blue', 'black', 'red'][Math.floor(Math.random() * 4)],
      damage_level: ['none', 'light', 'moderate', 'heavy'][Math.floor(Math.random() * 4)],
      recommended_treatment: 'standard_wash',
      confidence_score: 0.85 + Math.random() * 0.15
    };
  });

  return analysis;
}
