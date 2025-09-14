// Working auth function without external dependencies
const crypto = require('crypto');

// Simple in-memory user storage (in production this would be PostgreSQL)
let users = [
  {
    id: 'admin-001',
    email: 'admin@pressto.com',
    password: 'password',
    full_name: 'Admin PressTo',
    role: 'admin',
    points: 0,
    level: 'admin',
    created_at: new Date().toISOString()
  },
  {
    id: 'cliente-001',
    email: 'cliente@pressto.com',
    password: 'ClientePass123!',
    full_name: 'Juan Cliente',
    role: 'cliente',
    points: 450,
    level: 'plata',
    created_at: new Date().toISOString()
  },
  {
    id: 'test-001',
    email: 'test@pressto.com',
    password: 'password123',
    full_name: 'Test User',
    role: 'cliente',
    points: 0,
    level: 'bronce',
    created_at: new Date().toISOString()
  }
];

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
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Authentication failed' }) };
  }
};

async function registerUser(userData, headers) {
  const { email, password, fullName, role = 'cliente', phone, address } = userData;
  
  try {
    // Check if user already exists
    const existingUser = users.find(u => u.email === email);
    if (existingUser) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'User already exists' }) };
    }

    // Create new user
    const newUser = {
      id: generateId(),
      email: email,
      password: password, // In production, this would be hashed
      full_name: fullName,
      role: role,
      phone: phone,
      address: address,
      points: 0,
      level: 'bronce',
      created_at: new Date().toISOString()
    };

    users.push(newUser);

    // Generate token
    const token = generateToken(newUser);

    return {
      statusCode: 201,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'User registered successfully',
        user: {
          id: newUser.id,
          email: newUser.email,
          full_name: newUser.full_name,
          role: newUser.role,
          phone: newUser.phone,
          address: newUser.address,
          points: newUser.points,
          level: newUser.level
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
    // Find user
    const user = users.find(u => u.email === email && u.password === password);
    
    if (!user) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'Invalid credentials' }) };
    }

    // Generate token
    const token = generateToken(user);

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

async function getAllUsers(requestHeaders, headers) {
  try {
    const authHeader = requestHeaders.Authorization || requestHeaders.authorization;
    if (!authHeader) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'No token provided' }) };
    }

    const token = authHeader.replace('Bearer ', '');
    const payload = JSON.parse(Buffer.from(token, 'base64').toString());
    
    // Only admin can get all users
    if (payload.role !== 'admin') {
      return { statusCode: 403, headers, body: JSON.stringify({ error: 'Access denied' }) };
    }

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        users: users.map(u => ({
          id: u.id,
          email: u.email,
          full_name: u.full_name,
          role: u.role,
          created_at: u.created_at
        }))
      })
    };
  } catch (error) {
    console.error('Get users error:', error);
    return { statusCode: 401, headers, body: JSON.stringify({ error: 'Invalid token' }) };
  }
}

async function updateUserRole(data, headers) {
  try {
    const { user_id, new_role } = data;
    
    const userIndex = users.findIndex(u => u.id === user_id);
    if (userIndex === -1) {
      return { statusCode: 404, headers, body: JSON.stringify({ error: 'User not found' }) };
    }

    users[userIndex].role = new_role;

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Role updated successfully',
        user: {
          id: users[userIndex].id,
          email: users[userIndex].email,
          full_name: users[userIndex].full_name,
          role: users[userIndex].role
        }
      })
    };
  } catch (error) {
    console.error('Update role error:', error);
    return { statusCode: 500, headers, body: JSON.stringify({ error: 'Failed to update role' }) };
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
    
    // Find current user in database
    const currentUser = users.find(u => u.id === payload.userId);
    if (!currentUser) {
      return { statusCode: 401, headers, body: JSON.stringify({ error: 'User not found' }) };
    }

    // Check if role has changed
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

function generateId() {
  return 'user-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
}

function generateToken(user) {
  const payload = {
    userId: user.id,
    email: user.email,
    role: user.role,
    exp: Math.floor(Date.now() / 1000) + (7 * 24 * 60 * 60) // 7 days
  };
  
  return Buffer.from(JSON.stringify(payload)).toString('base64');
}
