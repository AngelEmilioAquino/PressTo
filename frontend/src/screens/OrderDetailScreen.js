import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView, Image, TouchableOpacity } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { orderService } from '../services/api';

export default function OrderDetailScreen({ route }) {
  const { orderId, qrCode } = route.params;
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadOrderDetail();
  }, []);

  const loadOrderDetail = async () => {
    try {
      const response = await orderService.getOrder(orderId);
      setOrder(response.data.order);
    } catch (error) {
      console.error('Error loading order detail:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.loadingContainer}>
        <Text>Cargando...</Text>
      </View>
    );
  }

  if (!order) {
    return (
      <View style={styles.errorContainer}>
        <Text>Pedido no encontrado</Text>
      </View>
    );
  }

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

  return (
    <ScrollView style={styles.container}>
      {/* Order Header */}
      <View style={styles.header}>
        <Text style={styles.orderCode}>{order.qr_code}</Text>
        <View style={[styles.statusBadge, { backgroundColor: getStatusColor(order.status) }]}>
          <Text style={styles.statusText}>{order.status}</Text>
        </View>
      </View>

      {/* QR Code */}
      {qrCode && (
        <View style={styles.qrSection}>
          <Text style={styles.sectionTitle}>📱 Código QR</Text>
          <View style={styles.qrWrapper}>
            <QRCode
              value={qrCode}
              size={200}
              color="black"
              backgroundColor="white"
            />
          </View>
          <Text style={styles.qrHint}>Muestra este código al empleado</Text>
        </View>
      )}

      {/* Order Photos */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📸 Fotos del Pedido</Text>
        <View style={styles.photosContainer}>
          <View style={styles.photoSection}>
            <Text style={styles.photoLabel}>Antes del lavado:</Text>
            <Image 
              source={{ uri: 'https://via.placeholder.com/150x150/007AFF/FFFFFF?text=ANTES' }}
              style={styles.orderPhoto}
            />
          </View>
          <View style={styles.photoSection}>
            <Text style={styles.photoLabel}>Después del lavado:</Text>
            <Image 
              source={{ uri: 'https://via.placeholder.com/150x150/34C759/FFFFFF?text=DESPUES' }}
              style={styles.orderPhoto}
            />
          </View>
        </View>
      </View>

      {/* Order Info */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📋 Información del Pedido</Text>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Cliente:</Text>
          <Text style={styles.infoValue}>{order.client_name}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Total:</Text>
          <Text style={styles.infoValue}>${order.total_amount}</Text>
        </View>
        <View style={styles.infoRow}>
          <Text style={styles.infoLabel}>Creado:</Text>
          <Text style={styles.infoValue}>
            {new Date(order.created_at).toLocaleDateString()}
          </Text>
        </View>
        {order.estimated_delivery && (
          <View style={styles.infoRow}>
            <Text style={styles.infoLabel}>Entrega estimada:</Text>
            <Text style={styles.infoValue}>
              {new Date(order.estimated_delivery).toLocaleDateString()}
            </Text>
          </View>
        )}
      </View>

      {/* Items */}
      {order.items && order.items.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>👕 Artículos</Text>
          {order.items.map((item, index) => (
            <View key={index} style={styles.itemCard}>
              <Text style={styles.itemName}>{item.garment_type}</Text>
              <Text style={styles.itemDetails}>
                Cantidad: {item.quantity} | Precio: ${item.price}
              </Text>
              {item.special_instructions && (
                <Text style={styles.itemInstructions}>
                  📝 {item.special_instructions}
                </Text>
              )}
            </View>
          ))}
        </View>
      )}

      {/* Address */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📍 Direcciones</Text>
        <View style={styles.addressCard}>
          <Text style={styles.addressLabel}>Recogida:</Text>
          <Text style={styles.addressText}>{order.pickup_address}</Text>
        </View>
        <View style={styles.addressCard}>
          <Text style={styles.addressLabel}>Entrega:</Text>
          <Text style={styles.addressText}>{order.delivery_address}</Text>
        </View>
      </View>

      {/* History */}
      {order.history && order.history.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📈 Historial</Text>
          {order.history.map((entry, index) => (
            <View key={index} style={styles.historyItem}>
              <View style={styles.historyHeader}>
                <Text style={styles.historyStatus}>{entry.status}</Text>
                <Text style={styles.historyDate}>
                  {new Date(entry.created_at).toLocaleDateString()}
                </Text>
              </View>
              <Text style={styles.historyUser}>Por: {entry.changed_by_name}</Text>
              {entry.notes && (
                <Text style={styles.historyNotes}>{entry.notes}</Text>
              )}
            </View>
          ))}
        </View>
      )}
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  loadingContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  errorContainer: { flex: 1, justifyContent: 'center', alignItems: 'center' },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  orderCode: { fontSize: 24, fontWeight: 'bold', color: '#333' },
  statusBadge: { paddingHorizontal: 15, paddingVertical: 8, borderRadius: 15 },
  statusText: { color: 'white', fontSize: 14, fontWeight: '600' },
  qrSection: {
    backgroundColor: 'white',
    padding: 20,
    alignItems: 'center',
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
  },
  qrWrapper: {
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 10,
    marginVertical: 10,
  },
  qrHint: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginTop: 10,
  },
  section: {
    backgroundColor: 'white',
    margin: 10,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: { fontSize: 18, fontWeight: 'bold', marginBottom: 15, color: '#333' },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  infoLabel: { fontSize: 16, color: '#666' },
  infoValue: { fontSize: 16, fontWeight: '600', color: '#333' },
  itemCard: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  itemName: { fontSize: 16, fontWeight: 'bold', textTransform: 'capitalize' },
  itemDetails: { fontSize: 14, color: '#666', marginTop: 5 },
  itemInstructions: { fontSize: 12, color: '#007AFF', marginTop: 5, fontStyle: 'italic' },
  addressCard: { marginBottom: 15 },
  addressLabel: { fontSize: 14, fontWeight: 'bold', color: '#333', marginBottom: 5 },
  addressText: { fontSize: 14, color: '#666' },
  historyItem: {
    borderLeftWidth: 3,
    borderLeftColor: '#007AFF',
    paddingLeft: 15,
    marginBottom: 15,
  },
  historyHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  historyStatus: { fontSize: 16, fontWeight: 'bold', textTransform: 'capitalize' },
  historyDate: { fontSize: 12, color: '#666' },
  historyUser: { fontSize: 14, color: '#666', marginTop: 2 },
  historyNotes: { fontSize: 14, color: '#333', marginTop: 5 },
});
