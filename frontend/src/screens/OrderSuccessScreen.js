import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, ScrollView } from 'react-native';
import QRCodeDisplay from '../components/QRCodeDisplay';

export default function OrderSuccessScreen({ route, navigation }) {
  const { order, qrCode } = route.params;

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>¡Pedido Creado!</Text>
        <Text style={styles.subtitle}>Tu pedido ha sido procesado exitosamente</Text>
      </View>

      <QRCodeDisplay 
        qrData={qrCode}
        orderCode={order.qr_code}
        totalAmount={order.total_amount}
      />

      <View style={styles.details}>
        <Text style={styles.detailTitle}>Detalles del Pedido</Text>
        <Text style={styles.detailText}>Código: {order.qr_code}</Text>
        <Text style={styles.detailText}>Total: ${order.total_amount}</Text>
        <Text style={styles.detailText}>Pago: Contraentrega</Text>
        <Text style={styles.detailText}>Entrega estimada: 48 horas</Text>
      </View>

      <View style={styles.buttons}>
        <TouchableOpacity 
          style={styles.button}
          onPress={() => navigation.navigate('OrderDetail', { orderId: order.id })}
        >
          <Text style={styles.buttonText}>Ver Detalles</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.button, styles.primaryButton]}
          onPress={() => navigation.navigate('ClientDashboard')}
        >
          <Text style={[styles.buttonText, styles.primaryButtonText]}>Ir al Dashboard</Text>
        </TouchableOpacity>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    alignItems: 'center',
    padding: 30,
    backgroundColor: '#28a745',
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    color: 'white',
    marginBottom: 10,
  },
  subtitle: {
    fontSize: 16,
    color: 'white',
    textAlign: 'center',
  },
  details: {
    backgroundColor: 'white',
    margin: 20,
    padding: 20,
    borderRadius: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  detailTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  detailText: {
    fontSize: 16,
    marginBottom: 8,
    color: '#666',
  },
  buttons: {
    padding: 20,
    gap: 15,
  },
  button: {
    backgroundColor: 'white',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#007AFF',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#007AFF',
  },
  primaryButtonText: {
    color: 'white',
  },
});
