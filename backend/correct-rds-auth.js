const { Pool } = require('pg');

// Correct RDS connection configuration
const pool = new Pool({
  host: 'pressto-db-dev.ckz6wc4069zq.us-east-1.rds.amazonaws.com',
  database: 'pressto', // Correct database name from RDS
  user: 'pressto_admin', // Correct username from RDS
  password: 'PressTo2025!',
  port: 5432,
  ssl: { rejectUnauthorized: false },
  connectionTimeoutMillis: 10000,
  idleTimeoutMillis: 30000,
  max: 10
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
    // Initialize tables on first run
    await initializeTables();
    
    const { action, email, password, fullName, role, phone, address } = JSON.parse(event.body || '{}');

    switch (action) {
      case 'register':
        return await registerUser({ email, password, fullName, role, phone, address }, headers);
      case 'login':
        return await loginUser(email, password, headers);
      case 'validate':
        return await validateUser(event.headers, headers);
      case 'get-all-users':
        return await getAllUsers(event.headers, headers);
      case 'update-role':
        return await updateUserRole(JSON.parse(event.body), headers);
      default:
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid action' }) };
    }
  } catch (error) {
    console.error('Auth error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Authentication failed', details: error.message }) };
  }
};

async function initializeTables() {
  try {
    console.log('Initializing tables in RDS PostgreSQL...');
    
    // Create users table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        email VARCHAR(255) UNIQUE NOT NULL,
        password VARCHAR(255) NOT NULL,
        full_name VARCHAR(255) NOT NULL,
        role VARCHAR(50) DEFAULT 'cliente',
        phone VARCHAR(20),
        address TEXT,
        points INTEGER DEFAULT 0,
        level VARCHAR(50) DEFAULT 'bronce',
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Insert default admin if not exists
    await pool.query(`
      INSERT INTO users (email, password, full_name, role, points, level) 
      VALUES ('admin@pressto.com', 'password', 'Admin PressTo', 'admin', 0, 'admin')
      ON CONFLICT (email) DO NOTHING
    `);

    console.log('✅ Tables initialized successfully in PostgreSQL RDS');
  } catch (error) {
    console.error('❌ Table initialization error:', error);
    throw error;
  }
}

async function registerUser(userData, headers) {
  const { email, password, fullName, role = 'cliente', phone, address } = userData;
  
  try {
    // Check if user exists
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'User already exists' }) };
    }

    // Insert new user
    const result = await pool.query(`
      INSERT INTO users (email, password, full_name, role, phone, address, points, level, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, 0, 'bronce', NOW())
      RETURNING id, email, full_name, role, phone, address, points, level, created_at
    `, [email, password, fullName, role, phone, address]);

    const user = result.rows[0];
    const token = generateToken(user);

    console.log('✅ User registered in PostgreSQL RDS:', user.email);

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'User registered successfully in PostgreSQL RDS',
        user: user,
        token: token
      })
    };
  } catch (error) {
    console.error('❌ Registration error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Registration failed', details: error.message }) };
  }
}

async function loginUser(email, password, headers) {
  try {
    console.log('🔍 Login attempt for:', email);
    
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1 AND password = $2',
      [email, password]
    );
    
    if (result.rows.length === 0) {
      console.log('❌ Invalid credentials for:', email);
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'Invalid credentials' }) };
    }

    const user = result.rows[0];
    const token = generateToken(user);

    console.log('✅ User logged in from PostgreSQL RDS:', user.email, 'Role:', user.role);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name,
          role: user.role,
          phone: user.phone,
          address: user.address,
          points: user.points,
          level: user.level
        },
        accessToken: token
      })
    };
  } catch (error) {
    console.error('❌ Login error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Login failed', details: error.message }) };
  }
}

async function validateUser(requestHeaders, headers) {
  try {
    const authHeader = requestHeaders.Authorization || requestHeaders.authorization;
    if (!authHeader) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'No token provided' }) };
    }

    const token = authHeader.replace('Bearer ', '');
    const payload = JSON.parse(Buffer.from(token, 'base64').toString());
    
    const result = await pool.query('SELECT * FROM users WHERE id = $1', [payload.userId]);
    if (result.rows.length === 0) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'User not found' }) };
    }

    const currentUser = result.rows[0];
    if (currentUser.role !== payload.role) {
      return { 
        statusCode: 401, 
        headers, 
        body: JSON.stringify({ 
          error: 'Role changed', 
          message: 'Your role has been updated. Please log in again.',
          roleChanged: true
        }) 
      };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        user: {
          id: currentUser.id,
          email: currentUser.email,
          full_name: currentUser.full_name,
          role: currentUser.role,
          phone: currentUser.phone,
          address: currentUser.address,
          points: currentUser.points,
          level: currentUser.level
        }
      })
    };
  } catch (error) {
    console.error('Validation error:', error);
    return { statusCode: 401, headers, body: JSON.stringify({ error: 'Invalid token' }) };
  }
}

async function getAllUsers(requestHeaders, headers) {
  try {
    const authHeader = requestHeaders.Authorization || requestHeaders.authorization;
    if (!authHeader) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'No token provided' }) };
    }

    const token = authHeader.replace('Bearer ', '');
    const payload = JSON.parse(Buffer.from(token, 'base64').toString());
    
    if (payload.role !== 'admin') {
      return { statusCode: 403, headers, body: JSON.stringify({ error: 'Access denied' }) };
    }

    const result = await pool.query('SELECT id, email, full_name, role, created_at FROM users ORDER BY created_at DESC');

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        users: result.rows
      })
    };
  } catch (error) {
    console.error('Get users error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to get users' }) };
  }
}

async function updateUserRole(data, headers) {
  try {
    const { user_id, new_role } = data;
    
    const result = await pool.query(
      'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, email, full_name, role',
      [new_role, user_id]
    );

    if (result.rows.length === 0) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'User not found' }) };
    }

    console.log('✅ Role updated in PostgreSQL RDS for user:', result.rows[0].email, 'New role:', new_role);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Role updated successfully in PostgreSQL RDS',
        user: result.rows[0]
      })
    };
  } catch (error) {
    console.error('Update role error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to update role' }) };
  }
}

function generateToken(user) {
  const payload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60)
  };
  
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}
