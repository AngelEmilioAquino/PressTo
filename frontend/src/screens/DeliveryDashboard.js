import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, TouchableOpacity, Alert } from 'react-native';
import { orderService } from '../services/api';
import { useAuthStore } from '../store/authStore';

export default function DeliveryDashboard({ navigation }) {
  const { user, logout } = useAuthStore();
  const [orders, setOrders] = useState([]);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const response = await orderService.getOrders();
      // Filter orders ready for delivery
      const deliveryOrders = (response.data.orders || []).filter(
        order => ['listo', 'en_camino'].includes(order.status)
      );
      setOrders(deliveryOrders);
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  };

  const updateDeliveryStatus = async (orderId, status) => {
    try {
      await orderService.updateOrderStatus(orderId, { 
        status,
        notes: `${status === 'en_camino' ? 'En camino' : 'Entregado'} por ${user.full_name}`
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
        <Text style={styles.welcomeText}>🚚 {user?.full_name || user?.fullName || `Delivery ${user?.email?.split('@')[0] || ''}`}</Text>
        <TouchableOpacity onPress={() => { logout(); navigation.replace('Login'); }}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📦 Entregas Pendientes</Text>
        {orders.map((order) => (
          <View key={order.id} style={styles.orderCard}>
            <Text style={styles.orderCode}>{order.qr_code}</Text>
            <Text style={styles.orderClient}>Cliente: {order.client_name}</Text>
            <Text style={styles.orderAddress}>📍 {order.delivery_address}</Text>
            <Text style={styles.orderAmount}>${order.total_amount}</Text>
            
            <View style={styles.actionButtons}>
              {order.status === 'listo' && (
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: '#5856D6' }]}
                  onPress={() => updateDeliveryStatus(order.id, 'en_camino')}
                >
                  <Text style={styles.actionButtonText}>🚚 Recoger</Text>
                </TouchableOpacity>
              )}
              {order.status === 'en_camino' && (
                <TouchableOpacity 
                  style={[styles.actionButton, { backgroundColor: '#30D158' }]}
                  onPress={() => updateDeliveryStatus(order.id, 'entregado')}
                >
                  <Text style={styles.actionButtonText}>✅ Entregar</Text>
                </TouchableOpacity>
              )}
              <TouchableOpacity 
                style={[styles.actionButton, { backgroundColor: '#007AFF' }]}
                onPress={() => navigation.navigate('QRScanner')}
              >
                <Text style={styles.actionButtonText}>📱 Escanear QR</Text>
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
    backgroundColor: '#F59E0B',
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
  orderAddress: { fontSize: 14, color: '#666', marginBottom: 5 },
  orderAmount: { fontSize: 16, fontWeight: 'bold', color: '#28a745', marginBottom: 10 },
  actionButtons: { flexDirection: 'row', gap: 10 },
  actionButton: { flex: 1, padding: 10, borderRadius: 5, alignItems: 'center' },
  actionButtonText: { color: 'white', fontWeight: 'bold' },
});
