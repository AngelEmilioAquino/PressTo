const { Pool } = require('pg');

const pool = new Pool({
  host: process.env.DB_HOST,
  database: 'pressto_dev',
  user: 'postgres',
  password: process.env.DB_PASSWORD,
  port: 5432,
  ssl: { rejectUnauthorized: false }
});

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
        return orderId ? await getOrder(orderId, event.headers, headers) : await getOrders(event.headers, headers);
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

async function createOrder(event, headers) {
  try {
    const { items, pickup_address, delivery_address, client_name, delivery_coordinates, delivery_fee, subtotal } = JSON.parse(event.body);
    
    const deliveryTime = new Date(Date.now() + (48 * 60 * 60 * 1000));
    const itemsTotal = items.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
    const finalDeliveryFee = delivery_fee || 5.00;
    const totalAmount = itemsTotal + finalDeliveryFee;
    
    // Insert order
    const orderResult = await pool.query(`
      INSERT INTO orders (client_name, status, payment_status, subtotal, delivery_fee, total_amount, 
                         pickup_address, delivery_address, delivery_coordinates, estimated_delivery, created_at)
      VALUES ($1, 'recibido', 'pending', $2, $3, $4, $5, $6, $7, $8, NOW())
      RETURNING *
    `, [
      client_name || 'Cliente',
      itemsTotal.toFixed(2),
      finalDeliveryFee.toFixed(2),
      totalAmount.toFixed(2),
      pickup_address,
      delivery_address,
      JSON.stringify(delivery_coordinates),
      deliveryTime
    ]);

    const order = orderResult.rows[0];
    const qrCode = `PRESSTO-${String(order.id).padStart(3, '0')}`;
    
    // Update QR code
    await pool.query('UPDATE orders SET qr_code = $1 WHERE id = $2', [qrCode, order.id]);
    order.qr_code = qrCode;

    // Insert items
    for (const item of items) {
      await pool.query(`
        INSERT INTO order_items (order_id, garment_type, quantity, price, special_instructions, ai_analysis, image_url)
        VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        order.id,
        item.garment_type,
        item.quantity,
        item.price,
        item.special_instructions,
        item.ai_analysis,
        item.image_url
      ]);
    }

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
          ...order,
          items: items
        },
        qrCode: qrData,
        message: `Pedido creado exitosamente: ${qrCode}`
      })
    };
    
  } catch (error) {
    console.error('Create order error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to create order' }) };
  }
}

async function getOrders(requestHeaders, headers) {
  try {
    let userRole = 'cliente';
    let userId = null;
    
    const authHeader = requestHeaders.Authorization || requestHeaders.authorization;
    if (authHeader) {
      try {
        const token = authHeader.replace('Bearer ', '');
        const payload = JSON.parse(Buffer.from(token, 'base64').toString());
        userRole = payload.role || 'cliente';
        userId = payload.userId;
      } catch (error) {
        console.log('Token decode error:', error);
      }
    }
    
    let query = `
      SELECT o.*, 
             json_agg(
               json_build_object(
                 'id', oi.id,
                 'garment_type', oi.garment_type,
                 'quantity', oi.quantity,
                 'price', oi.price,
                 'special_instructions', oi.special_instructions
               )
             ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
    `;
    
    let params = [];
    if (userRole === 'cliente' && userId) {
      query += ' WHERE o.client_id = $1';
      params = [userId];
    }
    
    query += ' GROUP BY o.id ORDER BY o.created_at DESC';
    
    const result = await pool.query(query, params);
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        orders: result.rows,
        user_role: userRole
      })
    };
    
  } catch (error) {
    console.error('Get orders error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to get orders' }) };
  }
}

async function getOrder(orderId, requestHeaders, headers) {
  try {
    const result = await pool.query(`
      SELECT o.*, 
             json_agg(
               json_build_object(
                 'id', oi.id,
                 'garment_type', oi.garment_type,
                 'quantity', oi.quantity,
                 'price', oi.price,
                 'special_instructions', oi.special_instructions
               )
             ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.id = $1
      GROUP BY o.id
    `, [orderId]);
    
    if (result.rows.length === 0) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        order: result.rows[0]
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
    
    const result = await pool.query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING *',
      [status, orderId]
    );

    if (result.rows.length === 0) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
    }
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        order: result.rows[0],
        message: `Pedido actualizado a ${status}`
      })
    };
    
  } catch (error) {
    console.error('Update order error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to update order' }) };
  }
}
