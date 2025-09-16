let orders = [
  {
    id: '1',
    qr_code: 'PRESS-001',
    client_name: 'Cliente Demo',
    total_amount: '25.00',
    status: 'recibido',
    delivery_address: 'Calle 123, Ciudad',
    created_at: new Date().toISOString(),
    estimated_delivery: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString()
  },
  {
    id: '2', 
    qr_code: 'PRESS-002',
    client_name: 'María García',
    total_amount: '35.50',
    status: 'listo',
    delivery_address: 'Av. Principal 456',
    created_at: new Date().toISOString(),
    estimated_delivery: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
  }
];

// Queue management
let digitalQueue = [];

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
    const { httpMethod, pathParameters, path } = event;
    const orderId = pathParameters?.id;

    // Handle queue endpoints
    if (path && path.includes('/queue')) {
      return handleQueue(event, headers);
    }

    switch (httpMethod) {
      case 'GET':
        return orderId ? getOrder(orderId, headers) : getOrders(headers);
      case 'POST':
        return createOrder(event, headers);
      case 'PUT':
        return updateOrder(orderId, event, headers);
      default:
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }
  } catch (error) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: error.message }) };
  }
};

function handleQueue(event, headers) {
  const { httpMethod } = event;
  
  switch (httpMethod) {
    case 'GET':
      return getQueueStatus(headers);
    case 'POST':
      return joinQueue(event, headers);
    case 'DELETE':
      return leaveQueue(event, headers);
    default:
      return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
  }
}

function getQueueStatus(headers) {
  // Update queue positions and times
  digitalQueue = digitalQueue.map((item, index) => ({
    ...item,
    position: index + 1,
    estimatedWaitTime: (index + 1) * 15 // 15 minutes per person
  }));

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      success: true,
      queue: digitalQueue,
      totalInQueue: digitalQueue.length
    })
  };
}

function joinQueue(event, headers) {
  const { user_id, user_name } = JSON.parse(event.body || '{}');
  
  // Check if user already in queue
  const existingIndex = digitalQueue.findIndex(item => item.user_id === user_id);
  if (existingIndex !== -1) {
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: false,
        message: 'Ya estás en la fila',
        position: existingIndex + 1
      })
    };
  }

  // Add to queue
  const queueItem = {
    id: Date.now().toString(),
    user_id,
    user_name,
    joinedAt: new Date().toISOString(),
    position: digitalQueue.length + 1,
    estimatedWaitTime: (digitalQueue.length + 1) * 15
  };

  digitalQueue.push(queueItem);

  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      success: true,
      message: 'Te has unido a la fila digital',
      queueItem
    })
  };
}

function leaveQueue(event, headers) {
  const { user_id } = JSON.parse(event.body || '{}');
  
  digitalQueue = digitalQueue.filter(item => item.user_id !== user_id);
  
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      success: true,
      message: 'Has salido de la fila digital'
    })
  };
}

function getOrders(headers) {
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({
      success: true,
      orders: orders
    })
  };
}

function getOrder(orderId, headers) {
  const order = orders.find(o => o.id === orderId);
  if (!order) {
    return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
  }
  
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ success: true, order })
  };
}

function createOrder(event, headers) {
  const orderData = JSON.parse(event.body || '{}');
  const orderNumber = String(orders.length + 1).padStart(3, '0');
  
  const newOrder = {
    id: String(orders.length + 1),
    qr_code: `PRESS-${orderNumber}`,
    client_name: orderData.client_name || 'Cliente',
    total_amount: orderData.total_amount || '0.00',
    status: 'recibido',
    delivery_address: orderData.delivery_address || '',
    created_at: new Date().toISOString(),
    estimated_delivery: new Date(Date.now() + 48 * 60 * 60 * 1000).toISOString()
  };
  
  orders.push(newOrder);
  
  return {
    statusCode: 201,
    headers,
    body: JSON.stringify({ success: true, order: newOrder })
  };
}

function updateOrder(orderId, event, headers) {
  const updateData = JSON.parse(event.body || '{}');
  const orderIndex = orders.findIndex(o => o.id === orderId);
  
  if (orderIndex === -1) {
    return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
  }
  
  orders[orderIndex] = { ...orders[orderIndex], ...updateData };
  
  return {
    statusCode: 200,
    headers,
    body: JSON.stringify({ success: true, order: orders[orderIndex] })
  };
}
