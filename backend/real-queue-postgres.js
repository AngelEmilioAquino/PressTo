const { Pool } = require('pg');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');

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
    const { httpMethod } = event;

    switch (httpMethod) {
      case 'GET':
        return await getQueueStatus(event, headers);
      case 'POST':
        return await joinQueue(event, headers);
      case 'PUT':
        return await updateQueue(event, headers);
      case 'DELETE':
        return await leaveQueue(event, headers);
      default:
        return { statusCode: 405, headers, body: JSON.stringify({ error: 'Method not allowed' }) };
    }
  } catch (error) {
    console.error('Queue error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Queue service failed' }) };
  }
};

async function joinQueue(event, headers) {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const { orderId, priority = 'normal' } = JSON.parse(event.body);
    
    // Get current queue position
    const positionResult = await pool.query(`
      SELECT COALESCE(MAX(position), 0) + 1 as next_position
      FROM queue
      WHERE status = 'active'
    `);
    
    const position = positionResult.rows[0].next_position;
    
    // Add to queue
    const queueId = uuidv4();
    await pool.query(`
      INSERT INTO queue (id, order_id, client_id, position, priority, status, estimated_time, created_at)
      VALUES ($1, $2, $3, $4, $5, 'active', $6, NOW())
    `, [queueId, orderId, decoded.userId, position, priority, position * 15]);
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        position: position,
        estimated_time: position * 15,
        queue_id: queueId
      })
    };
    
  } catch (error) {
    console.error('Join queue error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to join queue' }) };
  }
}

async function getQueueStatus(event, headers) {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Get all active queue items
    const queueResult = await pool.query(`
      SELECT q.*, o.qr_code, o.status as order_status, u.full_name as client_name
      FROM queue q
      LEFT JOIN orders o ON q.order_id = o.id
      LEFT JOIN users u ON q.client_id = u.id
      WHERE q.status = 'active'
      ORDER BY q.position ASC
    `);
    
    const orders = queueResult.rows.map(row => ({
      id: row.order_id,
      qr_code: row.qr_code,
      client_name: row.client_name,
      position: row.position,
      priority: row.priority,
      status: row.order_status,
      estimated_time: row.estimated_time,
      created_at: row.created_at,
      total_orders: queueResult.rows.length
    }));
    
    // Get user's specific orders if cliente
    let userOrders = orders;
    if (decoded.role === 'cliente') {
      userOrders = orders.filter(order => order.client_id === decoded.userId);
    }
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        orders: userOrders,
        total_in_queue: orders.length,
        average_wait_time: orders.length * 15
      })
    };
    
  } catch (error) {
    console.error('Get queue status error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to get queue status' }) };
  }
}

async function updateQueue(event, headers) {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    const decoded = jwt.verify(token, JWT_SECRET);
    
    // Only employees and admins can update queue
    if (!['empleado', 'admin'].includes(decoded.role)) {
      return { statusCode: 403, headers, body: JSON.stringify({ error: 'Access denied' }) };
    }
    
    const { orderId, newStatus, newPosition } = JSON.parse(event.body);
    
    const client = await pool.connect();
    await client.query('BEGIN');
    
    try {
      if (newStatus === 'completed') {
        // Remove from queue and update positions
        await client.query(`
          UPDATE queue SET status = 'completed', completed_at = NOW()
          WHERE order_id = $1
        `, [orderId]);
        
        // Update positions for remaining orders
        await client.query(`
          UPDATE queue 
          SET position = position - 1, estimated_time = (position - 1) * 15
          WHERE position > (
            SELECT position FROM queue WHERE order_id = $1 AND status = 'completed'
          ) AND status = 'active'
        `, [orderId]);
        
      } else if (newPosition) {
        // Update position
        await client.query(`
          UPDATE queue 
          SET position = $2, estimated_time = $2 * 15
          WHERE order_id = $1
        `, [orderId, newPosition]);
      }
      
      await client.query('COMMIT');
      client.release();
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          message: 'Queue updated successfully'
        })
      };
      
    } catch (error) {
      await client.query('ROLLBACK');
      client.release();
      throw error;
    }
    
  } catch (error) {
    console.error('Update queue error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to update queue' }) };
  }
}

async function leaveQueue(event, headers) {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const { orderId } = JSON.parse(event.body);
    
    const client = await pool.connect();
    await client.query('BEGIN');
    
    try {
      // Get current position
      const positionResult = await pool.query(`
        SELECT position FROM queue WHERE order_id = $1 AND client_id = $2
      `, [orderId, decoded.userId]);
      
      if (positionResult.rows.length === 0) {
        return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not in queue' }) };
      }
      
      const currentPosition = positionResult.rows[0].position;
      
      // Remove from queue
      await client.query(`
        UPDATE queue SET status = 'cancelled', cancelled_at = NOW()
        WHERE order_id = $1 AND client_id = $2
      `, [orderId, decoded.userId]);
      
      // Update positions for remaining orders
      await client.query(`
        UPDATE queue 
        SET position = position - 1, estimated_time = (position - 1) * 15
        WHERE position > $1 AND status = 'active'
      `, [currentPosition]);
      
      await client.query('COMMIT');
      client.release();
      
      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          message: 'Left queue successfully'
        })
      };
      
    } catch (error) {
      await client.query('ROLLBACK');
      client.release();
      throw error;
    }
    
  } catch (error) {
    console.error('Leave queue error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to leave queue' }) };
  }
}