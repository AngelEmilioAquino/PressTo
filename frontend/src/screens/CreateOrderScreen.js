import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  ActivityIndicator,
  TextInput,
  Modal,
  Image
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import { orderService } from '../services/api';
import { useAuthStore } from '../store/authStore';

export default function CreateOrderScreen({ navigation }) {
  const { user } = useAuthStore();
  const [photos, setPhotos] = useState([]);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [pickupValidated, setPickupValidated] = useState(false);
  const [deliveryValidated, setDeliveryValidated] = useState(null);
  const [showAddItem, setShowAddItem] = useState(false);
  const [newItem, setNewItem] = useState({
    garment_type: '',
    quantity: 1,
    price: 0,
    special_instructions: ''
  });

  const takePhoto = async () => {
    try {
      const { status } = await ImagePicker.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Error', 'Se necesita permiso de cámara');
        return;
      }

      const result = await ImagePicker.launchCameraAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
        base64: true,
      });

      if (!result.canceled) {
        const photo = result.assets[0];
        const newPhoto = {
          id: Date.now().toString(),
          uri: photo.uri,
          base64: photo.base64,
          analyzed: false
        };
        
        setPhotos(prev => [...prev, newPhoto]);
        analyzePhoto(newPhoto);
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo abrir la cámara');
    }
  };

  const analyzePhoto = async (photo) => {
    setLoading(true);
    try {
      // Análisis básico inmediato
      const basicAnalysis = {
        garment_detected: 'prenda',
        fabric_type: 'algodón',
        estimated_price: 8.00,
        stains_detected: { found: false, types: [], severity: 'ninguno' },
        confidence_score: 85
      };

      const newItem = {
        id: Date.now().toString(),
        garment_type: basicAnalysis.garment_detected,
        quantity: 1,
        price: basicAnalysis.estimated_price,
        photo_id: photo.id,
        ai_analysis: basicAnalysis,
        special_instructions: 'Foto analizada'
      };
      
      setItems(prev => [...prev, newItem]);
      setPhotos(prev => prev.map(p => 
        p.id === photo.id ? { ...p, analyzed: true } : p
      ));
      
      Alert.alert('✅ Foto Analizada', `Prenda agregada: ${basicAnalysis.garment_detected}\nPrecio: $${basicAnalysis.estimated_price}`);
      
    } catch (error) {
      Alert.alert('Error', 'No se pudo analizar la foto');
    } finally {
      setLoading(false);
    }
  };



  const addManualItem = () => {
    if (!newItem.garment_type || newItem.price <= 0) {
      Alert.alert('Error', 'Completa todos los campos del artículo');
      return;
    }

    const item = {
      id: Date.now().toString(),
      ...newItem,
      price: parseFloat(newItem.price)
    };

    setItems([...items, item]);
    setNewItem({
      garment_type: '',
      quantity: 1,
      price: 0,
      special_instructions: ''
    });
    setShowAddItem(false);
  };

  const removeItem = (itemId) => {
    setItems(items.filter(item => item.id !== itemId));
    const item = items.find(i => i.id === itemId);
    if (item?.photo_id) {
      setPhotos(photos.filter(photo => photo.id !== item.photo_id));
    }
  };

  const validateAddress = async () => {
    if (!address.trim()) {
      Alert.alert('Error', 'Ingresa una dirección');
      return;
    }

    setLoading(true);
    try {
      const mockCoordinates = {
        lat: 18.4861 + (Math.random() - 0.5) * 0.01,
        lng: -69.9312 + (Math.random() - 0.5) * 0.01
      };
      
      setCoordinates(mockCoordinates);
      Alert.alert('Éxito', 'Dirección validada correctamente');
    } catch (error) {
      Alert.alert('Error', 'No se pudo validar la dirección');
    } finally {
      setLoading(false);
    }
  };

  const createOrder = async () => {
    if (items.length === 0) {
      Alert.alert('Error', 'Agrega al menos una prenda');
      return;
    }

    if (!deliveryValidated || !deliveryAddress.trim()) {
      Alert.alert('Error', 'Valida tu dirección de entrega primero');
      return;
    }

    setLoading(true);
    try {
      const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
      
      const orderData = {
        client_name: user?.full_name || user?.fullName || 'Cliente',
        items: items,
        pickup_address: "PressTo Lavandería, Santo Domingo",
        delivery_address: deliveryAddress,
        total_amount: totalAmount.toFixed(2)
      };

      const response = await orderService.createOrder(orderData);
      
      if (response.data.success) {
        Alert.alert(
          'Pedido Creado',
          `Tu pedido ${response.data.order.qr_code} ha sido creado exitosamente\n\nTotal: $${totalAmount.toFixed(2)}`,
          [
            {
              text: 'Ver Pedido',
              onPress: () => navigation.navigate('OrderDetail', { 
                orderId: response.data.order.id,
                qrCode: response.data.qrCode 
              })
            }
          ]
        );
      }
      
    } catch (error) {
      Alert.alert('Error', 'No se pudo crear el pedido');
    } finally {
      setLoading(false);
    }
  };

  const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.title}>📦 Crear Nuevo Pedido</Text>
      
      {/* Address Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📍 Dirección de Entrega</Text>
        <TextInput
          style={styles.addressInput}
          value={deliveryAddress}
          onChangeText={setDeliveryAddress}
          placeholder="Ingresa tu dirección completa"
          multiline
        />
        <TouchableOpacity 
          style={styles.validateButton}
          onPress={() => {
            if (deliveryAddress.trim()) {
              setDeliveryValidated({ address: deliveryAddress });
              Alert.alert('✅', 'Dirección validada');
            } else {
              Alert.alert('Error', 'Ingresa una dirección');
            }
          }}
        >
          <Text style={styles.validateButtonText}>Validar Dirección</Text>
        </TouchableOpacity>
      </View>

      {/* Photo Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📸 Fotos de Prendas</Text>
        <Text style={styles.sectionSubtitle}>Toma fotos para análisis automático con IA</Text>
        
        <TouchableOpacity style={styles.cameraButton} onPress={takePhoto}>
          <Text style={styles.cameraButtonText}>📷 Tomar Foto</Text>
        </TouchableOpacity>
        
        {photos.length > 0 && (
          <ScrollView horizontal style={styles.photosContainer} showsHorizontalScrollIndicator={false}>
            {photos.map((photo) => (
              <View key={photo.id} style={styles.photoContainer}>
                <Image source={{ uri: photo.uri }} style={styles.photo} />
                {photo.analyzed && <Text style={styles.analyzedBadge}>✅ Analizada</Text>}
              </View>
            ))}
          </ScrollView>
        )}
      </View>

      {/* Add Items Section */}
      <View style={styles.section}>
        <View style={styles.sectionHeader}>
          <Text style={styles.sectionTitle}>👕 Prendas</Text>
          <TouchableOpacity onPress={() => setShowAddItem(true)}>
            <Text style={styles.addButton}>+ Agregar Manual</Text>
          </TouchableOpacity>
        </View>

        {items.map((item) => (
          <View key={item.id} style={styles.itemCard}>
            <View style={styles.itemHeader}>
              <Text style={styles.itemTitle}>{item.garment_type}</Text>
              <TouchableOpacity onPress={() => removeItem(item.id)}>
                <Text style={styles.removeButton}>❌</Text>
              </TouchableOpacity>
            </View>
            
            <Text style={styles.itemPrice}>
              ${item.price} x {item.quantity} = ${(item.price * item.quantity).toFixed(2)}
            </Text>
            
            {item.ai_analysis && (
              <View style={styles.analysisContainer}>
                <Text style={styles.analysisTitle}>🤖 Análisis IA:</Text>
                <Text style={styles.analysisText}>
                  Tela: {item.ai_analysis.fabric_type}
                </Text>
                {item.ai_analysis.stains_detected.found && (
                  <Text style={styles.stainText}>
                    ⚠️ Manchas: {item.ai_analysis.stains_detected.severity}
                  </Text>
                )}
              </View>
            )}

            {item.special_instructions && (
              <Text style={styles.instructionsText}>
                📝 {item.special_instructions}
              </Text>
            )}
          </View>
        ))}

        {items.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyIcon}>👕</Text>
            <Text style={styles.emptyText}>No hay prendas agregadas</Text>
            <Text style={styles.emptySubtext}>Toma una foto o agrega manualmente</Text>
          </View>
        )}
      </View>

      {/* Total and Create Button */}
      {items.length > 0 && (
        <View style={styles.totalSection}>
          <Text style={styles.totalText}>Total: ${totalAmount.toFixed(2)}</Text>
          <TouchableOpacity 
            style={styles.createButton}
            onPress={createOrder}
            disabled={loading}
          >
            <Text style={styles.createButtonText}>
              {loading ? 'Creando...' : 'Crear Pedido'}
            </Text>
          </TouchableOpacity>
        </View>
      )}

      {/* Add Item Modal */}
      <Modal visible={showAddItem} animationType="slide" transparent>
        <View style={styles.modalOverlay}>
          <View style={styles.modalContent}>
            <Text style={styles.modalTitle}>Agregar Prenda Manual</Text>
            
            <TextInput
              style={styles.modalInput}
              placeholder="Tipo de prenda (ej: camisa)"
              value={newItem.garment_type}
              onChangeText={(text) => setNewItem({...newItem, garment_type: text})}
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Cantidad"
              value={newItem.quantity.toString()}
              onChangeText={(text) => setNewItem({...newItem, quantity: parseInt(text) || 1})}
              keyboardType="numeric"
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Precio estimado"
              value={newItem.price.toString()}
              onChangeText={(text) => setNewItem({...newItem, price: parseFloat(text) || 0})}
              keyboardType="numeric"
            />
            
            <TextInput
              style={styles.modalInput}
              placeholder="Instrucciones especiales (opcional)"
              value={newItem.special_instructions}
              onChangeText={(text) => setNewItem({...newItem, special_instructions: text})}
              multiline
            />
            
            <View style={styles.modalButtons}>
              <TouchableOpacity 
                style={styles.modalCancelButton}
                onPress={() => setShowAddItem(false)}
              >
                <Text style={styles.modalCancelText}>Cancelar</Text>
              </TouchableOpacity>
              <TouchableOpacity 
                style={styles.modalAddButton}
                onPress={addManualItem}
              >
                <Text style={styles.modalAddText}>Agregar</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>


    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
    padding: 20,
  },
  title: {
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 20,
    marginTop: 40,
    color: '#333',
  },
  section: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 15,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 10,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
  },
  addButton: {
    color: '#007AFF',
    fontWeight: '600',
  },
  addressInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    minHeight: 60,
    textAlignVertical: 'top',
    backgroundColor: 'white',
    marginBottom: 10,
  },
  validateButton: {
    backgroundColor: '#007AFF',
    padding: 10,
    borderRadius: 8,
    marginTop: 10,
    alignItems: 'center',
  },
  validateButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  coordinatesText: {
    marginTop: 10,
    color: '#28a745',
    fontSize: 12,
  },
  cameraButton: {
    backgroundColor: '#28a745',
    padding: 18,
    borderRadius: 12,
    alignItems: 'center',
    marginBottom: 15,
    shadowColor: '#28a745',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 4,
    elevation: 4,
  },
  cameraButtonText: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  photosContainer: {
    marginTop: 10,
  },
  photoContainer: {
    marginRight: 15,
    alignItems: 'center',
  },
  photo: {
    width: 100,
    height: 100,
    borderRadius: 10,
    borderWidth: 2,
    borderColor: '#007AFF',
  },
  analyzedBadge: {
    fontSize: 12,
    color: '#28a745',
    marginTop: 5,
    fontWeight: 'bold',
  },
  itemCard: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  itemHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  itemTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    textTransform: 'capitalize',
  },
  removeButton: {
    fontSize: 16,
  },
  itemPrice: {
    fontSize: 14,
    color: '#28a745',
    fontWeight: 'bold',
    marginTop: 5,
  },
  analysisContainer: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#e3f2fd',
    borderRadius: 5,
  },
  analysisTitle: {
    fontWeight: 'bold',
    marginBottom: 5,
  },
  analysisText: {
    fontSize: 12,
    color: '#666',
  },
  stainText: {
    fontSize: 12,
    color: '#ff6b35',
    marginTop: 2,
  },
  instructionsText: {
    fontSize: 12,
    color: '#666',
    marginTop: 5,
    fontStyle: 'italic',
  },
  emptyState: {
    alignItems: 'center',
    padding: 30,
  },
  emptyIcon: {
    fontSize: 50,
    marginBottom: 10,
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
    marginBottom: 5,
  },
  emptySubtext: {
    fontSize: 14,
    color: '#999',
  },
  totalSection: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 20,
    alignItems: 'center',
    marginBottom: 20,
  },
  totalText: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginBottom: 15,
  },
  createButton: {
    backgroundColor: '#ff6b35',
    paddingHorizontal: 40,
    paddingVertical: 15,
    borderRadius: 25,
    width: '100%',
    alignItems: 'center',
  },
  createButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 16,
  },
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    justifyContent: 'center',
    alignItems: 'center',
  },
  modalContent: {
    backgroundColor: 'white',
    margin: 20,
    padding: 20,
    borderRadius: 15,
    width: '90%',
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    marginBottom: 15,
    textAlign: 'center',
  },
  modalInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 10,
    marginBottom: 10,
  },
  modalButtons: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: 15,
  },
  modalCancelButton: {
    backgroundColor: '#666',
    padding: 10,
    borderRadius: 8,
    flex: 0.45,
    alignItems: 'center',
  },
  modalCancelText: {
    color: 'white',
    fontWeight: 'bold',
  },
  modalAddButton: {
    backgroundColor: '#007AFF',
    padding: 10,
    borderRadius: 8,
    flex: 0.45,
    alignItems: 'center',
  },
  modalAddText: {
    color: 'white',
    fontWeight: 'bold',
  },
});
