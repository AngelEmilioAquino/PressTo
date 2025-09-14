import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  RefreshControl,
  Image
} from 'react-native';
import { useAuthStore } from '../store/authStore';
import { orderService, queueService, gamificationService, authService } from '../services/api';
import CountdownTimer from '../components/CountdownTimer';

export default function ClientDashboard({ navigation }) {
  const { user, logout } = useAuthStore();
  const [orders, setOrders] = useState([]);
  const [queueStatus, setQueueStatus] = useState(null);
  const [userPoints, setUserPoints] = useState(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    if (!user) {
      navigation.navigate('Login');
      return;
    }

    setLoading(true);
    try {
      // First validate user role
      try {
        await authService.validateRole();
      } catch (error) {
        if (error.response?.data?.roleChanged) {
          Alert.alert(
            'Rol Actualizado',
            'Tu rol ha sido actualizado. Debes iniciar sesión nuevamente.',
            [
              {
                text: 'OK',
                onPress: () => {
                  logout();
                  navigation.replace('Login');
                }
              }
            ]
          );
          return;
        }
      }

      // Load orders with error handling
      try {
        const ordersResponse = await orderService.getOrders();
        setOrders(ordersResponse?.data?.orders || []);
      } catch (error) {
        console.log('Orders not available');
        setOrders([]);
      }

      // Load queue status with error handling
      try {
        const queueResponse = await queueService.getQueueStatus();
        if (queueResponse?.data?.queue && Array.isArray(queueResponse.data.queue)) {
          setQueueStatus(queueResponse.data);
        } else {
          setQueueStatus({ queue: [], estimated_wait_time: 0 });
        }
      } catch (error) {
        console.log('Queue not available');
        setQueueStatus({ queue: [], estimated_wait_time: 0 });
      }

      // Load user points with error handling
      try {
        const pointsResponse = await gamificationService.getUserPoints();
        setUserPoints(pointsResponse?.data || null);
      } catch (error) {
        console.log('Points not available');
        setUserPoints(null);
      }

    } catch (error) {
      console.error('Error loading dashboard:', error);
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    Alert.alert(
      'Cerrar Sesión',
      '¿Estás seguro que deseas cerrar sesión?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { 
          text: 'Cerrar Sesión', 
          onPress: () => {
            logout();
            navigation.replace('Login');
          }
        }
      ]
    );
  };

  const joinQueue = async () => {
    if (!user || !user.id) {
      Alert.alert('Error', 'Debes iniciar sesión para unirte a la fila');
      return;
    }

    try {
      const response = await queueService.joinQueue({
        user_id: user.id,
        user_name: user.name || user.email || 'Usuario'
      });
      
      if (response?.data?.success) {
        Alert.alert('Éxito', 'Te has unido a la fila digital');
        loadDashboardData(); // Refresh data
      } else {
        Alert.alert('Info', response?.data?.message || 'Ya estás en la fila');
      }
    } catch (error) {
      console.error('Queue join error:', error);
      Alert.alert('Error', 'No se pudo unir a la fila. Intenta más tarde.');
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

  const getStatusText = (status) => {
    const texts = {
      'recibido': 'Recibido',
      'lavando': 'Lavando',
      'secando': 'Secando',
      'planchado': 'Planchando',
      'listo': 'Listo',
      'en_camino': 'En Camino',
      'entregado': 'Entregado'
    };
    return texts[status] || status;
  };

  return (
    <ScrollView 
      style={styles.container}
      refreshControl={
        <RefreshControl refreshing={loading} onRefresh={loadDashboardData} />
      }
    >
      {/* Header */}
      <View style={styles.header}>
        <View>
          <Text style={styles.welcomeText}>Hola, {user?.name || user?.email || 'Usuario'}</Text>
          <Text style={styles.roleText}>Cliente PressTo</Text>
        </View>
        <TouchableOpacity onPress={handleLogout} style={styles.logoutButton}>
          <Text style={styles.logoutText}>Salir</Text>
        </TouchableOpacity>
      </View>

      {/* Points Card */}
      {userPoints && (
        <View style={styles.pointsCard}>
          <Text style={styles.pointsTitle}>💎 Mis Puntos</Text>
          <Text style={styles.pointsValue}>{userPoints.points || user.points || 0}</Text>
          <Text style={styles.levelText}>Nivel: {userPoints.level || user.level}</Text>
        </View>
      )}

      {/* Quick Actions */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Acciones Rápidas</Text>
        <View style={styles.actionsGrid}>
          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate('SimpleOrder')}
          >
            <Text style={styles.actionIcon}>+</Text>
            <Text style={styles.actionText}>Nuevo Pedido</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate('QRScanner')}
          >
            <Text style={styles.actionIcon}>QR</Text>
            <Text style={styles.actionText}>Escanear QR</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={joinQueue}
          >
            <Text style={styles.actionIcon}>Q</Text>
            <Text style={styles.actionText}>Unirse a Fila</Text>
          </TouchableOpacity>

          <TouchableOpacity 
            style={styles.actionCard}
            onPress={() => navigation.navigate('Branches')}
          >
            <Text style={styles.actionIcon}>B</Text>
            <Text style={styles.actionText}>Sucursales</Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Queue Status */}
      {queueStatus && queueStatus.queue && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Estado de la Fila</Text>
          <View style={styles.queueCard}>
            <Text style={styles.queueText}>
              Personas en fila: {queueStatus.queue.length || 0}
            </Text>
            <Text style={styles.queueText}>
              Tiempo estimado: {queueStatus.estimated_wait_time || 0} min
            </Text>
          </View>
        </View>
      )}

      {/* My Orders */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>Mis Pedidos</Text>
          <TouchableOpacity onPress={() => navigation.navigate('OrdersList')}>
            <Text style={styles.seeAllText}>Ver todos</Text>
          </TouchableOpacity>
        </View>

        {orders.length === 0 ? (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>📦</Text>
            <Text style={styles.emptyText}>No tienes pedidos aún</Text>
            <TouchableOpacity 
              style={styles.createOrderButton}
              onPress={() => navigation.navigate('SimpleOrder')}
            >
              <Text style={styles.createOrderText}>Crear Primer Pedido</Text>
            </TouchableOpacity>
          </View>
        ) : (
          orders.slice(0, 3).map((order) => (
            <TouchableOpacity
              key={order.id}
              style={styles.orderCard}
              onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}
            >
              <View style={styles.orderHeader}>
                <Text style={styles.orderCode}>{order.qr_code}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                  <Text style={styles.statusText}>{getStatusText(order.status)}</Text>
                </View>
              </View>
              <Text style={styles.orderAmount}>${order.total_amount}</Text>
              <View style={styles.orderTimeInfo}>
                <Text style={styles.orderDate}>
                  {new Date(order.created_at).toLocaleDateString()}
                </Text>
                {order.estimated_delivery && (
                  <CountdownTimer 
                    targetDate={order.estimated_delivery} 
                    style={styles.countdownText}
                  />
                )}
              </View>
            </TouchableOpacity>
          ))
        )}
      </View>

      {/* Bottom Spacing */}
      <View style={{ height: 100 }} />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#007AFF',
  },
  welcomeText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: 'white',
  },
  roleText: {
    fontSize: 14,
    color: 'white',
    opacity: 0.8,
  },
  logoutButton: {
    backgroundColor: 'rgba(255,255,255,0.2)',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 15,
  },
  logoutText: {
    color: 'white',
    fontWeight: '600',
  },
  pointsCard: {
    backgroundColor: 'white',
    margin: 20,
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  pointsTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
  },
  pointsValue: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  levelText: {
    fontSize: 16,
    color: '#666',
    textTransform: 'capitalize',
  },
  section: {
    marginHorizontal: 20,
    marginBottom: 20,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  seeAllText: {
    color: '#007AFF',
    fontWeight: '600',
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    backgroundColor: 'white',
    width: '48%',
    padding: 20,
    borderRadius: 15,
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionIcon: {
    fontSize: 30,
    marginBottom: 8,
  },
  actionText: {
    fontSize: 14,
    fontWeight: '600',
    color: '#333',
    textAlign: 'center',
  },
  queueCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  queueText: {
    fontSize: 16,
    marginBottom: 5,
    color: '#333',
  },
  emptyState: {
    backgroundColor: 'white',
    padding: 40,
    borderRadius: 15,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  emptyIcon: {
    fontSize: 50,
    marginBottom: 15,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 20,
  },
  createOrderButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 20,
    paddingVertical: 10,
    borderRadius: 20,
  },
  createOrderText: {
    color: 'white',
    fontWeight: '600',
  },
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
  orderCode: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
  },
  orderAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#28a745',
    marginBottom: 4,
  },
  orderDate: {
    fontSize: 14,
    color: '#666',
  },
  orderTimeInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  countdownText: {
    fontSize: 14,
    color: '#007AFF',
    fontWeight: '600',
  },
});
