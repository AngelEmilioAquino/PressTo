import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, ActivityIndicator } from 'react-native';
import { queueService } from '../services/api';

export default function QueueComponent({ orderId, onPositionUpdate }) {
  const [queueData, setQueueData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    loadQueueStatus();
    const interval = setInterval(loadQueueStatus, 30000); // Update every 30 seconds
    return () => clearInterval(interval);
  }, [orderId]);

  const loadQueueStatus = async () => {
    try {
      const response = await queueService.getQueueStatus();
      const orderQueue = response.data.orders.find(order => order.id === orderId);
      
      if (orderQueue) {
        setQueueData(orderQueue);
        onPositionUpdate?.(orderQueue.position);
      }
    } catch (error) {
      console.error('Error loading queue status:', error);
    } finally {
      setLoading(false);
    }
  };

  if (loading) {
    return (
      <View style={styles.container}>
        <ActivityIndicator size="small" color="#333" />
        <Text style={styles.loadingText}>Cargando posición...</Text>
      </View>
    );
  }

  if (!queueData) {
    return (
      <View style={styles.container}>
        <Text style={styles.noQueueText}>No hay información de fila</Text>
      </View>
    );
  }

  const estimatedTime = queueData.position * 15; // 15 minutes per order
  const statusColor = getStatusColor(queueData.status);

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>Posición en Fila</Text>
        <View style={[styles.statusBadge, { backgroundColor: statusColor }]}>
          <Text style={styles.statusText}>{queueData.status}</Text>
        </View>
      </View>
      
      <View style={styles.positionContainer}>
        <Text style={styles.positionNumber}>#{queueData.position}</Text>
        <Text style={styles.positionLabel}>de {queueData.total_orders} pedidos</Text>
      </View>
      
      <View style={styles.timeContainer}>
        <Text style={styles.timeLabel}>Tiempo estimado:</Text>
        <Text style={styles.timeValue}>{estimatedTime} minutos</Text>
      </View>
      
      <View style={styles.progressContainer}>
        <View style={styles.progressBar}>
          <View 
            style={[
              styles.progressFill, 
              { width: `${((queueData.total_orders - queueData.position) / queueData.total_orders) * 100}%` }
            ]} 
          />
        </View>
        <Text style={styles.progressText}>
          {Math.round(((queueData.total_orders - queueData.position) / queueData.total_orders) * 100)}% completado
        </Text>
      </View>
    </View>
  );
}

function getStatusColor(status) {
  const colors = {
    'en_fila': '#ff6b35',
    'procesando': '#007AFF',
    'lavando': '#34C759',
    'secando': '#FF9500',
    'planchado': '#5856D6',
    'listo': '#32D74B'
  };
  return colors[status] || '#666';
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: '#fafafa',
    borderRadius: 10,
    padding: 20,
    marginVertical: 10,
    borderWidth: 1,
    borderColor: '#e0e0e0',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  statusBadge: {
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 15,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: '600',
    textTransform: 'capitalize',
  },
  positionContainer: {
    alignItems: 'center',
    marginBottom: 15,
  },
  positionNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#333',
  },
  positionLabel: {
    fontSize: 16,
    color: '#666',
    marginTop: 5,
  },
  timeContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 15,
  },
  timeLabel: {
    fontSize: 16,
    color: '#666',
  },
  timeValue: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  progressContainer: {
    marginTop: 10,
  },
  progressBar: {
    height: 8,
    backgroundColor: '#e0e0e0',
    borderRadius: 4,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: '#333',
    borderRadius: 4,
  },
  progressText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 5,
  },
  loadingText: {
    fontSize: 14,
    color: '#666',
    marginLeft: 10,
  },
  noQueueText: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
  },
});