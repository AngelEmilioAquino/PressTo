import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { orderService } from '../services/api';
import { useAuthStore } from '../store/authStore';

export default function EmployeeDashboard({ navigation }) {
  const { user, logout } = useAuthStore();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const response = await orderService.getOrders();
      setOrders(response.data.orders || []);
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      await orderService.updateOrderStatus(orderId, { 
        status: newStatus,
        notes: `Estado actualizado por ${user.full_name}`
      });
      Alert.alert('Éxito', 'Estado actualizado');
      loadOrders();
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar el estado');
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.welcomeText}>👩‍💼 {user?.full_name || user?.fullName || `Empleado ${user?.email?.split('@')[0] || ''}`}</Text>
        <TouchableOpacity onPress={() => { logout(); navigation.replace('Login'); }}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📋 Pedidos Activos</Text>
        {orders.map((order) => (
          <View key={order.id} style={styles.orderCard}>
            <Text style={styles.orderCode}>{order.qr_code}</Text>
            <Text style={styles.orderClient}>{order.client_name}</Text>
            <Text style={styles.orderAmount}>${order.total_amount}</Text>
            
            <View style={styles.statusButtons}>
              <TouchableOpacity 
                style={[styles.statusButton, { backgroundColor: '#007AFF' }]}
                onPress={() => updateOrderStatus(order.id, 'lavando')}
              >
                <Text style={styles.statusButtonText}>Lavando</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statusButton, { backgroundColor: '#34C759' }]}
                onPress={() => updateOrderStatus(order.id, 'secando')}
              >
                <Text style={styles.statusButtonText}>Secando</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statusButton, { backgroundColor: '#FF9500' }]}
                onPress={() => updateOrderStatus(order.id, 'planchado')}
              >
                <Text style={styles.statusButtonText}>Planchando</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={[styles.statusButton, { backgroundColor: '#32D74B' }]}
                onPress={() => updateOrderStatus(order.id, 'listo')}
              >
                <Text style={styles.statusButtonText}>Listo</Text>
              </TouchableOpacity>
            </View>
          </View>
        ))}
      </View>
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
    backgroundColor: '#10B981',
  },
  welcomeText: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  logoutText: { color: 'white', fontWeight: '600' },
  section: { padding: 20 },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15 },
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
  orderCode: { fontSize: 16, fontWeight: 'bold', marginBottom: 5 },
  orderClient: { fontSize: 14, color: '#666', marginBottom: 5 },
  orderAmount: { fontSize: 16, fontWeight: 'bold', color: '#28a745', marginBottom: 10 },
  statusButtons: { flexDirection: 'row', flexWrap: 'wrap', gap: 5 },
  statusButton: { padding: 8, borderRadius: 5, marginRight: 5, marginBottom: 5 },
  statusButtonText: { color: 'white', fontSize: 12, fontWeight: 'bold' },
});
