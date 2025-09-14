const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const QRCode = require('qrcode');
const crypto = require('crypto');

// PostgreSQL connection
const pool = new Pool({
  host: process.env.DB_HOST,
  port: 5432,
  database: 'pressto',
  user: 'pressto_admin',
  password: process.env.DB_PASSWORD,
  ssl: { rejectUnauthorized: false }
});

const JWT_SECRET = process.env.JWT_SECRET || 'pressto-jwt-secret-key';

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
        return orderId ? await getOrder(orderId, event, headers) : await getOrders(event, headers);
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

async function createOrder(event, headers) {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const { items, pickup_address, delivery_address, photos, ai_analysis } = JSON.parse(event.body);
    
    // Start transaction
    const client = await pool.connect();
    await client.query('BEGIN');

    try {
      // Generate order ID and QR code
      const orderId = uuidv4();
      const qrCode = `PRESSTO-${Date.now().toString().slice(-6)}`;
      
      // Calculate total amount
      const totalAmount = items.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
      
      // Create order
      const orderResult = await client.query(`
        INSERT INTO orders (id, qr_code, client_id, status, total_amount, pickup_address, delivery_address, estimated_delivery, created_at)
        VALUES ($1, $2, $3, 'recibido', $4, $5, $6, NOW() + INTERVAL '4 hours', NOW())
        RETURNING *
      `, [orderId, qrCode, decoded.userId, totalAmount, pickup_address, delivery_address]);

      const order = orderResult.rows[0];

      // Add order items
      for (const item of items) {
        const itemId = uuidv4();
        await client.query(`
          INSERT INTO order_items (id, order_id, garment_type, quantity, price, special_instructions, ai_analysis)
          VALUES ($1, $2, $3, $4, $5, $6, $7)
        `, [itemId, orderId, item.garment_type, item.quantity, item.price, item.special_instructions, JSON.stringify(item.ai_analysis)]);
      }

      // Add status history
      await client.query(`
        INSERT INTO order_status_history (id, order_id, status, changed_by, notes, created_at)
        VALUES ($1, $2, 'recibido', $3, 'Pedido creado por el cliente', NOW())
      `, [uuidv4(), orderId, decoded.userId]);

      // Award points to user
      await client.query(`
        UPDATE users SET points = points + $1 WHERE id = $2
      `, [Math.floor(totalAmount), decoded.userId]);

      // Add point transaction
      await client.query(`
        INSERT INTO point_transactions (id, user_id, order_id, points, transaction_type, description, created_at)
        VALUES ($1, $2, $3, $4, 'earned', 'Puntos por crear pedido', NOW())
      `, [uuidv4(), decoded.userId, orderId, Math.floor(totalAmount)]);

      // Generate secure QR code data
      const qrData = {
        order_id: orderId,
        client_id: decoded.userId,
        total_amount: totalAmount,
        created_at: new Date().toISOString(),
        timestamp: Date.now(),
        verification_hash: crypto.createHash('sha256').update(`${orderId}-${decoded.userId}-${totalAmount}`).digest('hex').substring(0, 16)
      };
      
      const qrString = JSON.stringify(qrData);
      const humanCode = `PRESSTO-${orderId.slice(-6).toUpperCase()}-${Date.now().toString().slice(-4)}`;
      
      // Generate QR code image
      const qrCodeDataURL = await QRCode.toDataURL(qrString, {
        errorCorrectionLevel: 'H',
        width: 256,
        color: {
          dark: '#000000',
          light: '#FFFFFF'
        }
      });

      await client.query('COMMIT');
      client.release();

      return {
        statusCode: 201,
        headers,
        body: JSON.stringify({
          success: true,
          order: {
            ...order,
            qr_code: humanCode
          },
          qrCode: qrString,
          qrCodeImage: qrCodeDataURL,
          humanCode: humanCode,
          message: 'Order created successfully'
        })
      };

    } catch (error) {
      await client.query('ROLLBACK');
      client.release();
      throw error;
    }

  } catch (error) {
    console.error('Create order error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to create order' }) };
  }
}

async function getOrders(event, headers) {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    const decoded = jwt.verify(token, JWT_SECRET);
    
    let query = `
      SELECT o.*, u.full_name as client_name,
             COUNT(oi.id) as item_count
      FROM orders o
      LEFT JOIN users u ON o.client_id = u.id
      LEFT JOIN order_items oi ON o.id = oi.order_id
    `;
    let params = [];

    // Filter by role
    if (decoded.role === 'cliente') {
      query += ' WHERE o.client_id = $1';
      params.push(decoded.userId);
    } else if (decoded.role === 'empleado') {
      query += ' WHERE o.status IN ($1, $2, $3, $4)';
      params.push('recibido', 'lavando', 'secando', 'planchado');
    } else if (decoded.role === 'delivery') {
      query += ' WHERE o.status IN ($1, $2)';
      params.push('listo', 'en_camino');
    }
    // Admin sees all orders

    query += ' GROUP BY o.id, u.full_name ORDER BY o.created_at DESC';

    const result = await pool.query(query, params);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        orders: result.rows
      })
    };

  } catch (error) {
    console.error('Get orders error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to get orders' }) };
  }
}

async function getOrder(orderId, event, headers) {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    const decoded = jwt.verify(token, JWT_SECRET);

    // Get order details
    const orderResult = await pool.query(`
      SELECT o.*, u.full_name as client_name, u.phone as client_phone, u.address as client_address
      FROM orders o
      LEFT JOIN users u ON o.client_id = u.id
      WHERE o.id = $1
    `, [orderId]);

    if (orderResult.rows.length === 0) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
    }

    const order = orderResult.rows[0];

    // Check permissions
    if (decoded.role === 'cliente' && order.client_id !== decoded.userId) {
      return { statusCode: 403, headers, body: JSON.stringify({ error: 'Access denied' }) };
    }

    // Get order items
    const itemsResult = await pool.query(`
      SELECT * FROM order_items WHERE order_id = $1
    `, [orderId]);

    // Get status history
    const historyResult = await pool.query(`
      SELECT osh.*, u.full_name as changed_by_name
      FROM order_status_history osh
      LEFT JOIN users u ON osh.changed_by = u.id
      WHERE osh.order_id = $1
      ORDER BY osh.created_at ASC
    `, [orderId]);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        order: order,
        items: itemsResult.rows,
        history: historyResult.rows
      })
    };

  } catch (error) {
    console.error('Get order error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to get order' }) };
  }
}

async function updateOrder(orderId, event, headers) {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const { status, notes, employee_id, delivery_id } = JSON.parse(event.body);

    // Start transaction
    const client = await pool.connect();
    await client.query('BEGIN');

    try {
      // Update order
      const updateFields = [];
      const updateValues = [];
      let paramCount = 1;

      if (status) {
        updateFields.push(`status = $${paramCount++}`);
        updateValues.push(status);
      }
      if (employee_id) {
        updateFields.push(`employee_id = $${paramCount++}`);
        updateValues.push(employee_id);
      }
      if (delivery_id) {
        updateFields.push(`delivery_id = $${paramCount++}`);
        updateValues.push(delivery_id);
      }

      updateFields.push(`updated_at = NOW()`);
      updateValues.push(orderId);

      const updateQuery = `
        UPDATE orders 
        SET ${updateFields.join(', ')}
        WHERE id = $${paramCount}
        RETURNING *
      `;

      const orderResult = await client.query(updateQuery, updateValues);
      const order = orderResult.rows[0];

      // Add status history if status changed
      if (status) {
        await client.query(`
          INSERT INTO order_status_history (id, order_id, status, changed_by, notes, created_at)
          VALUES ($1, $2, $3, $4, $5, NOW())
        `, [uuidv4(), orderId, status, decoded.userId, notes || `Estado cambiado a ${status}`]);

        // Award completion points if order is delivered
        if (status === 'entregado') {
          await client.query(`
            UPDATE users SET points = points + 50 WHERE id = $1
          `, [order.client_id]);

          await client.query(`
            INSERT INTO point_transactions (id, user_id, order_id, points, transaction_type, description, created_at)
            VALUES ($1, $2, $3, 50, 'earned', 'Pedido completado', NOW())
          `, [uuidv4(), order.client_id, orderId]);
        }
      }

      await client.query('COMMIT');
      client.release();

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          order: order,
          message: 'Order updated successfully'
        })
      };

    } catch (error) {
      await client.query('ROLLBACK');
      client.release();
      throw error;
    }

  } catch (error) {
    console.error('Update order error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to update order' }) };
  }
}
