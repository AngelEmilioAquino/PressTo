// Simple auth without external dependencies
const testUsers = [
  {
    id: '1',
    email: 'admin@pressto.com',
    password: 'admin123',
    full_name: 'Administrador Principal',
    role: 'admin',
    phone: '+1234567890',
    address: 'Oficina Central',
    points: 0,
    level: 'oro'
  },
  {
    id: '2',
    email: 'empleado@pressto.com',
    password: 'empleado123',
    full_name: 'María Empleada',
    role: 'empleado',
    phone: '+1234567891',
    address: 'Sucursal Principal',
    points: 0,
    level: 'plata'
  },
  {
    id: '3',
    email: 'delivery@pressto.com',
    password: 'delivery123',
    full_name: 'Carlos Delivery',
    role: 'delivery',
    phone: '+1234567892',
    address: 'Base de Delivery',
    points: 0,
    level: 'bronce'
  },
  {
    id: '4',
    email: 'cliente@pressto.com',
    password: 'cliente123',
    full_name: 'Ana Cliente',
    role: 'cliente',
    phone: '+1234567893',
    address: 'Casa del Cliente',
    points: 100,
    level: 'bronce'
  }
];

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
    const { action, email, password } = JSON.parse(event.body || '{}');

    if (action === 'login') {
      const user = testUsers.find(u => u.email === email && u.password === password);
      
      if (!user) {
        return { 
          statusCode: 401, 
          headers, 
          body: JSON.stringify({ error: 'Invalid credentials' }) 
        };
      }

      const token = Buffer.from(JSON.stringify({ userId: user.id, role: user.role })).toString('base64');

      return {
        statusCode: 200,
        headers,
        body: JSON.stringify({
          success: true,
          user: user,
          accessToken: token
        })
      };
    }

    return { 
      statusCode: 400, 
      headers, 
      body: JSON.stringify({ error: 'Invalid action' }) 
    };

  } catch (error) {
    return { 
      statusCode: 500, 
      headers, 
      body: JSON.stringify({ error: error.message }) 
    };
  }
};
