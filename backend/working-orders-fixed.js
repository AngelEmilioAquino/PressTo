// Working orders function with in-memory storage (will migrate to PostgreSQL later)
let orders = [];
let orderItems = [];
let orderHistory = [];
let queueEntries = [];
let orderCounter = 1;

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
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Orders service failed', details: error.message }) };
  }
};

function calculateDeliveryTime() {
  const now = new Date();
  const deliveryTime = new Date(now.getTime() + (48 * 60 * 60 * 1000));
  
  const hour = deliveryTime.getHours();
  if (hour < 9) {
    deliveryTime.setHours(9, 0, 0, 0);
  } else if (hour >= 18) {
    deliveryTime.setDate(deliveryTime.getDate() + 1);
    deliveryTime.setHours(9, 0, 0, 0);
  }
  
  const dayOfWeek = deliveryTime.getDay();
  if (dayOfWeek === 0) {
    deliveryTime.setDate(deliveryTime.getDate() + 1);
  } else if (dayOfWeek === 6) {
    deliveryTime.setDate(deliveryTime.getDate() + 2);
  }
  
  return deliveryTime;
}

async function createOrder(event, headers) {
  try {
    const { items, pickup_address, delivery_address, client_name, delivery_coordinates, delivery_fee, subtotal } = JSON.parse(event.body);
    
    const deliveryTime = calculateDeliveryTime();
    const itemsTotal = items.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
    const finalDeliveryFee = delivery_fee || 5.00;
    const totalAmount = itemsTotal + finalDeliveryFee;
    
    const qrCode = `PRESSTO-${String(orderCounter).padStart(3, '0')}`;
    
    // Create order
    const newOrder = {
      id: orderCounter,
      qr_code: qrCode,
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
      estimated_delivery: deliveryTime.toISOString(),
      processing_started: null,
      completed_at: null,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    };
    
    orders.push(newOrder);
    
    // Add items
    items.forEach(item => {
      orderItems.push({
        id: orderItems.length + 1,
        order_id: newOrder.id,
        garment_type: item.garment_type,
        quantity: item.quantity,
        price: item.price,
        special_instructions: item.special_instructions,
        ai_analysis: item.ai_analysis,
        image_url: item.image_url,
        created_at: new Date().toISOString()
      });
    });
    
    // Add to history
    orderHistory.push({
      id: orderHistory.length + 1,
      order_id: newOrder.id,
      status: 'recibido',
      changed_by_id: 'system',
      changed_by_name: 'Sistema',
      notes: `Pedido creado - Entrega estimada: ${deliveryTime.toLocaleDateString('es-ES', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
      })}`,
      created_at: new Date().toISOString()
    });
    
    // Add to queue
    const queuePosition = queueEntries.filter(q => q.status === 'waiting').length + 1;
    queueEntries.push({
      id: queueEntries.length + 1,
      order_id: newOrder.id,
      user_id: 'user-123',
      user_name: client_name,
      queue_number: queuePosition,
      status: 'waiting',
      estimated_time: new Date(Date.now() + (queuePosition * 15 * 60 * 1000)).toISOString(),
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString()
    });
    
    orderCounter++;
    
    // Generate QR code
    const qrData = `data:image/svg+xml;base64,${Buffer.from(`
      <svg width="200" height="200" xmlns="http://www.w3.org/2000/svg">
        <rect width="200" height="200" fill="white"/>
        <rect x="20" y="20" width="160" height="160" fill="none" stroke="black" stroke-width="2"/>
        <text x="100" y="50" text-anchor="middle" font-size="14" font-weight="bold">${qrCode}</text>
        <text x="100" y="70" text-anchor="middle" font-size="10">PressTo Lavandería</text>
        <text x="100" y="130" text-anchor="middle" font-size="8">Total: $${totalAmount.toFixed(2)}</text>
        <text x="100" y="150" text-anchor="middle" font-size="8">${deliveryTime.toLocaleDateString()}</text>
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
        order: {
          ...newOrder,
          items: items,
          queue_info: {
            in_queue: true,
            position: queuePosition,
            estimated_wait_time: queuePosition * 15,
            queue_status: queuePosition <= 3 ? 'next' : 'waiting',
            total_in_queue: queuePosition
          }
        },
        qrCode: qrData,
        delivery_info: {
          estimated_delivery: deliveryTime.toISOString(),
          delivery_date_formatted: deliveryTime.toLocaleDateString('es-ES', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
          }),
          business_days: 2,
          delivery_window: '9:00 AM - 6:00 PM'
        },
        message: `Pedido creado exitosamente. Posición en fila: ${queuePosition}`
      })
    };
    
  } catch (error) {
    console.error('Create order error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to create order' }) };
  }
}

async function getOrders(headers) {
  try {
    // Get user info from Authorization header
    const authHeader = headers.Authorization || headers.authorization;
    let userRole = 'cliente'; // default
    let userId = 'user-123'; // default
    
    if (authHeader) {
      try {
        const token = authHeader.replace('Bearer ', '');
        const payload = JSON.parse(Buffer.from(token, 'base64').toString());
        userRole = payload.role || 'cliente';
        userId = payload.userId || 'user-123';
      } catch (error) {
        console.log('Token decode error:', error);
        // Use defaults if token is invalid
      }
    }
    
    // Filter orders based on user role
    let filteredOrders = orders;
    if (userRole === 'cliente') {
      // Clients can only see their own orders
      filteredOrders = orders.filter(order => order.client_id === userId);
    }
    // Admin and employees can see all orders
    
    const ordersWithDetails = filteredOrders.map(order => {
      const items = orderItems.filter(item => item.order_id === order.id);
      const queueEntry = queueEntries.find(q => q.order_id === order.id);
      
      return {
        ...order,
        items: items,
        queue_info: queueEntry ? {
          in_queue: queueEntry.status === 'waiting',
          position: queueEntry.queue_number,
          estimated_wait_time: queueEntry.queue_number * 15,
          queue_status: queueEntry.status,
          total_in_queue: queueEntry.queue_number
        } : { in_queue: false, position: 0 },
        delivery_info: {
          estimated_delivery: order.estimated_delivery,
          delivery_date_formatted: order.estimated_delivery ? 
            new Date(order.estimated_delivery).toLocaleDateString('es-ES', {
              weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
            }) : null,
          hours_until_delivery: order.estimated_delivery ? 
            Math.max(0, Math.ceil((new Date(order.estimated_delivery) - new Date()) / (1000 * 60 * 60))) : 0,
          minutes_until_delivery: order.estimated_delivery ? 
            Math.max(0, Math.ceil((new Date(order.estimated_delivery) - new Date()) / (1000 * 60))) : 0,
          is_overdue: order.estimated_delivery ? new Date() > new Date(order.estimated_delivery) : false
        }
      };
    });
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        orders: ordersWithDetails,
        user_role: userRole,
        queue_summary: {
          total_active_orders: queueEntries.filter(q => q.status === 'waiting').length,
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
    const order = orders.find(o => o.id == orderId);
    
    if (!order) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
    }

    const items = orderItems.filter(item => item.order_id == orderId);
    const history = orderHistory.filter(h => h.order_id == orderId);
    const queueEntry = queueEntries.find(q => q.order_id == orderId);
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        order: {
          ...order,
          items: items,
          history: history,
          queue_info: queueEntry ? {
            in_queue: queueEntry.status === 'waiting',
            position: queueEntry.queue_number,
            estimated_wait_time: queueEntry.queue_number * 15,
            queue_status: queueEntry.status,
            total_in_queue: queueEntry.queue_number
          } : { in_queue: false, position: 0 },
          delivery_info: {
            estimated_delivery: order.estimated_delivery,
            delivery_date_formatted: order.estimated_delivery ? 
              new Date(order.estimated_delivery).toLocaleDateString('es-ES', {
                weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
              }) : null,
            hours_until_delivery: order.estimated_delivery ? 
              Math.max(0, Math.ceil((new Date(order.estimated_delivery) - new Date()) / (1000 * 60 * 60))) : 0,
            is_overdue: order.estimated_delivery ? new Date() > new Date(order.estimated_delivery) : false,
            delivery_window: '9:00 AM - 6:00 PM'
          }
        },
        real_time_updates: {
          last_updated: new Date().toISOString(),
          next_update_in: 300,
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
    const { status, notes, changed_by_name = 'Empleado PressTo' } = JSON.parse(event.body);
    
    const orderIndex = orders.findIndex(o => o.id == orderId);
    if (orderIndex === -1) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
    }

    const order = orders[orderIndex];
    
    if (status) {
      order.status = status;
      order.updated_at = new Date().toISOString();
      
      if (status === 'lavando' && !order.processing_started) {
        order.processing_started = new Date().toISOString();
      }
      if (status === 'entregado') {
        order.completed_at = new Date().toISOString();
      }
      
      // Add to history
      orderHistory.push({
        id: orderHistory.length + 1,
        order_id: order.id,
        status: status,
        changed_by_id: 'employee',
        changed_by_name: changed_by_name,
        notes: notes || `Estado actualizado a ${status} - ${new Date().toLocaleTimeString('es-ES')}`,
        created_at: new Date().toISOString()
      });
      
      // Update queue if completed
      if (status === 'entregado') {
        const queueIndex = queueEntries.findIndex(q => q.order_id == orderId);
        if (queueIndex !== -1) {
          queueEntries[queueIndex].status = 'completed';
          queueEntries[queueIndex].updated_at = new Date().toISOString();
        }
      }
    }
    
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
