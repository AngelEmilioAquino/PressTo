const { Pool } = require('pg');

const pool = new Pool({
  host: 'pressto-db-dev.ckz6wc4069zq.us-east-1.rds.amazonaws.com',
  database: 'pressto',
  user: 'pressto_admin',
  password: 'PressTo2025!',
  port: 5432,
  ssl: { rejectUnauthorized: false }
});

async function fixUsersData() {
  try {
    console.log('🔍 Checking users with missing data...');
    
    // Check current users
    const result = await pool.query('SELECT * FROM users ORDER BY created_at');
    console.log('Current users:', result.rows);
    
    // Update users with missing full_name
    await pool.query(`
      UPDATE users 
      SET full_name = CASE 
        WHEN role = 'admin' AND (full_name IS NULL OR full_name = '') THEN 'Administrador'
        WHEN role = 'empleado' AND (full_name IS NULL OR full_name = '') THEN 'Empleado ' || SUBSTRING(email FROM 1 FOR 5)
        WHEN role = 'delivery' AND (full_name IS NULL OR full_name = '') THEN 'Delivery ' || SUBSTRING(email FROM 1 FOR 5)
        WHEN role = 'cliente' AND (full_name IS NULL OR full_name = '') THEN 'Cliente ' || SUBSTRING(email FROM 1 FOR 5)
        ELSE full_name
      END
      WHERE full_name IS NULL OR full_name = ''
    `);
    
    // Ensure all users have required fields
    await pool.query(`
      UPDATE users 
      SET 
        phone = COALESCE(phone, '+1234567890'),
        address = COALESCE(address, 'Dirección no especificada'),
        points = COALESCE(points, 0),
        level = COALESCE(level, 'bronce')
      WHERE phone IS NULL OR address IS NULL OR points IS NULL OR level IS NULL
    `);
    
    // Insert default users if they don't exist
    const adminExists = await pool.query("SELECT * FROM users WHERE email = 'admin@pressto.com'");
    if (adminExists.rows.length === 0) {
      await pool.query(`
        INSERT INTO users (email, password, full_name, role, phone, address, points, level, cognito_id)
        VALUES ('admin@pressto.com', 'admin123', 'Administrador Principal', 'admin', '+1234567890', 'Oficina Central', 0, 'oro', 'admin-cognito-id')
      `);
      console.log('✅ Admin user created');
    }
    
    const employeeExists = await pool.query("SELECT * FROM users WHERE email = 'empleado@pressto.com'");
    if (employeeExists.rows.length === 0) {
      await pool.query(`
        INSERT INTO users (email, password, full_name, role, phone, address, points, level, cognito_id)
        VALUES ('empleado@pressto.com', 'empleado123', 'Empleado Principal', 'empleado', '+1234567891', 'Sucursal Principal', 0, 'plata', 'empleado-cognito-id')
      `);
      console.log('✅ Employee user created');
    }
    
    const deliveryExists = await pool.query("SELECT * FROM users WHERE email = 'delivery@pressto.com'");
    if (deliveryExists.rows.length === 0) {
      await pool.query(`
        INSERT INTO users (email, password, full_name, role, phone, address, points, level, cognito_id)
        VALUES ('delivery@pressto.com', 'delivery123', 'Delivery Principal', 'delivery', '+1234567892', 'Base de Delivery', 0, 'bronce', 'delivery-cognito-id')
      `);
      console.log('✅ Delivery user created');
    }
    
    // Show final results
    const finalResult = await pool.query('SELECT id, email, full_name, role, phone, address, points, level FROM users ORDER BY role, created_at');
    console.log('✅ Fixed users:');
    finalResult.rows.forEach(user => {
      console.log(`- ${user.role}: ${user.full_name} (${user.email})`);
    });
    
  } catch (error) {
    console.error('❌ Error fixing users:', error);
  } finally {
    await pool.end();
  }
}

fixUsersData();
