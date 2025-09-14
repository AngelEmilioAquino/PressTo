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
import { orderService } from '../../services/api';

export default function OrderTrackingScreen({ navigation, route }) {
  const [orders, setOrders] = useState([]);
  const [selectedOrder, setSelectedOrder] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadOrders();
    if (route.params?.orderId) {
      loadOrderDetails(route.params.orderId);
    }
  }, [route.params]);

  const loadOrders = async () => {
    try {
      const response = await orderService.getOrders();
      setOrders(response.data.orders);
    } catch (error) {
      console.error('Error loading orders:', error);
      Alert.alert('Error', 'No se pudieron cargar los pedidos');
    }
  };

  const loadOrderDetails = async (orderId) => {
    try {
      const response = await orderService.getOrder(orderId);
      setSelectedOrder(response.data);
    } catch (error) {
      console.error('Error loading order details:', error);
    }
  };

  const onRefresh = async () => {
    setRefreshing(true);
    await loadOrders();
    if (selectedOrder) {
      await loadOrderDetails(selectedOrder.order.id);
    }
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

  const getStatusIcon = (status) => {
    const icons = {
      'recibido': '📦',
      'lavando': '🧼',
      'secando': '🌪️',
      'planchado': '✨',
      'listo': '✅',
      'entregado': '🎉'
    };
    return icons[status] || '📦';
  };

  const renderTimeline = (history) => {
    return (
      <View style={styles.timeline}>
        {history.map((item, index) => (
          <View key={item.id} style={styles.timelineItem}>
            <View style={styles.timelineLeft}>
              <View style={[styles.timelineIcon, { backgroundColor: getStatusColor(item.status) }]}>
                <Text style={styles.timelineIconText}>{getStatusIcon(item.status)}</Text>
              </View>
              {index < history.length - 1 && <View style={styles.timelineLine} />}
            </View>
            <View style={styles.timelineContent}>
              <Text style={styles.timelineStatus}>{item.status.toUpperCase()}</Text>
              <Text style={styles.timelineDate}>
                {new Date(item.created_at).toLocaleString()}
              </Text>
              {item.notes && <Text style={styles.timelineNotes}>{item.notes}</Text>}
              {item.changed_by_name && (
                <Text style={styles.timelineEmployee}>Por: {item.changed_by_name}</Text>
              )}
            </View>
          </View>
        ))}
      </View>
    );
  };

  if (selectedOrder) {
    return (
      <SafeAreaView style={styles.container}>
        <ScrollView
          style={styles.scrollView}
          refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
        >
          <View style={styles.header}>
            <TouchableOpacity 
              style={styles.backButton}
              onPress={() => setSelectedOrder(null)}
            >
              <Text style={styles.backButtonText}>← Volver</Text>
            </TouchableOpacity>
            <Text style={styles.orderCode}>{selectedOrder.order.qr_code}</Text>
          </View>

          <View style={styles.orderCard}>
            <View style={styles.orderHeader}>
              <Text style={styles.orderAmount}>${selectedOrder.order.total_amount}</Text>
              <View style={[styles.statusBadge, { backgroundColor: getStatusColor(selectedOrder.order.status) }]}>
                <Text style={styles.statusText}>{selectedOrder.order.status.toUpperCase()}</Text>
              </View>
            </View>
            
            {selectedOrder.order.estimated_delivery && (
              <Text style={styles.estimatedDelivery}>
                Entrega estimada: {new Date(selectedOrder.order.estimated_delivery).toLocaleString()}
              </Text>
            )}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Items del Pedido</Text>
            {selectedOrder.items.map((item) => (
              <View key={item.id} style={styles.itemCard}>
                <Text style={styles.itemType}>{item.garment_type}</Text>
                <Text style={styles.itemQuantity}>Cantidad: {item.quantity}</Text>
                <Text style={styles.itemPrice}>${item.price}</Text>
                {item.special_instructions && (
                  <Text style={styles.itemInstructions}>{item.special_instructions}</Text>
                )}
              </View>
            ))}
          </View>

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Seguimiento</Text>
            {renderTimeline(selectedOrder.history)}
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      <ScrollView
        style={styles.scrollView}
        refreshControl={<RefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        <View style={styles.header}>
          <Text style={styles.title}>Mis Pedidos</Text>
        </View>

        {orders.length > 0 ? (
          orders.map((order) => (
            <TouchableOpacity
              key={order.id}
              style={styles.orderCard}
              onPress={() => loadOrderDetails(order.id)}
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
            <Text style={styles.emptyIcon}>📦</Text>
            <Text style={styles.emptyText}>No tienes pedidos aún</Text>
            <TouchableOpacity 
              style={styles.emptyButton}
              onPress={() => navigation.navigate('Home')}
            >
              <Text style={styles.emptyButtonText}>Crear Primer Pedido</Text>
            </TouchableOpacity>
          </View>
        )}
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
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  backButton: {
    marginBottom: 16,
  },
  backButtonText: {
    fontSize: 16,
    color: '#3B82F6',
  },
  orderCode: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#1F2937',
  },
  orderCard: {
    backgroundColor: '#FFFFFF',
    marginHorizontal: 20,
    marginBottom: 16,
    padding: 16,
    borderRadius: 12,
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
  orderAmount: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#059669',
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
  orderDate: {
    fontSize: 14,
    color: '#6B7280',
  },
  estimatedDelivery: {
    fontSize: 14,
    color: '#059669',
    marginTop: 8,
  },
  section: {
    paddingHorizontal: 20,
    marginBottom: 24,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#1F2937',
    marginBottom: 16,
  },
  itemCard: {
    backgroundColor: '#F9FAFB',
    padding: 12,
    borderRadius: 8,
    marginBottom: 8,
  },
  itemType: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  itemQuantity: {
    fontSize: 14,
    color: '#6B7280',
  },
  itemPrice: {
    fontSize: 14,
    fontWeight: '600',
    color: '#059669',
  },
  itemInstructions: {
    fontSize: 12,
    color: '#6B7280',
    fontStyle: 'italic',
    marginTop: 4,
  },
  timeline: {
    paddingLeft: 8,
  },
  timelineItem: {
    flexDirection: 'row',
    marginBottom: 16,
  },
  timelineLeft: {
    alignItems: 'center',
    marginRight: 16,
  },
  timelineIcon: {
    width: 40,
    height: 40,
    borderRadius: 20,
    justifyContent: 'center',
    alignItems: 'center',
  },
  timelineIconText: {
    fontSize: 16,
  },
  timelineLine: {
    width: 2,
    flex: 1,
    backgroundColor: '#E5E7EB',
    marginTop: 8,
  },
  timelineContent: {
    flex: 1,
    paddingTop: 8,
  },
  timelineStatus: {
    fontSize: 16,
    fontWeight: '600',
    color: '#1F2937',
  },
  timelineDate: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  timelineNotes: {
    fontSize: 14,
    color: '#4B5563',
    marginTop: 4,
  },
  timelineEmployee: {
    fontSize: 12,
    color: '#6B7280',
    marginTop: 2,
  },
  emptyState: {
    alignItems: 'center',
    paddingVertical: 64,
  },
  emptyIcon: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyText: {
    fontSize: 18,
    color: '#6B7280',
    marginBottom: 24,
  },
  emptyButton: {
    backgroundColor: '#3B82F6',
    paddingHorizontal: 24,
    paddingVertical: 12,
    borderRadius: 8,
  },
  emptyButtonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '600',
  },
});
