const { Pool } = require('pg');

const pool = new Pool({
  host: 'pressto-db-dev.ckz6wc4069zq.us-east-1.rds.amazonaws.com',
  database: 'pressto',
  user: 'pressto_admin',
  password: 'PressTo2025!',
  port: 5432,
  ssl: { rejectUnauthorized: false }
});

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
    const { action, email, password, fullName, role } = JSON.parse(event.body || '{}');

    switch (action) {
      case 'login':
        return await loginUser(email, password, headers);
      case 'register':
        return await registerUser({ email, password, fullName, role }, headers);
      default:
        return { statusCode: 400, headers, body: JSON.stringify({ error: 'Invalid action' }) };
    }
  } catch (error) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: error.message }) };
  }
};

async function loginUser(email, password, headers) {
  try {
    const result = await pool.query(
      'SELECT * FROM users WHERE email = $1 AND password = $2',
      [email, password]
    );
    
    if (result.rows.length === 0) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'Invalid credentials' }) };
    }

    const user = result.rows[0];
    const token = Buffer.from(JSON.stringify({ userId: user.id, role: user.role })).toString('base64');

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        user: {
          id: user.id,
          email: user.email,
          full_name: user.full_name || `${user.role} ${user.email.split('@')[0]}`,
          role: user.role,
          phone: user.phone || '+1234567890',
          address: user.address || 'Dirección no especificada',
          points: user.points || 0,
          level: user.level || 'bronce'
        },
        accessToken: token
      })
    };
  } catch (error) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: error.message }) };
  }
}

async function registerUser({ email, password, fullName, role }, headers) {
  try {
    const result = await pool.query(`
      INSERT INTO users (email, password, full_name, role, phone, address, points, level, cognito_id)
      VALUES ($1, $2, $3, $4, '+1234567890', 'Dirección no especificada', 0, 'bronce', $5)
      RETURNING *
    `, [email, password, fullName, role || 'cliente', `${role}-${Date.now()}`]);

    const user = result.rows[0];
    const token = Buffer.from(JSON.stringify({ userId: user.id, role: user.role })).toString('base64');

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        success: true,
        user: user,
        token: token
      })
    };
  } catch (error) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: error.message }) };
  }
}
