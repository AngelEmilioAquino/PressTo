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

  try {
    console.log('Setting up database tables...');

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

    // Create orders table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS orders (
          id SERIAL PRIMARY KEY,
          client_id VARCHAR(255),
          client_name VARCHAR(255) NOT NULL,
          qr_code VARCHAR(50),
          status VARCHAR(50) DEFAULT 'recibido',
          payment_status VARCHAR(50) DEFAULT 'pending',
          subtotal DECIMAL(10,2),
          delivery_fee DECIMAL(10,2),
          total_amount DECIMAL(10,2),
          pickup_address TEXT,
          delivery_address TEXT,
          delivery_coordinates JSONB,
          estimated_delivery TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Create order_items table
    await pool.query(`
      CREATE TABLE IF NOT EXISTS order_items (
          id SERIAL PRIMARY KEY,
          order_id INTEGER REFERENCES orders(id),
          garment_type VARCHAR(255),
          quantity INTEGER,
          price DECIMAL(10,2),
          special_instructions TEXT,
          ai_analysis JSONB,
          image_url TEXT,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // Insert default admin user
    await pool.query(`
      INSERT INTO users (email, password, full_name, role, points, level) 
      VALUES ('admin@pressto.com', 'password', 'Admin PressTo', 'admin', 0, 'admin')
      ON CONFLICT (email) DO NOTHING
    `);

    console.log('Database setup completed successfully');

    return {
      statusCode: 200,
      headers,
      body: JSON.stringify({
        success: true,
        message: 'Database tables created successfully'
      })
    };

  } catch (error) {
    console.error('Database setup error:', error);
    return {
      statusCode: 500,
      headers,
      body: JSON.stringify({
        error: 'Database setup failed',
        details: error.message
      })
    };
  }
};
