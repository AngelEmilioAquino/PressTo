const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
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
    const { action, email, password, fullName, role, phone, address } = JSON.parse(event.body || '{}');

    switch (action) {
      case 'register':
        return await registerUser({ email, password, fullName, role, phone, address }, headers);
      case 'login':
        return await loginUser(email, password, headers);
      case 'profile':
        return await getUserProfile(event, headers);
      case 'update-profile':
        return await updateUserProfile(event, JSON.parse(event.body), headers);
      default:
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid action' }) };
    }
  } catch (error) {
    console.error('Auth error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Authentication failed' }) };
  }
};

async function registerUser(userData, headers) {
  const { email, password, fullName, role = 'cliente', phone, address } = userData;
  
  try {
    // Check if user already exists
    const existingUser = await pool.query('SELECT id FROM users WHERE email = $1', [email]);
    if (existingUser.rows.length > 0) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'User already exists' }) };
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);
    const userId = uuidv4();

    // Insert user into database
    const result = await pool.query(`
      INSERT INTO users (id, email, password_hash, full_name, role, phone, address, created_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, NOW())
      RETURNING id, email, full_name, role, phone, address, points, level, created_at
    `, [userId, email, hashedPassword, fullName, role, phone, address]);

    const user = result.rows[0];

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'User registered successfully',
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
        token: token
      })
    };
  } catch (error) {
    console.error('Registration error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Registration failed' }) };
  }
}

async function loginUser(email, password, headers) {
  try {
    // Get user from database
    const result = await pool.query(`
      SELECT id, email, password_hash, full_name, role, phone, address, points, level
      FROM users WHERE email = $1
    `, [email]);

    if (result.rows.length === 0) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'Invalid credentials' }) };
    }

    const user = result.rows[0];

    // Verify password
    const isValidPassword = await bcrypt.compare(password, user.password_hash);
    if (!isValidPassword) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'Invalid credentials' }) };
    }

    // Update last login
    await pool.query('UPDATE users SET last_login = NOW() WHERE id = $1', [user.id]);

    // Generate JWT token
    const token = jwt.sign(
      { userId: user.id, email: user.email, role: user.role },
      JWT_SECRET,
      { expiresIn: '7d' }
    );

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
    console.error('Login error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Login failed' }) };
  }
}

async function getUserProfile(event, headers) {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    if (!token) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'No token provided' }) };
    }

    const decoded = jwt.verify(token, JWT_SECRET);
    const result = await pool.query(`
      SELECT id, email, full_name, role, phone, address, points, level, created_at, last_login
      FROM users WHERE id = $1
    `, [decoded.userId]);

    if (result.rows.length === 0) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'User not found' }) };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({ user: result.rows[0] })
    };
  } catch (error) {
    console.error('Profile error:', error);
    return { statusCode: 401, headers, body: JSON.stringify({ error: 'Invalid token' }) };
  }
}

async function updateUserProfile(event, updateData, headers) {
  try {
    const token = event.headers.Authorization?.replace('Bearer ', '');
    const decoded = jwt.verify(token, JWT_SECRET);
    
    const { fullName, phone, address } = updateData;
    
    const result = await pool.query(`
      UPDATE users 
      SET full_name = COALESCE($1, full_name),
          phone = COALESCE($2, phone),
          address = COALESCE($3, address),
          updated_at = NOW()
      WHERE id = $4
      RETURNING id, email, full_name, role, phone, address, points, level
    `, [fullName, phone, address, decoded.userId]);

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        user: result.rows[0]
      })
    };
  } catch (error) {
    console.error('Update profile error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Update failed' }) };
  }
}
