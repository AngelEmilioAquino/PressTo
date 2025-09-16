import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

export default function OrderQRCode({ order }) {
  if (!order) return null;

  const qrData = JSON.stringify({
    orderId: order.id,
    qrCode: order.qr_code,
    clientName: order.client_name,
    totalAmount: order.total_amount,
    status: order.status,
    createdAt: order.created_at
  });

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Código QR del Pedido</Text>
      <View style={styles.qrContainer}>
        <QRCode
          value={qrData}
          size={200}
          color="black"
          backgroundColor="white"
        />
      </View>
      <Text style={styles.qrCode}>{order.qr_code}</Text>
      <Text style={styles.instruction}>
        Muestra este código al empleado para seguimiento
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 10,
    margin: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    color: '#333',
  },
  qrContainer: {
    padding: 15,
    backgroundColor: 'white',
    borderRadius: 10,
    marginBottom: 10,
  },
  qrCode: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
    marginBottom: 5,
  },
  instruction: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});
