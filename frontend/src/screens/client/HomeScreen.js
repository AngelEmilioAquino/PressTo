import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  RefreshControl,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { orderService, gamificationService } from '../../services/api';

export default function ClientHomeScreen({ navigation }) {
  const { user } = useAuthStore();
  const [orders, setOrders] = useState([]);
  const [userStats, setUserStats] = useState({ points: 0, level: 'bronce' });
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadData();
  }, []);

  const loadData = async () => {
    try {
      const [ordersResponse, pointsResponse] = await Promise.all([
        orderService.getOrders(),
        gamificationService.getUserPoints()
      ]);

      setOrders(ordersResponse.data.orders.slice(0, 3)); // Last 3 orders
      setUserStats({
        points: pointsResponse.data.points,
        level: pointsResponse.data.level
      });
    } catch (error) {
      console.error('Error loading data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadData();
    setRefreshing(false);
  };

  const handleNewOrder = () => {
    Alert.alert(
      'Nuevo Pedido',
      '¿Cómo quieres crear tu pedido?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Subir Foto', onPress: () => handlePhotoOrder() },
        { text: 'Manual', onPress: () => handleManualOrder() },
      ]
    );
  };

  const handlePhotoOrder = () => {
    // TODO: Implement camera functionality
    Alert.alert('Próximamente', 'Función de cámara en desarrollo');
  };

  const handleManualOrder = () => {
    // TODO: Navigate to manual order creation
    Alert.alert('Próximamente', 'Creación manual en desarrollo');
  };

  const getStatusColor = (status) => {
    const colors = {
      'recibido': '#F59E0B',
      'lavando': '#3B82F6',
      'secando': '#8B5CF6',
      'planchado': '#10B981',
      'listo': '#059669',
      'entregado': '#6B7280'
    };
    return colors[status] || '#6B7280';
  };

  const getLevelColor = (level) => {
    const colors = {
      'bronce': '#CD7F32',
      'plata': '#C0C0C0',
      'oro': '#FFD700',
      'vip': '#FF6B6B'
    };
    return colors[level] || '#CD7F32';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.greeting}>¡Hola, {user?.full_name}!</Text>
            <Text style={styles.subtitle}>¿Qué necesitas lavar hoy?</Text>
          </View>
          <View style={[styles.levelBadge, { backgroundColor: getLevelColor(userStats.level) }]}>
            <Text style={styles.levelText}>{userStats.level.toUpperCase()}</Text>
          </View>
        </View>

        {/* Points Card */}
        <View style={styles.pointsCard}>
          <Text style={styles.pointsTitle}>Tus Puntos</Text>
          <Text style={styles.pointsValue}>{userStats.points}</Text>
          <Text style={styles.pointsSubtitle}>¡Sigue acumulando para más recompensas!</Text>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Acciones Rápidas</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity style={styles.actionCard} onPress={handleNewOrder}>
              <Text style={styles.actionIcon}>📷</Text>
              <Text style={styles.actionTitle}>Nuevo Pedido</Text>
              <Text style={styles.actionSubtitle}>Sube foto o crea manual</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => navigation.navigate('Orders')}
            >
              <Text style={styles.actionIcon}>📦</Text>
              <Text style={styles.actionTitle}>Mis Pedidos</Text>
              <Text style={styles.actionSubtitle}>Seguimiento en tiempo real</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => {/* TODO: Implement queue */}}
            >
              <Text style={styles.actionIcon}>⏰</Text>
              <Text style={styles.actionTitle}>Fila Digital</Text>
              <Text style={styles.actionSubtitle}>Reserva tu turno</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => navigation.navigate('Rewards')}
            >
              <Text style={styles.actionIcon}>🎁</Text>
              <Text style={styles.actionTitle}>Recompensas</Text>
              <Text style={styles.actionSubtitle}>Canjea tus puntos</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Recent Orders */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pedidos Recientes</Text>
          {orders.length > 0 ? (
            orders.map((order) => (
              <TouchableOpacity 
                key={order.id} 
                style={styles.orderCard}
                onPress={() => navigation.navigate('Orders', { orderId: order.id })}
              >
                <View style={styles.orderHeader}>
                  <Text style={styles.orderCode}>{order.qr_code}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                    <Text style={styles.statusText}>{order.status.toUpperCase()}</Text>
                  </View>
                </View>
                <Text style={styles.orderAmount}>${order.total_amount}</Text>
                <Text style={styles.orderDate}>
                  {new Date(order.created_at).toLocaleDateString()}
                </Text>
              </TouchableOpacity>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyText}>No tienes pedidos recientes</Text>
              <TouchableOpacity style={styles.emptyButton} onPress={handleNewOrder}>
                <Text style={styles.emptyButtonText}>Crear Primer Pedido</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F8FAFC',
  },
  scrollView: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 20,
    paddingVertical: 20,
  },
  greeting: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  subtitle: {
    fontSize: 16,
    color: '#6B7280',
    marginTop: 4,
  },
  levelBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 20,
  },
  levelText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: 'bold',
  },
  pointsCard: {
    backgroundColor: '#3B82F6',
    marginHorizontal: 20,
    marginBottom: 24,
    padding: 20,
    borderRadius: 16,
    alignItems: 'center',
  },
  pointsTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    opacity: 0.9,
  },
  pointsValue: {
    color: '#FFFFFF',
    fontSize: 36,
    fontWeight: 'bold',
    marginVertical: 8,
  },
  pointsSubtitle: {
    color: '#FFFFFF',
    fontSize: 14,
    opacity: 0.8,
    textAlign: 'center',
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  actionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
  },
  actionCard: {
    backgroundColor: '#FFFFFF',
    width: '48%',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  actionIcon: {
    fontSize: 32,
    marginBottom: 8,
  },
  actionTitle: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
    textAlign: 'center',
    marginBottom: 4,
  },
  actionSubtitle: {
    fontSize: 12,
    color: '#6B7280',
    textAlign: 'center',
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 12,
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
    fontWeight: '600',
    color: '#1F2937',
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  orderAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: 4,
  },
  orderDate: {
    fontSize: 14,
    color: '#6B7280',
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 32,
  },
  emptyText: {
    fontSize: 16,
    color: '#6B7280',
    marginBottom: 16,
  },
  emptyButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
});
