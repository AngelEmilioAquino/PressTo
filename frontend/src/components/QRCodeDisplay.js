import React from 'react';
import { View, Text, StyleSheet, Image } from 'react-native';

export default function QRCodeDisplay({ qrData, orderCode, totalAmount }) {
  if (!qrData) return null;

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Código QR del Pedido</Text>
      <View style={styles.qrContainer}>
        <Image 
          source={{ uri: qrData }} 
          style={styles.qrImage}
          resizeMode="contain"
        />
      </View>
      <Text style={styles.orderCode}>{orderCode}</Text>
      <Text style={styles.amount}>Total: ${totalAmount}</Text>
      <Text style={styles.instruction}>Muestra este código en la sucursal</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 15,
    margin: 20,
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
    backgroundColor: 'white',
    padding: 10,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  qrImage: {
    width: 200,
    height: 200,
  },
  orderCode: {
    fontSize: 16,
    fontWeight: 'bold',
    marginTop: 15,
    color: '#007AFF',
  },
  amount: {
    fontSize: 14,
    color: '#666',
    marginTop: 5,
  },
  instruction: {
    fontSize: 12,
    color: '#999',
    marginTop: 10,
    textAlign: 'center',
  },
});
