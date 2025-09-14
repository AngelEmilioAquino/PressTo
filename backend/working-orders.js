// Working orders function with realistic delivery times and auto-queue
let orders = [];
let orderCounter = 1;
let digitalQueue = [];

exports.handler = async (event) => {
  const headers = {
    'Access-Control-Allow-Origin': '*',
    'Access-Control-Allow-Headers': 'Content-Type,Authorization,X-Requested-With',
    'Access-Control-Allow-Methods': 'GET,POST,PUT,DELETE,OPTIONS',
    'Access-Control-Max-Age': '86400'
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
        return await createOrder(event, headers);
      case 'PUT':
        return await updateOrder(orderId, event, headers);
      default:
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }
  } catch (error) {
    console.error('Orders error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Orders service failed' }) };
  }
};

function calculateDeliveryTime() {
  const now = new Date();
  // Add 48 hours (2 days)
  const deliveryTime = new Date(now.getTime() + (48 * 60 * 60 * 1000));
  
  // Set to business hours (9 AM - 6 PM)
  const hour = deliveryTime.getHours();
  if (hour < 9) {
    deliveryTime.setHours(9, 0, 0, 0);
  } else if (hour >= 18) {
    deliveryTime.setDate(deliveryTime.getDate() + 1);
    deliveryTime.setHours(9, 0, 0, 0);
  }
  
  // Skip weekends (Saturday = 6, Sunday = 0)
  const dayOfWeek = deliveryTime.getDay();
  if (dayOfWeek === 0) { // Sunday
    deliveryTime.setDate(deliveryTime.getDate() + 1);
  } else if (dayOfWeek === 6) { // Saturday
    deliveryTime.setDate(deliveryTime.getDate() + 2);
  }
  
  return deliveryTime.toISOString();
}

function calculateQueuePosition(orderTime) {
  // Calculate position based on order creation time
  const orderDate = new Date(orderTime);
  const now = new Date();
  
  // Orders created in the last 4 hours are in active queue
  const fourHoursAgo = new Date(now.getTime() - (4 * 60 * 60 * 1000));
  
  if (orderDate > fourHoursAgo) {
    // Recent orders - calculate position based on creation time
    const recentOrders = orders.filter(o => new Date(o.created_at) > fourHoursAgo);
    const position = recentOrders.findIndex(o => o.created_at === orderTime) + 1;
    
    return {
      in_queue: true,
      position: position,
      estimated_wait_time: position * 15, // 15 minutes per order
      queue_status: position <= 3 ? 'next' : position <= 10 ? 'waiting' : 'delayed',
      total_in_queue: recentOrders.length
    };
  } else {
    // Older orders - either completed or in processing
    return {
      in_queue: false,
      position: 0,
      estimated_wait_time: 0,
      queue_status: 'processing',
      total_in_queue: 0
    };
  }
}

async function createOrder(event, headers) {
  try {
    const { items, pickup_address, delivery_address, client_name, delivery_coordinates, delivery_fee, subtotal } = JSON.parse(event.body);
    
    const now = new Date();
    const deliveryTime = calculateDeliveryTime();
    
    // Calculate total amount
    const itemsTotal = items.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
    const finalDeliveryFee = delivery_fee || 5.00;
    const totalAmount = itemsTotal + finalDeliveryFee;
    
    // Create order
    const newOrder = {
      id: `order-${orderCounter}`,
      qr_code: `PRESSTO-${String(orderCounter).padStart(3, '0')}`,
      client_id: 'user-123',
      client_name: client_name || 'Cliente',
      status: 'recibido',
      payment_status: 'pending',
      subtotal: itemsTotal.toFixed(2),
      delivery_fee: finalDeliveryFee.toFixed(2),
      total_amount: totalAmount.toFixed(2),
      pickup_address: pickup_address,
      delivery_address: delivery_address,
      delivery_coordinates: delivery_coordinates,
      items: items,
      estimated_delivery: deliveryTime,
      created_at: now.toISOString(),
      updated_at: now.toISOString(),
      processing_started: null,
      completed_at: null,
      history: [
        {
          id: '1',
          status: 'recibido',
          created_at: now.toISOString(),
          changed_by_name: 'Sistema',
          notes: `Pedido creado - Entrega estimada: ${new Date(deliveryTime).toLocaleDateString('es-ES', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          })}`
        }
      ]
    };

    // Auto-add to queue
    const queueInfo = calculateQueuePosition(newOrder.created_at);
    newOrder.queue_info = queueInfo;

    orders.push(newOrder);
    orderCounter++;

    // Generate realistic QR code data
    const qrData = `data:image/svg+xml;base64,${Buffer.from(`
      <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="200" fill="white"/>
        <rect x="20" y="20" width="160" height="160" fill="none" stroke="black" stroke-width="2"/>
        <text x="100" y="50" text-anchor="middle" font-size="14" font-weight="bold">${newOrder.qr_code}</text>
        <text x="100" y="70" text-anchor="middle" font-size="10">PressTo Lavandería</text>
        <text x="100" y="130" text-anchor="middle" font-size="8">Total: $${newOrder.total_amount}</text>
        <text x="100" y="150" text-anchor="middle" font-size="8">${new Date(deliveryTime).toLocaleDateString()}</text>
        <rect x="40" y="80" width="120" height="40" fill="black"/>
        <rect x="45" y="85" width="110" height="30" fill="white"/>
        <text x="100" y="105" text-anchor="middle" font-size="8">Escanear para detalles</text>
      </svg>
    `).toString('base64')}`;

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        success: true,
        order: newOrder,
        qrCode: qrData,
        delivery_info: {
          estimated_delivery: deliveryTime,
          delivery_date_formatted: new Date(deliveryTime).toLocaleDateString('es-ES', {
            weekday: 'long',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: '2-digit',
            minute: '2-digit'
          }),
          business_days: 2,
          delivery_window: '9:00 AM - 6:00 PM'
        },
        queue_info: queueInfo,
        message: `Pedido creado exitosamente. ${queueInfo.in_queue ? `Posición en fila: ${queueInfo.position}` : 'En procesamiento'}`
      })
    };

  } catch (error) {
    console.error('Create order error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to create order' }) };
  }
}

async function getOrders(headers) {
  try {
    // Update queue info for all orders
    const updatedOrders = orders.map(order => ({
      ...order,
      queue_info: calculateQueuePosition(order.created_at),
      delivery_info: {
        estimated_delivery: order.estimated_delivery,
        delivery_date_formatted: new Date(order.estimated_delivery).toLocaleDateString('es-ES', {
          weekday: 'long',
          year: 'numeric',
          month: 'long',
          day: 'numeric',
          hour: '2-digit',
          minute: '2-digit'
        }),
        hours_until_delivery: Math.max(0, Math.ceil((new Date(order.estimated_delivery) - new Date()) / (1000 * 60 * 60))),
        is_overdue: new Date() > new Date(order.estimated_delivery)
      }
    }));

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        orders: updatedOrders,
        queue_summary: {
          total_active_orders: updatedOrders.filter(o => o.queue_info.in_queue).length,
          average_wait_time: 15,
          next_processing_time: new Date(Date.now() + (15 * 60 * 1000)).toISOString()
        }
      })
    };
  } catch (error) {
    console.error('Get orders error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to get orders' }) };
  }
}

async function getOrder(orderId, headers) {
  try {
    const order = orders.find(o => o.id === orderId);
    
    if (!order) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
    }

    // Update queue info
    const queueInfo = calculateQueuePosition(order.created_at);
    const deliveryInfo = {
      estimated_delivery: order.estimated_delivery,
      delivery_date_formatted: new Date(order.estimated_delivery).toLocaleDateString('es-ES', {
        weekday: 'long',
        year: 'numeric',
        month: 'long',
        day: 'numeric',
        hour: '2-digit',
        minute: '2-digit'
      }),
      hours_until_delivery: Math.max(0, Math.ceil((new Date(order.estimated_delivery) - new Date()) / (1000 * 60 * 60))),
      is_overdue: new Date() > new Date(order.estimated_delivery),
      delivery_window: '9:00 AM - 6:00 PM'
    };

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        order: {
          ...order,
          queue_info: queueInfo,
          delivery_info: deliveryInfo
        },
        items: order.items,
        history: order.history,
        real_time_updates: {
          last_updated: new Date().toISOString(),
          next_update_in: 300, // 5 minutes
          tracking_active: true
        }
      })
    };
  } catch (error) {
    console.error('Get order error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to get order' }) };
  }
}

async function updateOrder(orderId, event, headers) {
  try {
    const { status, notes } = JSON.parse(event.body);
    
    const orderIndex = orders.findIndex(o => o.id === orderId);
    if (orderIndex === -1) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
    }

    const order = orders[orderIndex];
    const now = new Date();
    
    if (status) {
      order.status = status;
      order.updated_at = now.toISOString();
      
      // Update processing timestamps
      if (status === 'lavando' && !order.processing_started) {
        order.processing_started = now.toISOString();
      }
      if (status === 'entregado') {
        order.completed_at = now.toISOString();
      }
      
      // Add to history with realistic timestamps
      order.history.push({
        id: String(order.history.length + 1),
        status: status,
        created_at: now.toISOString(),
        changed_by_name: 'Empleado PressTo',
        notes: notes || `Estado actualizado a ${status} - ${now.toLocaleTimeString('es-ES')}`
      });
    }

    // Update queue info
    order.queue_info = calculateQueuePosition(order.created_at);

    orders[orderIndex] = order;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        order: order,
        message: `Pedido actualizado exitosamente a ${status}`,
        next_expected_update: status === 'entregado' ? null : new Date(Date.now() + (2 * 60 * 60 * 1000)).toISOString()
      })
    };

  } catch (error) {
    console.error('Update order error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to update order' }) };
  }
}
