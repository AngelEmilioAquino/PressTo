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

export default function DeliveryHomeScreen() {
  const { user } = useAuthStore();
  const [deliveries, setDeliveries] = useState([]);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadDeliveries();
  }, []);

  const loadDeliveries = async () => {
    try {
      const response = await orderService.getOrders();
      // Filter orders ready for delivery or assigned to this delivery person
      const deliveryOrders = response.data.orders.filter(
        order => order.status === 'listo' || order.delivery_id === user.id
      );
      setDeliveries(deliveryOrders);
    } catch (error) {
      console.error('Error loading deliveries:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadDeliveries();
    setRefreshing(false);
  };

  const handleTakeDelivery = (orderId) => {
    Alert.alert(
      'Tomar Entrega',
      '¿Deseas tomar esta entrega?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Tomar', onPress: () => assignDelivery(orderId) }
      ]
    );
  };

  const assignDelivery = async (orderId) => {
    try {
      await orderService.updateOrderStatus(orderId, {
        status: 'en_camino',
        delivery_id: user.id,
        notes: `Entrega asignada a ${user.full_name}`
      });
      
      Alert.alert('Éxito', 'Entrega asignada correctamente');
      loadDeliveries();
    } catch (error) {
      Alert.alert('Error', 'No se pudo asignar la entrega');
    }
  };

  const handleCompleteDelivery = (orderId) => {
    Alert.alert(
      'Completar Entrega',
      '¿Confirmas que el pedido fue entregado?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Confirmar', onPress: () => completeDelivery(orderId) }
      ]
    );
  };

  const completeDelivery = async (orderId) => {
    try {
      await orderService.updateOrderStatus(orderId, {
        status: 'entregado',
        notes: `Entregado por ${user.full_name}`
      });
      
      Alert.alert('Éxito', 'Entrega completada correctamente');
      loadDeliveries();
    } catch (error) {
      Alert.alert('Error', 'No se pudo completar la entrega');
    }
  };

  const getDeliveryStatusColor = (order) => {
    if (order.delivery_id === user.id) return '#3B82F6'; // Assigned to me
    if (order.status === 'listo') return '#059669'; // Ready for pickup
    return '#6B7280';
  };

  const getDeliveryStatusText = (order) => {
    if (order.delivery_id === user.id) return 'ASIGNADO';
    if (order.status === 'listo') return 'DISPONIBLE';
    return order.status.toUpperCase();
  };

  const myDeliveries = deliveries.filter(d => d.delivery_id === user.id);
  const availableDeliveries = deliveries.filter(d => !d.delivery_id && d.status === 'listo');

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* Header */}
        <View style={styles.header}>
          <Text style={styles.greeting}>¡Hola, {user?.full_name}!</Text>
          <Text style={styles.subtitle}>Entregas del día</Text>
        </View>

        {/* Stats */}
        <View style={styles.statsContainer}>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{myDeliveries.length}</Text>
            <Text style={styles.statLabel}>Mis Entregas</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>{availableDeliveries.length}</Text>
            <Text style={styles.statLabel}>Disponibles</Text>
          </View>
          <View style={styles.statCard}>
            <Text style={styles.statValue}>
              {deliveries.filter(d => d.status === 'entregado').length}
            </Text>
            <Text style={styles.statLabel}>Completadas</Text>
          </View>
        </View>

        {/* My Deliveries */}
        {myDeliveries.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Mis Entregas Asignadas</Text>
            {myDeliveries.map((delivery) => (
              <View key={delivery.id} style={styles.deliveryCard}>
                <View style={styles.deliveryHeader}>
                  <Text style={styles.orderCode}>{delivery.qr_code}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getDeliveryStatusColor(delivery) }]}>
                    <Text style={styles.statusText}>{getDeliveryStatusText(delivery)}</Text>
                  </View>
                </View>

                <Text style={styles.clientName}>Cliente: {delivery.client_name}</Text>
                <Text style={styles.orderAmount}>${delivery.total_amount}</Text>
                
                {delivery.delivery_address && (
                  <View style={styles.addressContainer}>
                    <Text style={styles.addressLabel}>📍 Dirección:</Text>
                    <Text style={styles.addressText}>{delivery.delivery_address}</Text>
                  </View>
                )}

                <View style={styles.deliveryActions}>
                  <TouchableOpacity
                    style={styles.mapButton}
                    onPress={() => Alert.alert('Próximamente', 'Integración con mapas en desarrollo')}
                  >
                    <Text style={styles.mapButtonText}>🗺️ Ver Ruta</Text>
                  </TouchableOpacity>

                  <TouchableOpacity
                    style={styles.completeButton}
                    onPress={() => handleCompleteDelivery(delivery.id)}
                  >
                    <Text style={styles.completeButtonText}>✅ Entregar</Text>
                  </TouchableOpacity>
                </View>
              </View>
            ))}
          </View>
        )}

        {/* Available Deliveries */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Entregas Disponibles</Text>
          {availableDeliveries.length > 0 ? (
            availableDeliveries.map((delivery) => (
              <View key={delivery.id} style={styles.deliveryCard}>
                <View style={styles.deliveryHeader}>
                  <Text style={styles.orderCode}>{delivery.qr_code}</Text>
                  <View style={[styles.statusBadge, { backgroundColor: getDeliveryStatusColor(delivery) }]}>
                    <Text style={styles.statusText}>{getDeliveryStatusText(delivery)}</Text>
                  </View>
                </View>

                <Text style={styles.clientName}>Cliente: {delivery.client_name}</Text>
                <Text style={styles.orderAmount}>${delivery.total_amount}</Text>
                
                {delivery.delivery_address && (
                  <View style={styles.addressContainer}>
                    <Text style={styles.addressLabel}>📍 Dirección:</Text>
                    <Text style={styles.addressText}>{delivery.delivery_address}</Text>
                  </View>
                )}

                <TouchableOpacity
                  style={styles.takeButton}
                  onPress={() => handleTakeDelivery(delivery.id)}
                >
                  <Text style={styles.takeButtonText}>Tomar Entrega</Text>
                </TouchableOpacity>
              </View>
            ))
          ) : (
            <View style={styles.emptyState}>
              <Text style={styles.emptyIcon}>🚚</Text>
              <Text style={styles.emptyText}>No hay entregas disponibles</Text>
              <Text style={styles.emptySubtext}>Revisa más tarde</Text>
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
              <Text style={styles.actionIcon}>📱</Text>
              <Text style={styles.actionTitle}>Escanear QR</Text>
              <Text style={styles.actionSubtitle}>Confirmar entrega</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => Alert.alert('Próximamente', 'Función en desarrollo')}
            >
              <Text style={styles.actionIcon}>📍</Text>
              <Text style={styles.actionTitle}>Mi Ubicación</Text>
              <Text style={styles.actionSubtitle}>Compartir posición</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => Alert.alert('Próximamente', 'Función en desarrollo')}
            >
              <Text style={styles.actionIcon}>📊</Text>
              <Text style={styles.actionTitle}>Mis Estadísticas</Text>
              <Text style={styles.actionSubtitle}>Entregas del mes</Text>
            </TouchableOpacity>

            <TouchableOpacity 
              style={styles.actionCard}
              onPress={() => Alert.alert('Próximamente', 'Función en desarrollo')}
            >
              <Text style={styles.actionIcon}>💰</Text>
              <Text style={styles.actionTitle}>Ganancias</Text>
              <Text style={styles.actionSubtitle}>Ingresos del día</Text>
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
    color: '#F59E0B',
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
  deliveryCard: {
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
  deliveryHeader: {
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
    marginBottom: 8,
  },
  addressContainer: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    marginBottom: 12,
  },
  addressLabel: {
    fontSize: 12,
    color: '#6B7280',
    marginBottom: 4,
  },
  addressText: {
    fontSize: 14,
    color: '#1F2937',
  },
  deliveryActions: {
    flexDirection: 'row',
    gap: 8,
  },
  mapButton: {
    flex: 1,
    backgroundColor: '#3B82F6',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  mapButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  completeButton: {
    flex: 1,
    backgroundColor: '#059669',
    paddingVertical: 10,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  completeButtonText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '600',
  },
  takeButton: {
    backgroundColor: '#F59E0B',
    paddingVertical: 12,
    paddingHorizontal: 16,
    borderRadius: 8,
    alignItems: 'center',
  },
  takeButtonText: {
    color: '#FFFFFF',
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
