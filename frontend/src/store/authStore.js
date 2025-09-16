import { create } from 'zustand';

// Helper function to ensure user has all required fields
const normalizeUser = (user) => {
  if (!user) return null;
  
  return {
    ...user,
    full_name: user.full_name || user.fullName || getDefaultName(user.role, user.email),
    phone: user.phone || '+1234567890',
    address: user.address || 'Dirección no especificada',
    points: user.points || 0,
    level: user.level || 'bronce'
  };
};

const getDefaultName = (role, email) => {
  const emailPrefix = email ? email.split('@')[0] : 'Usuario';
  
  switch (role) {
    case 'admin':
      return 'Administrador';
    case 'empleado':
      return `Empleado ${emailPrefix}`;
    case 'delivery':
      return `Delivery ${emailPrefix}`;
    case 'cliente':
      return `Cliente ${emailPrefix}`;
    default:
      return emailPrefix;
  }
};

export const useAuthStore = create((set) => ({
  user: null,
  isAuthenticated: false,
  
  setUser: (user) => {
    const normalizedUser = normalizeUser(user);
    set({ 
      user: normalizedUser, 
      isAuthenticated: !!normalizedUser 
    });
  },
  
  logout: () => set({ 
    user: null, 
    isAuthenticated: false 
  }),
}));
