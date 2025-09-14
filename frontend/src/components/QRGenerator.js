import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, Clipboard } from 'react-native';
import QRCode from 'react-native-qrcode-svg';

export default function QRGenerator({ 
  value, 
  size = 200, 
  showCode = true, 
  title = "Código QR",
  copyable = true 
}) {
  
  const copyToClipboard = () => {
    if (copyable && value) {
      Clipboard.setString(value);
      Alert.alert('📋 Copiado', 'Código copiado al portapapeles');
    }
  };

  if (!value) {
    return (
      <View style={styles.container}>
        <Text style={styles.errorText}>No hay código para mostrar</Text>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      {title && <Text style={styles.title}>{title}</Text>}
      
      <View style={styles.qrContainer}>
        <QRCode
          value={value}
          size={size}
          color="black"
          backgroundColor="white"
          logo={require('../../assets/icon.png')} // Optional logo
          logoSize={30}
          logoBackgroundColor="white"
          logoMargin={2}
          logoBorderRadius={15}
          enableLinearGradient={true}
          linearGradient={['#007AFF', '#0056CC']}
          gradientDirection={[170, 0, 0, 0]}
        />
      </View>

      {showCode && (
        <View style={styles.codeContainer}>
          <Text style={styles.codeLabel}>Código:</Text>
          <TouchableOpacity 
            style={styles.codeButton}
            onPress={copyToClipboard}
            disabled={!copyable}
          >
            <Text style={styles.codeText}>{value}</Text>
            {copyable && <Text style={styles.copyIcon}>📋</Text>}
          </TouchableOpacity>
        </View>
      )}

      <View style={styles.infoContainer}>
        <Text style={styles.infoText}>
          • Escanea con cualquier app de QR{'\n'}
          • Válido para empleados y delivery{'\n'}
          • Contiene información encriptada
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    padding: 20,
    backgroundColor: 'white',
    borderRadius: 15,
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
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  codeContainer: {
    marginTop: 15,
    alignItems: 'center',
  },
  codeLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  codeButton: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 15,
    paddingVertical: 10,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#e9ecef',
  },
  codeText: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#007AFF',
    marginRight: 8,
  },
  copyIcon: {
    fontSize: 16,
  },
  infoContainer: {
    marginTop: 15,
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
    width: '100%',
  },
  infoText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    lineHeight: 16,
  },
  errorText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
});
