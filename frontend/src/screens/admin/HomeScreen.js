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
import { orderService, gamificationService } from '../../services/api';

export default function AdminHomeScreen() {
  const { user } = useAuthStore();
  const [stats, setStats] = useState({
    totalOrders: 0,
    activeOrders: 0,
    completedOrders: 0,
    totalRevenue: 0,
    topCustomers: []
  });
  const [recentOrders, setRecentOrders] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDashboardData();
  }, []);

  const loadDashboardData = async () => {
    try {
      const [ordersResponse, leaderboardResponse] = await Promise.all([
        orderService.getOrders(),
        gamificationService.getLeaderboard()
      ]);

      const orders = ordersResponse.data.orders;
      const activeOrders = orders.filter(o => o.status !== 'entregado');
      const completedOrders = orders.filter(o => o.status === 'entregado');
      const totalRevenue = completedOrders.reduce((sum, order) => sum + parseFloat(order.total_amount), 0);

      setStats({
        totalOrders: orders.length,
        activeOrders: activeOrders.length,
        completedOrders: completedOrders.length,
        totalRevenue: totalRevenue,
        topCustomers: leaderboardResponse.data.leaderboard.slice(0, 5)
      });

      setRecentOrders(orders.slice(0, 10));
    } catch (error) {
      console.error('Error loading dashboard data:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDashboardData();
    setRefreshing(false);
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

  const handleOrderAction = (orderId, action) => {
    Alert.alert(
      'Acción de Administrador',
      `¿Deseas ${action} este pedido?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Confirmar', onPress: () => performOrderAction(orderId, action) }
      ]
    );
  };

  const performOrderAction = async (orderId, action) => {
    try {
      let newStatus = '';
      let notes = '';

      switch (action) {
        case 'aprobar':
          newStatus = 'lavando';
          notes = `Aprobado por administrador: ${user.full_name}`;
          break;
        case 'priorizar':
          notes = `Priorizado por administrador: ${user.full_name}`;
          break;
        case 'cancelar':
          newStatus = 'cancelado';
          notes = `Cancelado por administrador: ${user.full_name}`;
          break;
      }

      await orderService.updateOrderStatus(orderId, {
        status: newStatus || undefined,
        notes: notes
      });

      Alert.alert('Éxito', `Pedido ${action} correctamente`);
      loadDashboardData();
    } catch (error) {
      Alert.alert('Error', `No se pudo ${action} el pedido`);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>Dashboard Administrativo</Text>
          <Text style={styles.subtitle}>¡Hola, {user?.full_name}!</Text>
        </View>

        {/* Stats Cards */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.totalOrders}</Text>
            <Text style={styles.statLabel}>Total Pedidos</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.activeOrders}</Text>
            <Text style={styles.statLabel}>Activos</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{stats.completedOrders}</Text>
            <Text style={styles.statLabel}>Completados</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>${stats.totalRevenue.toFixed(2)}</Text>
            <Text style={styles.statLabel}>Ingresos</Text>
          </View>
        </View>

        {/* Quick Actions */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Acciones Rápidas</Text>
          <View style={styles.actionsGrid}>
            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => Alert.alert('Próximamente', 'Función en desarrollo')}
            >
              <Text style={styles.actionIcon}>👥</Text>
              <Text style={styles.actionTitle}>Usuarios</Text>
              <Text style={styles.actionSubtitle}>Gestionar clientes</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => Alert.alert('Próximamente', 'Función en desarrollo')}
            >
              <Text style={styles.actionIcon}>🎁</Text>
              <Text style={styles.actionTitle}>Promociones</Text>
              <Text style={styles.actionSubtitle}>Crear ofertas</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => Alert.alert('Próximamente', 'Función en desarrollo')}
            >
              <Text style={styles.actionIcon}>⚙️</Text>
              <Text style={styles.actionTitle}>Máquinas</Text>
              <Text style={styles.actionSubtitle}>Estado y control</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => Alert.alert('Próximamente', 'Función en desarrollo')}
            >
              <Text style={styles.actionIcon}>📊</Text>
              <Text style={styles.actionTitle}>Reportes</Text>
              <Text style={styles.actionSubtitle}>Analytics completos</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Top Customers */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Clientes VIP</Text>
          {stats.topCustomers.map((customer, index) => (
            <View key={index} style={styles.customerCard}>
              <View style={styles.customerRank}>
                <Text style={styles.rankNumber}>#{customer.rank}</Text>
              </View>
              <View style={styles.customerInfo}>
                <Text style={styles.customerName}>{customer.full_name}</Text>
                <Text style={styles.customerLevel}>{customer.level.toUpperCase()}</Text>
              </View>
              <Text style={styles.customerPoints}>{customer.points} pts</Text>
            </View>
          ))}
        </View>

        {/* Recent Orders */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Pedidos Recientes</Text>
          {recentOrders.map((order) => (
            <View key={order.id} style={styles.orderCard}>
              <View style={styles.orderHeader}>
                <Text style={styles.orderCode}>{order.qr_code}</Text>
                <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
                  <Text style={styles.statusText}>{order.status.toUpperCase()}</Text>
                </View>
              </View>

              <Text style={styles.clientName}>Cliente: {order.client_name}</Text>
              <Text style={styles.orderAmount}>${order.total_amount}</Text>
              <Text style={styles.orderDate}>
                {new Date(order.created_at).toLocaleString()}
              </Text>

              {order.status === 'recibido' && (
                <View style={styles.adminActions}>
                  <TouchableOpacity
                    style={styles.approveButton}
                    onPress={() => handleOrderAction(order.id, 'aprobar')}
                  >
                    <Text style={styles.actionButtonText}>✅ Aprobar</Text>
                  </TouchableOpacity>
                  
                  <TouchableOpacity
                    style={styles.priorityButton}
                    onPress={() => handleOrderAction(order.id, 'priorizar')}
                  >
                    <Text style={styles.actionButtonText}>⚡ Priorizar</Text>
                  </TouchableOpacity>
                </View>
              )}
            </View>
          ))}
        </View>

        {/* System Status */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Estado del Sistema</Text>
          <View style={styles.systemCard}>
            <View style={styles.systemItem}>
              <Text style={styles.systemLabel}>🟢 Sistema Operativo</Text>
              <Text style={styles.systemValue}>100%</Text>
            </View>
            <View style={styles.systemItem}>
              <Text style={styles.systemLabel}>🔄 Máquinas Activas</Text>
              <Text style={styles.systemValue}>8/10</Text>
            </View>
            <View style={styles.systemItem}>
              <Text style={styles.systemLabel}>👥 Usuarios Conectados</Text>
              <Text style={styles.systemValue}>24</Text>
            </View>
            <View style={styles.systemItem}>
              <Text style={styles.systemLabel}>📱 Notificaciones Enviadas</Text>
              <Text style={styles.systemValue}>156</Text>
            </View>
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
    flexWrap: 'wrap',
    paddingHorizontal: 20,
    marginBottom: 24,
    gap: 12,
  },
  statCard: {
    backgroundColor: '#FFFFFF',
    width: '48%',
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
    color: '#EF4444',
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
  customerCard: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    marginBottom: 8,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.05,
    shadowRadius: 2,
    elevation: 2,
  },
  customerRank: {
    width: 40,
    alignItems: 'center',
  },
  rankNumber: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#EF4444',
  },
  customerInfo: {
    flex: 1,
    marginLeft: 16,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  customerLevel: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  customerPoints: {
    fontSize: 14,
    fontWeight: '600',
    color: '#3B82F6',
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
  adminActions: {
    flexDirection: 'row',
    gap: 8,
  },
  approveButton: {
    flex: 1,
    backgroundColor: '#059669',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  priorityButton: {
    flex: 1,
    backgroundColor: '#F59E0B',
    paddingVertical: 8,
    paddingHorizontal: 12,
    borderRadius: 6,
    alignItems: 'center',
  },
  actionButtonText: {
    color: '#FFFFFF',
    fontSize: 12,
    fontWeight: '600',
  },
  systemCard: {
    backgroundColor: '#FFFFFF',
    padding: 16,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  systemItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: 8,
    borderBottomWidth: 1,
    borderBottomColor: '#F3F4F6',
  },
  systemLabel: {
    fontSize: 14,
    color: '#4B5563',
  },
  systemValue: {
    fontSize: 14,
    fontWeight: '600',
    color: '#1F2937',
  },
});
