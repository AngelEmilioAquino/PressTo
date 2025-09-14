import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Alert,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useAuthStore } from '../../store/authStore';
import { orderService } from '../../services/api';

export default function EmployeeHomeScreen() {
  const { user } = useAuthStore();
  const [orders, setOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadOrders();
  }, []);

  const loadOrders = async () => {
    try {
      const response = await orderService.getOrders();
      // Filter orders that are not completed
      const activeOrders = response.data.orders.filter(
        order => order.status !== 'entregado'
      );
      setOrders(activeOrders);
    } catch (error) {
      console.error('Error loading orders:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    setRefreshing(false);
  };

  const handleStatusUpdate = (orderId, currentStatus) => {
    const statusFlow = {
      'recibido': 'lavando',
      'lavando': 'secando',
      'secando': 'planchado',
      'planchado': 'listo'
    };

    const nextStatus = statusFlow[currentStatus];
    if (!nextStatus) {
      Alert.alert('Info', 'Este pedido ya está en el último estado disponible');
      return;
    }

    Alert.alert(
      'Actualizar Estado',
      `¿Cambiar estado de "${currentStatus}" a "${nextStatus}"?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Confirmar', onPress: () => updateOrderStatus(orderId, nextStatus) }
      ]
    );
  };

  const updateOrderStatus = async (orderId, newStatus) => {
    try {
      await orderService.updateOrderStatus(orderId, {
        status: newStatus,
        notes: `Estado actualizado por ${user.full_name}`
      });
      
      Alert.alert('Éxito', 'Estado actualizado correctamente');
      loadOrders();
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar el estado');
    }
  };

  const getStatusColor = (status) => {
    const colors = {
      'recibido': '#F59E0B',
      'lavando': '#3B82F6',
      'secando': '#8B5CF6',
      'planchado': '#10B981',
      'listo': '#059669'
    };
    return colors[status] || '#6B7280';
  };

  const getStatusIcon = (status) => {
    const icons = {
      'recibido': '📦',
      'lavando': '🧼',
      'secando': '🌪️',
      'planchado': '✨',
      'listo': '✅'
    };
    return icons[status] || '📦';
  };

  const getNextStatusText = (status) => {
    const nextStatus = {
      'recibido': 'Iniciar Lavado',
      'lavando': 'Iniciar Secado',
      'secando': 'Iniciar Planchado',
      'planchado': 'Marcar Listo'
    };
    return nextStatus[status] || 'Completado';
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>¡Hola, {user?.full_name}!</Text>
          <Text style={styles.subtitle}>Pedidos activos para procesar</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{orders.length}</Text>
            <Text style={styles.statLabel}>Pedidos Activos</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {orders.filter(o => o.status === 'lavando').length}
            </Text>
            <Text style={styles.statLabel}>En Lavado</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {orders.filter(o => o.status === 'listo').length}
            </Text>
            <Text style={styles.statLabel}>Listos</Text>
          </View>
        </View>

        {/* Orders List */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pedidos por Procesar</Text>
          {orders.length > 0 ? (
            orders.map((order) => (
              <View key={order.id} style={styles.orderCard}>
                <View style={styles.orderHeader}>
                  <Text style={styles.orderCode}>{order.qr_code}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                    <Text style={styles.statusIcon}>{getStatusIcon(order.status)}</Text>
                    <Text style={styles.statusText}>{order.status.toUpperCase()}</Text>
                  </View>
                </View>

                <Text style={styles.clientName}>Cliente: {order.client_name}</Text>
                <Text style={styles.orderAmount}>${order.total_amount}</Text>
                <Text style={styles.orderDate}>
                  Recibido: {new Date(order.created_at).toLocaleString()}
                </Text>

                {order.status !== 'listo' && (
                  <TouchableOpacity
                    style={[styles.actionButton, { backgroundColor: getStatusColor(order.status) }]}
                    onPress={() => handleStatusUpdate(order.id, order.status)}
                  >
                    <Text style={styles.actionButtonText}>
                      {getNextStatusText(order.status)}
                    </Text>
                  </TouchableOpacity>
                )}

                {order.status === 'listo' && (
                  <View style={styles.readyBadge}>
                    <Text style={styles.readyText}>✅ Listo para entrega</Text>
                  </View>
                )}
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>✨</Text>
              <Text style={styles.emptyText}>No hay pedidos activos</Text>
              <Text style={styles.emptySubtext}>Todos los pedidos están completados</Text>
            </View>
          )}
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Acciones Rápidas</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => Alert.alert('Próximamente', 'Función en desarrollo')}
            >
              <Text style={styles.actionIcon}>📷</Text>
              <Text style={styles.actionTitle}>Subir Foto</Text>
              <Text style={styles.actionSubtitle}>Foto del proceso</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => Alert.alert('Próximamente', 'Función en desarrollo')}
            >
              <Text style={styles.actionIcon}>📱</Text>
              <Text style={styles.actionTitle}>Escanear QR</Text>
              <Text style={styles.actionSubtitle}>Buscar pedido</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => Alert.alert('Próximamente', 'Función en desarrollo')}
            >
              <Text style={styles.actionIcon}>⚙️</Text>
              <Text style={styles.actionTitle}>Máquinas</Text>
              <Text style={styles.actionSubtitle}>Estado actual</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => Alert.alert('Próximamente', 'Función en desarrollo')}
            >
              <Text style={styles.actionIcon}>📊</Text>
              <Text style={styles.actionTitle}>Reportes</Text>
              <Text style={styles.actionSubtitle}>Estadísticas</Text>
            </TouchableOpacity>
          </View>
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
  statsContainer: {
    flexDirection: 'row',
    paddingHorizontal: 20,
    marginBottom: 24,
    gap: 12,
  },
  statCard: {
    flex: 1,
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statValue: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#10B981',
    marginBottom: 4,
  },
  statLabel: {
    fontSize: 12,
    color: '#6B7280',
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
    marginBottom: 12,
  },
  orderCode: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  statusBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    gap: 4,
  },
  statusIcon: {
    fontSize: 12,
  },
  statusText: {
    color: '#FFFFFF',
    fontSize: 10,
    fontWeight: 'bold',
  },
  clientName: {
    fontSize: 14,
    color: '#4B5563',
    marginBottom: 4,
  },
  orderAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#059669',
    marginBottom: 4,
  },
  orderDate: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 12,
  },
  actionButton: {
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  readyBadge: {
    backgroundColor: '#ECFDF5',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  readyText: {
    color: '#059669',
    fontSize: 14,
    fontWeight: '600',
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
  emptyState: {
    alignItems: 'center',
    paddingVertical: 48,
  },
  emptyIcon: {
    fontSize: 48,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    color: '#6B7280',
    marginBottom: 8,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#9CA3AF',
    textAlign: 'center',
  },
});
