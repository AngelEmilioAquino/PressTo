// frontend/src/screens/SimpleOrderScreen.js
import React, { useState } from 'react';
import { 
  View, Text, ScrollView, TouchableOpacity, Alert, Image, StyleSheet, TextInput 
} from 'react-native';
import * as ImagePicker from 'expo-image-picker';
import MapSelector from '../components/MapSelector'; // Asegúrate de tener este componente
import { orderService } from '../services/api'; // Asegúrate de tener el servicio de pedidos

const CLARIFAI_API_KEY = '1d90b018110041259c038f2ec641b305';
const MODEL_ID = 'general-image-recognition';
const MODEL_VERSION = 'aa7f35c01e0642fda5cf400f543e7c40';

// Función para calcular el precio basado en el tipo de prenda
const calculatePrice = (garmentType) => {
  switch (garmentType.toLowerCase()) {
    case 'shirt':
      return 25; // Precio estimado para una camisa
    case 'pants':
      return 40; // Precio estimado para pantalones
    case 'dress':
      return 50; // Precio estimado para un vestido
    case 'jacket':
      return 60; // Precio estimado para una chaqueta
    default:
      return 30; // Precio estimado por defecto
  }
};

export default function SimpleOrderScreen({ navigation }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [imageURL, setImageURL] = useState('');
  const [deliveryLocation, setDeliveryLocation] = useState(null);

  // Función para analizar imagen (base64 o URL)
  const analyzePhoto = async (image) => {
    try {
      setLoading(true);

      const payload = {
        inputs: [
          { data: image.base64 ? { image: { base64: image.base64 } } : { image: { url: image.url } } }
        ]
      };

      const response = await fetch(
        `https://api.clarifai.com/v2/users/clarifai/apps/main/models/${MODEL_ID}/versions/${MODEL_VERSION}/outputs`,
        {
          method: 'POST',
          headers: {
            'Authorization': `Key ${CLARIFAI_API_KEY}`,
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(payload),
        }
      );

      const data = await response.json();

      if (!data.outputs || !data.outputs[0].data.concepts) {
        throw new Error('No se detectaron conceptos en la imagen.');
      }

      // Obtener solo el concepto con mayor confianza
      const bestConcept = data.outputs[0].data.concepts.reduce((prev, current) => {
        return (prev.value > current.value) ? prev : current;
      });

      return {
        name: bestConcept.name,
        confidence: (bestConcept.value * 100).toFixed(1),
        price: calculatePrice(bestConcept.name) // Asignar precio basado en el tipo de prenda
      };

    } catch (error) {
      console.error('Error Clarifai:', error);
      Alert.alert('Error', 'No se pudo analizar la imagen.');
      return null;
    } finally {
      setLoading(false);
    }
  };

  // Tomar foto con cámara
  const takePhotoAndAnalyze = async () => {
    const result = await ImagePicker.launchCameraAsync({ base64: true, quality: 0.8 });
    if (!result.canceled && result.assets && result.assets[0]) {
      const photo = result.assets[0];
      const concept = await analyzePhoto({ base64: photo.base64 });
      if (concept) {
        setItems(prev => [...prev, { id: Date.now().toString(), ...concept, uri: photo.uri }]);
      }
    }
  };

  // Analizar imagen desde URL
  const analyzeURL = async () => {
    if (!imageURL) return Alert.alert('Error', 'Ingresa una URL de imagen');
    const concept = await analyzePhoto({ url: imageURL });
    if (concept) {
      setItems(prev => [...prev, { id: Date.now().toString(), ...concept, uri: imageURL }]);
      setImageURL('');
    }
  };

  // Crear pedido
  const createOrder = async () => {
    if (!deliveryLocation) {
      Alert.alert('Error', 'Selecciona una dirección de entrega');
      return;
    }
    if (items.length === 0) {
      Alert.alert('Error', 'Agrega al menos una prenda');
      return;
    }

    setLoading(true);
    try {
      const orderData = {
        items,
        delivery: deliveryLocation,
      };

      const res = await orderService.createOrder(orderData);
      Alert.alert('✅ Pedido creado', `Pedido ID: ${res.data.orderId}`);
      navigation.goBack();
    } catch (error) {
      console.error(error);
      Alert.alert('Error', 'No se pudo crear el pedido');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <Text style={styles.header}>🖼️ Analizador de Imágenes</Text>

      <View style={styles.section}>
        <TouchableOpacity
          style={[styles.button, loading && styles.disabledButton]}
          onPress={takePhotoAndAnalyze}
          disabled={loading}
        >
          <Text style={styles.buttonText}>{loading ? 'Analizando...' : '📷 Tomar Foto y Analizar'}</Text>
        </TouchableOpacity>

        <TextInput
          style={styles.input}
          placeholder="O pega una URL de imagen"
          value={imageURL}
          onChangeText={setImageURL}
        />
        <TouchableOpacity
          style={[styles.button, loading && styles.disabledButton]}
          onPress={analyzeURL}
          disabled={loading}
        >
          <Text style={styles.buttonText}>🌐 Analizar URL</Text>
        </TouchableOpacity>
      </View>

      <View style={styles.section}>
        {items.map(item => (
          <View key={item.id} style={styles.itemCard}>
            <Image source={{ uri: item.uri }} style={styles.itemImage} />
            <View style={styles.itemInfo}>
              <Text>{item.name} - {item.confidence}% - Precio: RD${item.price}</Text>
            </View>
          </View>
        ))}
      </View>

      <View style={styles.section}>
        <MapSelector onLocationSelect={setDeliveryLocation} />
        {deliveryLocation && (
          <Text style={styles.locationText}>Dirección: {deliveryLocation.address}</Text>
        )}
      </View>

      <TouchableOpacity
        style={[
          styles.createButton,
          (items.length === 0 || loading) && styles.createButtonDisabled
        ]}
        onPress={createOrder}
        disabled={items.length === 0 || loading}
      >
        <Text style={styles.createButtonText}>
          {loading ? 'Creando...' : `Crear Pedido (${items.length} ${items.length === 1 ? 'prenda' : 'prendas'})`}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', padding: 15 },
  header: { fontSize: 22, fontWeight: 'bold', marginBottom: 20, color: '#333', textAlign: 'center' },
  section: { marginBottom: 20 },
  button: { backgroundColor: '#28a745', padding: 15, borderRadius: 10, alignItems: 'center', marginBottom: 10 },
  disabledButton: { backgroundColor: '#6c757d' },
  buttonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  input: { borderWidth: 1, borderColor: '#ccc', borderRadius: 8, padding: 10, marginBottom: 10 },
  itemCard: { flexDirection: 'row', backgroundColor: '#fff', borderRadius: 10, padding: 10, marginBottom: 10, shadowColor: '#000', shadowOffset: { width: 0, height: 2 }, shadowOpacity: 0.1, shadowRadius: 4, elevation: 3 },
  itemImage: { width: 80, height: 80, borderRadius: 8, marginRight: 10 },
  itemInfo: { flex: 1, justifyContent: 'center' },
  locationText: { marginTop: 10, fontStyle: 'italic', color: '#555' },
  createButton: { backgroundColor: '#28a745', margin: 15, padding: 18, borderRadius: 10, alignItems: 'center' },
  createButtonDisabled: { backgroundColor: '#ccc' },
  createButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
});

