// Test users for login
const testUsers = [
  {
    email: 'admin@pressto.com',
    password: 'admin123',
    full_name: 'Administrador Principal',
    role: 'admin'
  },
  {
    email: 'empleado@pressto.com', 
    password: 'empleado123',
    full_name: 'María Empleada',
    role: 'empleado'
  },
  {
    email: 'delivery@pressto.com',
    password: 'delivery123', 
    full_name: 'Carlos Delivery',
    role: 'delivery'
  },
  {
    email: 'cliente@pressto.com',
    password: 'cliente123',
    full_name: 'Ana Cliente',
    role: 'cliente'
  }
];

console.log('🔐 Usuarios de prueba disponibles:');
testUsers.forEach(user => {
  console.log(`${user.role.toUpperCase()}: ${user.email} / ${user.password}`);
});

module.exports = testUsers;
