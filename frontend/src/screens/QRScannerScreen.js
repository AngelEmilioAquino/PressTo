import React, { useState } from 'react';
import { View, Text, StyleSheet, Alert, TouchableOpacity, TextInput, Clipboard } from 'react-native';
import { qrService } from '../services/api';
import { useAuthStore } from '../store/authStore';

export default function QRScannerScreen({ navigation }) {
  const { user } = useAuthStore();
  const [qrInput, setQrInput] = useState('');
  const [loading, setLoading] = useState(false);

  const validateQRCode = async (qrData) => {
    setLoading(true);
    try {
      const response = await qrService.validateQR({
        qrString: qrData,
        scannerUserId: user.id,
        scannerRole: user.role
      });

      if (response.data.valid) {
        Alert.alert(
          '✅ QR Válido',
          `Pedido: ${response.data.order_data.order_id}\nTotal: $${response.data.order_data.total_amount}`,
          [
            {
              text: 'Ver Detalles',
              onPress: () => navigation.navigate('OrderDetail', { 
                orderId: response.data.order_data.order_id 
              })
            },
            { text: 'OK' }
          ]
        );
      } else {
        Alert.alert('❌ QR Inválido', response.data.error);
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo validar el QR');
    } finally {
      setLoading(false);
    }
  };

  const handleManualValidation = async () => {
    if (!qrInput.trim()) {
      Alert.alert('Error', 'Ingresa un código QR');
      return;
    }
    await validateQRCode(qrInput);
  };

  const simulateQRScan = () => {
    setQrInput('PRESSTO-001');
  };

  const pasteFromClipboard = async () => {
    try {
      const clipboardContent = await Clipboard.getString();
      if (clipboardContent) {
        setQrInput(clipboardContent);
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo pegar del portapapeles');
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.title}>📱 Escanear QR</Text>
        <Text style={styles.subtitle}>Ingresa o pega el código del pedido</Text>
      </View>

      <View style={styles.content}>
        <View style={styles.inputContainer}>
          <TextInput
            style={styles.input}
            value={qrInput}
            onChangeText={setQrInput}
            placeholder="Ej: PRESSTO-001"
            autoCapitalize="characters"
          />
          
          <TouchableOpacity
            style={styles.pasteButton}
            onPress={pasteFromClipboard}
          >
            <Text style={styles.pasteButtonText}>📋</Text>
          </TouchableOpacity>
        </View>
        
        <TouchableOpacity
          style={styles.validateButton}
          onPress={handleManualValidation}
          disabled={loading}
        >
          <Text style={styles.validateButtonText}>
            {loading ? 'Validando...' : '🔍 Validar Código'}
          </Text>
        </TouchableOpacity>

        <View style={styles.quickActions}>
          <TouchableOpacity
            style={styles.simulateButton}
            onPress={simulateQRScan}
          >
            <Text style={styles.simulateButtonText}>
              🧪 Código de Prueba
            </Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoBox}>
          <Text style={styles.infoTitle}>💡 Cómo usar</Text>
          <Text style={styles.infoText}>
            • Ingresa el código del pedido manualmente{'\n'}
            • Pega desde el portapapeles con 📋{'\n'}
            • Los códigos tienen formato PRESSTO-XXX{'\n'}
            • Válido para empleados y delivery
          </Text>
        </View>

        <View style={styles.roleInfo}>
          <Text style={styles.roleText}>
            👤 Escaneando como: {user.role}
          </Text>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: 'white',
    paddingTop: 60,
    paddingBottom: 30,
    paddingHorizontal: 20,
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
  },
  inputContainer: {
    flexDirection: 'row',
    marginBottom: 20,
  },
  input: {
    flex: 1,
    backgroundColor: 'white',
    borderRadius: 12,
    padding: 18,
    fontSize: 16,
    borderWidth: 1,
    borderColor: '#e1e5e9',
    textAlign: 'center',
    marginRight: 10,
  },
  pasteButton: {
    backgroundColor: '#6c757d',
    borderRadius: 12,
    padding: 18,
    justifyContent: 'center',
    alignItems: 'center',
    minWidth: 60,
  },
  pasteButtonText: {
    fontSize: 20,
  },
  validateButton: {
    backgroundColor: '#007AFF',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 20,
    shadowColor: '#007AFF',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  validateButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  quickActions: {
    marginBottom: 30,
  },
  simulateButton: {
    backgroundColor: '#28a745',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  simulateButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  infoBox: {
    backgroundColor: 'white',
    padding: 20,
    borderRadius: 12,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    lineHeight: 20,
  },
  roleInfo: {
    backgroundColor: '#e3f2fd',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  roleText: {
    fontSize: 16,
    color: '#1976d2',
    fontWeight: '600',
    textTransform: 'capitalize',
  },
});
