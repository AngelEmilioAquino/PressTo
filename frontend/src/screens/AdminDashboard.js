import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert, Modal, TextInput } from 'react-native';
import SimplePicker, { PickerItem } from '../components/SimplePicker';
import { orderService, authService } from '../services/api';
import { useAuthStore } from '../store/authStore';

export default function AdminDashboard({ navigation }) {
  const { user, logout } = useAuthStore();
  const [orders, setOrders] = useState([]);
  const [users, setUsers] = useState([]);
  const [showUserModal, setShowUserModal] = useState(false);
  const [selectedUser, setSelectedUser] = useState(null);
  const [newRole, setNewRole] = useState('cliente');
  const [stats, setStats] = useState({
    totalOrders: 0,
    totalRevenue: 0,
    activeOrders: 0,
    completedOrders: 0
  });

  useEffect(() => {
    loadDashboardData();
    loadUsers();
  }, []);

  const loadDashboardData = async () => {
    try {
      const response = await orderService.getOrders();
      const allOrders = response.data.orders || [];
      setOrders(allOrders);

      // Calculate stats
      const totalRevenue = allOrders.reduce((sum, order) => sum + parseFloat(order.total_amount), 0);
      const activeOrders = allOrders.filter(order => !['entregado', 'cancelado'].includes(order.status)).length;
      const completedOrders = allOrders.filter(order => order.status === 'entregado').length;

      setStats({
        totalOrders: allOrders.length,
        totalRevenue: totalRevenue.toFixed(2),
        activeOrders,
        completedOrders
      });
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const loadUsers = async () => {
    // Mock users for now - in real app this would be an API call
    const mockUsers = [
      { id: 'admin-001', email: 'admin@pressto.com', full_name: 'Admin PressTo', role: 'admin' },
      { id: 'user-1757783443626-fv7twndmd', email: 'test@pressto.com', full_name: 'Test User', role: 'cliente' }
    ];
    setUsers(mockUsers);
  };

  const changeUserRole = (userToEdit) => {
    setSelectedUser(userToEdit);
    setNewRole(userToEdit.role);
    setShowUserModal(true);
  };

  const saveUserRole = async () => {
    if (!selectedUser) return;

    try {
      // Mock API call - in real app this would update the user role
      Alert.alert(
        'Rol Actualizado',
        `El usuario ${selectedUser.full_name} ahora es ${newRole}`,
        [
          {
            text: 'OK',
            onPress: () => {
              // Update local state
              setUsers(users.map(u => 
                u.id === selectedUser.id ? { ...u, role: newRole } : u
              ));
              setShowUserModal(false);
              setSelectedUser(null);
            }
          }
        ]
      );
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar el rol');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'recibido': '#ff6b35',
      'lavando': '#007AFF',
      'secando': '#34C759',
      'planchado': '#FF9500',
      'listo': '#32D74B',
      'en_camino': '#5856D6',
      'entregado': '#30D158'
    };
    return colors[status] || '#666';
  };

  const getRoleColor = (role) => {
    const colors = {
      'admin': '#EF4444',
      'empleado': '#10B981',
      'delivery': '#F59E0B',
      'cliente': '#3B82F6'
    };
    return colors[role] || '#666';
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcomeText}>👨‍💼 Admin Dashboard</Text>
        <TouchableOpacity onPress={() => { logout(); navigation.replace('Login'); }}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      {/* Stats Cards */}
      <View style={styles.statsContainer}>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.totalOrders}</Text>
          <Text style={styles.statLabel}>Total Pedidos</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>${stats.totalRevenue}</Text>
          <Text style={styles.statLabel}>Ingresos</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.activeOrders}</Text>
          <Text style={styles.statLabel}>Activos</Text>
        </View>
        <View style={styles.statCard}>
          <Text style={styles.statNumber}>{stats.completedOrders}</Text>
          <Text style={styles.statLabel}>Completados</Text>
        </View>
      </View>

      {/* User Management */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>👥 Gestión de Usuarios</Text>
        {users.map((userItem) => (
          <View key={userItem.id} style={styles.userCard}>
            <View style={styles.userInfo}>
              <Text style={styles.userName}>{userItem.full_name}</Text>
              <Text style={styles.userEmail}>{userItem.email}</Text>
              <View style={[styles.roleBadge, { backgroundColor: getRoleColor(userItem.role) }]}>
                <Text style={styles.roleText}>{userItem.role}</Text>
              </View>
            </View>
            {userItem.role !== 'admin' && (
              <TouchableOpacity
                style={styles.changeRoleButton}
                onPress={() => changeUserRole(userItem)}
              >
                <Text style={styles.changeRoleText}>Cambiar Rol</Text>
              </TouchableOpacity>
            )}
          </View>
        ))}
      </View>

      {/* Recent Orders */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📋 Pedidos Recientes</Text>
        {orders.slice(0, 5).map((order) => (
          <View key={order.id} style={styles.orderCard}>
            <View style={styles.orderHeader}>
              <Text style={styles.orderCode}>{order.qr_code}</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                <Text style={styles.statusText}>{order.status}</Text>
              </View>
            </View>
            <Text style={styles.orderClient}>Cliente: {order.client_name}</Text>
            <Text style={styles.orderAmount}>${order.total_amount}</Text>
            <Text style={styles.orderDate}>
              {new Date(order.created_at).toLocaleDateString()}
            </Text>
          </View>
        ))}
      </View>

      {/* Change Role Modal */}
      <Modal visible={showUserModal} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Cambiar Rol de Usuario</Text>
            
            {selectedUser && (
              <View style={styles.userModalInfo}>
                <Text style={styles.modalUserName}>{selectedUser.full_name}</Text>
                <Text style={styles.modalUserEmail}>{selectedUser.email}</Text>
              </View>
            )}
            
            <Text style={styles.pickerLabel}>Nuevo Rol:</Text>
            <SimplePicker
              selectedValue={newRole}
              onValueChange={setNewRole}
              style={styles.pickerContainer}
            >
              <PickerItem label="👤 Cliente" value="cliente" />
              <PickerItem label="👩‍💼 Empleado" value="empleado" />
              <PickerItem label="🚚 Delivery" value="delivery" />
            </SimplePicker>
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={() => setShowUserModal(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.modalSaveButton}
                onPress={saveUserRole}
              >
                <Text style={styles.modalSaveText}>Guardar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#EF4444',
  },
  welcomeText: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  logoutText: { color: 'white', fontWeight: '600' },
  statsContainer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    padding: 20,
    gap: 10,
  },
  statCard: {
    backgroundColor: 'white',
    flex: 1,
    minWidth: '45%',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statNumber: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  statLabel: { fontSize: 12, color: '#666', marginTop: 5 },
  section: { paddingHorizontal: 20, marginBottom: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
  userCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  userInfo: {
    flex: 1,
  },
  userName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  userEmail: { fontSize: 14, color: '#666', marginTop: 2 },
  roleBadge: { 
    paddingHorizontal: 8, 
    paddingVertical: 4, 
    borderRadius: 12, 
    marginTop: 5,
    alignSelf: 'flex-start'
  },
  roleText: { color: 'white', fontSize: 12, fontWeight: '600' },
  changeRoleButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  changeRoleText: { color: 'white', fontSize: 12, fontWeight: '600' },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    margin: 20,
    padding: 20,
    borderRadius: 15,
    width: '90%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  userModalInfo: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 10,
    marginBottom: 15,
  },
  modalUserName: { fontSize: 16, fontWeight: 'bold' },
  modalUserEmail: { fontSize: 14, color: '#666', marginTop: 2 },
  pickerLabel: {
    fontSize: 16,
    fontWeight: '600',
    marginBottom: 10,
    color: '#333',
  },
  pickerContainer: {
    marginBottom: 20,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  modalCancelButton: {
    backgroundColor: '#666',
    padding: 12,
    borderRadius: 8,
    flex: 0.45,
    alignItems: 'center',
  },
  modalCancelText: { color: 'white', fontWeight: 'bold' },
  modalSaveButton: {
    backgroundColor: '#28a745',
    padding: 12,
    borderRadius: 8,
    flex: 0.45,
    alignItems: 'center',
  },
  modalSaveText: { color: 'white', fontWeight: 'bold' },
  orderCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  orderHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  orderCode: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  statusBadge: { paddingHorizontal: 10, paddingVertical: 4, borderRadius: 12 },
  statusText: { color: 'white', fontSize: 12, fontWeight: '600' },
  orderClient: { fontSize: 14, color: '#666', marginBottom: 5 },
  orderAmount: { fontSize: 16, fontWeight: 'bold', color: '#28a745', marginBottom: 4 },
  orderDate: { fontSize: 14, color: '#666' },
});
