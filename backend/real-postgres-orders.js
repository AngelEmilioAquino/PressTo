const { Pool } = require('pg');

// PostgreSQL connection
const pool = new Pool({
  host: process.env.DB_HOST,
  port: 5432,
  database: 'pressto_db',
  user: 'postgres',
  password: process.env.DB_PASSWORD,
  ssl: {
    rejectUnauthorized: false
  }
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
    // Initialize database if needed
    await initializeDatabase();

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

async function initializeDatabase() {
  try {
    // Create tables if they don't exist
    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
        id SERIAL PRIMARY KEY,
        qr_code VARCHAR(50) UNIQUE NOT NULL,
        client_id VARCHAR(100),
        client_name VARCHAR(255) NOT NULL,
        status VARCHAR(50) DEFAULT 'recibido',
        payment_status VARCHAR(50) DEFAULT 'pending',
        subtotal DECIMAL(10,2) DEFAULT 0,
        delivery_fee DECIMAL(10,2) DEFAULT 0,
        total_amount DECIMAL(10,2) NOT NULL,
        pickup_address TEXT,
        delivery_address TEXT,
        delivery_coordinates JSONB,
        estimated_delivery TIMESTAMP,
        processing_started TIMESTAMP,
        completed_at TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS order_items (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
        garment_type VARCHAR(100) NOT NULL,
        quantity INTEGER DEFAULT 1,
        price DECIMAL(10,2) NOT NULL,
        special_instructions TEXT,
        ai_analysis JSONB,
        image_url TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS order_history (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
        status VARCHAR(50) NOT NULL,
        changed_by_id VARCHAR(100),
        changed_by_name VARCHAR(255) NOT NULL,
        notes TEXT,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    await pool.query(`
      CREATE TABLE IF NOT EXISTS queue_entries (
        id SERIAL PRIMARY KEY,
        order_id INTEGER REFERENCES orders(id) ON DELETE CASCADE,
        user_id VARCHAR(100) NOT NULL,
        user_name VARCHAR(255) NOT NULL,
        queue_number INTEGER,
        status VARCHAR(50) DEFAULT 'waiting',
        estimated_time TIMESTAMP,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
    `);

    console.log('Database initialized successfully');
  } catch (error) {
    console.error('Database initialization error:', error);
  }
}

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
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { items, pickup_address, delivery_address, client_name, delivery_coordinates, delivery_fee, subtotal } = JSON.parse(event.body);
    
    const deliveryTime = calculateDeliveryTime();
    const itemsTotal = items.reduce((sum, item) => sum + (parseFloat(item.price) * item.quantity), 0);
    const finalDeliveryFee = delivery_fee || 5.00;
    const totalAmount = itemsTotal + finalDeliveryFee;
    
    // Get next order number
    const orderCountResult = await client.query('SELECT COUNT(*) + 1 as next_number FROM orders');
    const orderNumber = orderCountResult.rows[0].next_number;
    const qrCode = `PRESSTO-${String(orderNumber).padStart(3, '0')}`;
    
    // Create order
    const orderResult = await client.query(`
      INSERT INTO orders (
        qr_code, client_name, subtotal, delivery_fee, total_amount,
        pickup_address, delivery_address, delivery_coordinates, estimated_delivery
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `, [
      qrCode, client_name, itemsTotal.toFixed(2), finalDeliveryFee.toFixed(2), totalAmount.toFixed(2),
      pickup_address, delivery_address, JSON.stringify(delivery_coordinates), deliveryTime
    ]);
    
    const order = orderResult.rows[0];
    
    // Add items
    for (const item of items) {
      await client.query(`
        INSERT INTO order_items (
          order_id, garment_type, quantity, price, special_instructions, ai_analysis, image_url
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
      `, [
        order.id, item.garment_type, item.quantity, item.price,
        item.special_instructions, JSON.stringify(item.ai_analysis), item.image_url
      ]);
    }
    
    // Add to history
    await client.query(`
      INSERT INTO order_history (order_id, status, changed_by_name, notes)
      VALUES ($1, $2, $3, $4)
    `, [
      order.id, 'recibido', 'Sistema',
      `Pedido creado - Entrega estimada: ${deliveryTime.toLocaleDateString('es-ES', {
        weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
      })}`
    ]);
    
    // Add to queue automatically
    const queuePosition = await client.query('SELECT COUNT(*) + 1 as position FROM queue_entries WHERE status = $1', ['waiting']);
    const position = queuePosition.rows[0].position;
    
    await client.query(`
      INSERT INTO queue_entries (order_id, user_id, user_name, queue_number, estimated_time)
      VALUES ($1, $2, $3, $4, $5)
    `, [
      order.id, 'user-123', client_name, position,
      new Date(Date.now() + (position * 15 * 60 * 1000))
    ]);
    
    await client.query('COMMIT');
    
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
          items: items,
          queue_info: {
            in_queue: true,
            position: position,
            estimated_wait_time: position * 15,
            queue_status: position <= 3 ? 'next' : 'waiting',
            total_in_queue: position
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
        message: `Pedido creado exitosamente. Posición en fila: ${position}`
      })
    };
    
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}

async function getOrders(headers) {
  try {
    const result = await pool.query(`
      SELECT o.*, 
             json_agg(
               json_build_object(
                 'id', oi.id,
                 'garment_type', oi.garment_type,
                 'quantity', oi.quantity,
                 'price', oi.price,
                 'special_instructions', oi.special_instructions,
                 'ai_analysis', oi.ai_analysis,
                 'image_url', oi.image_url
               )
             ) as items,
             qe.queue_number,
             qe.status as queue_status
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      LEFT JOIN queue_entries qe ON o.id = qe.order_id
      GROUP BY o.id, qe.queue_number, qe.status
      ORDER BY o.created_at DESC
    `);
    
    const orders = result.rows.map(order => ({
      ...order,
      queue_info: {
        in_queue: order.queue_status === 'waiting',
        position: order.queue_number || 0,
        estimated_wait_time: (order.queue_number || 0) * 15,
        queue_status: order.queue_status || 'processing',
        total_in_queue: order.queue_number || 0
      },
      delivery_info: {
        estimated_delivery: order.estimated_delivery,
        delivery_date_formatted: order.estimated_delivery ? 
          new Date(order.estimated_delivery).toLocaleDateString('es-ES', {
            weekday: 'long', year: 'numeric', month: 'long', day: 'numeric', hour: '2-digit', minute: '2-digit'
          }) : null,
        hours_until_delivery: order.estimated_delivery ? 
          Math.max(0, Math.ceil((new Date(order.estimated_delivery) - new Date()) / (1000 * 60 * 60))) : 0,
        is_overdue: order.estimated_delivery ? new Date() > new Date(order.estimated_delivery) : false
      }
    }));
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        orders: orders,
        queue_summary: {
          total_active_orders: orders.filter(o => o.queue_info.in_queue).length,
          average_wait_time: 15,
          next_processing_time: new Date(Date.now() + (15 * 60 * 1000)).toISOString()
        }
      })
    };
    
  } catch (error) {
    console.error('Get orders error:', error);
    throw error;
  }
}

async function getOrder(orderId, headers) {
  try {
    const orderResult = await pool.query(`
      SELECT o.*, 
             json_agg(
               json_build_object(
                 'id', oi.id,
                 'garment_type', oi.garment_type,
                 'quantity', oi.quantity,
                 'price', oi.price,
                 'special_instructions', oi.special_instructions,
                 'ai_analysis', oi.ai_analysis,
                 'image_url', oi.image_url
               )
             ) as items
      FROM orders o
      LEFT JOIN order_items oi ON o.id = oi.order_id
      WHERE o.id = $1
      GROUP BY o.id
    `, [orderId]);
    
    if (orderResult.rows.length === 0) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'Order not found' }) };
    }
    
    const order = orderResult.rows[0];
    
    // Get history
    const historyResult = await pool.query(`
      SELECT * FROM order_history 
      WHERE order_id = $1 
      ORDER BY created_at ASC
    `, [orderId]);
    
    // Get queue info
    const queueResult = await pool.query(`
      SELECT * FROM queue_entries 
      WHERE order_id = $1
    `, [orderId]);
    
    const queueInfo = queueResult.rows[0];
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        order: {
          ...order,
          history: historyResult.rows,
          queue_info: queueInfo ? {
            in_queue: queueInfo.status === 'waiting',
            position: queueInfo.queue_number,
            estimated_wait_time: queueInfo.queue_number * 15,
            queue_status: queueInfo.status,
            total_in_queue: queueInfo.queue_number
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
    throw error;
  }
}

async function updateOrder(orderId, event, headers) {
  const client = await pool.connect();
  
  try {
    await client.query('BEGIN');
    
    const { status, notes, changed_by_name = 'Empleado PressTo' } = JSON.parse(event.body);
    
    if (status) {
      // Update order status
      const updateFields = ['status = $1', 'updated_at = CURRENT_TIMESTAMP'];
      const values = [status];
      let paramCount = 1;
      
      if (status === 'lavando') {
        updateFields.push(`processing_started = COALESCE(processing_started, CURRENT_TIMESTAMP)`);
      }
      if (status === 'entregado') {
        updateFields.push(`completed_at = CURRENT_TIMESTAMP`);
      }
      
      await client.query(`
        UPDATE orders 
        SET ${updateFields.join(', ')}
        WHERE id = $${++paramCount}
      `, [...values, orderId]);
      
      // Add to history
      await client.query(`
        INSERT INTO order_history (order_id, status, changed_by_name, notes)
        VALUES ($1, $2, $3, $4)
      `, [orderId, status, changed_by_name, notes || `Estado actualizado a ${status} - ${new Date().toLocaleTimeString('es-ES')}`]);
      
      // Update queue if completed
      if (status === 'entregado') {
        await client.query(`
          UPDATE queue_entries 
          SET status = 'completed', updated_at = CURRENT_TIMESTAMP
          WHERE order_id = $1
        `, [orderId]);
      }
    }
    
    await client.query('COMMIT');
    
    // Get updated order
    const orderResult = await client.query('SELECT * FROM orders WHERE id = $1', [orderId]);
    
    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        order: orderResult.rows[0],
        message: `Pedido actualizado exitosamente a ${status}`,
        next_expected_update: status === 'entregado' ? null : new Date(Date.now() + (2 * 60 * 60 * 1000)).toISOString()
      })
    };
    
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
}
