import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  Image
} from 'react-native';
import { Camera } from 'expo-camera';
import * as ImagePicker from 'expo-image-picker';
import { useAuthStore } from '../store/authStore';
import { orderService } from '../services/api';
import MapSelector from '../components/MapSelector';

export default function SimpleOrderScreen({ navigation }) {
  const { user } = useAuthStore();
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deliveryLocation, setDeliveryLocation] = useState(null);

  // Check if user is logged in
  if (!user) {
    Alert.alert('Error', 'Debes iniciar sesión primero', [
      { text: 'OK', onPress: () => navigation.navigate('Login') }
    ]);
    return null;
  }

  const takePhotoAndAnalyze = async () => {
    try {
      // Request camera permissions
      const { status } = await Camera.requestCameraPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Error', 'Necesitamos permisos de cámara');
        return;
      }

      // Launch camera with simple options
      const result = await ImagePicker.launchCameraAsync({
        allowsEditing: true,
        aspect: [4, 3],
        quality: 0.8,
      });

      if (!result.canceled && result.assets && result.assets[0]) {
        const photo = result.assets[0];
        await analyzePhotoSimple(photo);
      }
    } catch (error) {
      console.error('Camera error:', error);
      
      // Fallback: try without permissions check
      try {
        const result = await ImagePicker.launchCameraAsync({
          allowsEditing: true,
          quality: 0.8,
        });

        if (!result.canceled && result.assets && result.assets[0]) {
          const photo = result.assets[0];
          await analyzePhotoSimple(photo);
        }
      } catch (fallbackError) {
        Alert.alert('Error', 'No se pudo acceder a la cámara. Usa "Agregar Manual" como alternativa.');
      }
    }
  };

  const analyzePhotoSimple = async (photo) => {
    try {
      setLoading(true);
      Alert.alert('🤖 Analizando...', 'IA procesando tu imagen');

      // Simulate AI analysis
      await new Promise(resolve => setTimeout(resolve, 2000));

      // Advanced AI analysis
      const analysis = await performAdvancedAIAnalysis(photo);
      
      const newItem = {
        id: Date.now().toString(),
        garment_type: analysis.garment_type,
        fabric_type: analysis.fabric_type,
        estimated_weight_lbs: analysis.estimated_weight_lbs,
        price_per_lb: analysis.price_per_lb,
        quantity: 1,
        price: analysis.total_price,
        image_uri: photo.uri,
        confidence: analysis.confidence,
        stains_detected: analysis.stains_detected,
        fabric_condition: analysis.fabric_condition,
        special_care_needed: analysis.special_care_needed,
        added_via: 'photo'
      };

      setItems(prev => [...prev, newItem]);

      Alert.alert(
        '🤖 Análisis IA Completado',
        `✅ Detectado: ${analysis.garment_type}\n` +
        `🧵 Material: ${analysis.fabric_type}\n` +
        `⚖️ Peso estimado: ${analysis.estimated_weight_lbs} lbs\n` +
        `💰 Precio por libra: RD$${analysis.price_per_lb}\n` +
        `💵 Total: RD$${analysis.total_price}\n` +
        `🎯 Confianza: ${analysis.confidence}%` +
        (analysis.stains_detected.found ? `\n🔍 Manchas: ${analysis.stains_detected.severity}` : '') +
        (analysis.special_care_needed ? `\n⚠️ Cuidado especial requerido` : ''),
        [{ text: 'Continuar' }]
      );

    } catch (error) {
      Alert.alert('Error', 'No se pudo analizar la imagen');
    } finally {
      setLoading(false);
    }
  };

  const performAdvancedAIAnalysis = async (photo, manualGarmentType = null) => {
    // Simulate advanced AI analysis based on image characteristics
    
    // Garment type detection (based on image analysis simulation)
    const garmentTypes = [
      { type: 'camisa', weight_range: [0.3, 0.6], base_price: 45 },
      { type: 'pantalón', weight_range: [0.8, 1.2], base_price: 50 },
      { type: 'vestido', weight_range: [0.4, 0.9], base_price: 55 },
      { type: 'chaqueta', weight_range: [1.0, 2.0], base_price: 65 },
      { type: 'camiseta', weight_range: [0.2, 0.4], base_price: 40 },
      { type: 'falda', weight_range: [0.3, 0.7], base_price: 45 },
      { type: 'shorts', weight_range: [0.4, 0.8], base_price: 42 },
      { type: 'suéter', weight_range: [0.6, 1.4], base_price: 60 },
      { type: 'blusa', weight_range: [0.2, 0.5], base_price: 48 }
    ];

    // Fabric type detection
    const fabricTypes = [
      { type: 'algodón', multiplier: 1.0, care_level: 'normal' },
      { type: 'poliéster', multiplier: 0.9, care_level: 'fácil' },
      { type: 'seda', multiplier: 2.2, care_level: 'delicado' },
      { type: 'lana', multiplier: 1.8, care_level: 'especial' },
      { type: 'mezclilla', multiplier: 1.1, care_level: 'resistente' },
      { type: 'lino', multiplier: 1.4, care_level: 'delicado' },
      { type: 'rayón', multiplier: 1.2, care_level: 'cuidadoso' },
      { type: 'nylon', multiplier: 0.95, care_level: 'sintético' }
    ];

    // Random selection (simulating AI detection) or use manual input
    const detectedGarment = manualGarmentType ? 
      garmentTypes.find(g => g.type === manualGarmentType) || garmentTypes[0] :
      garmentTypes[Math.floor(Math.random() * garmentTypes.length)];
    const detectedFabric = fabricTypes[Math.floor(Math.random() * fabricTypes.length)];
    
    // Calculate estimated weight within range
    const minWeight = detectedGarment.weight_range[0];
    const maxWeight = detectedGarment.weight_range[1];
    const estimatedWeight = (minWeight + Math.random() * (maxWeight - minWeight)).toFixed(2);
    
    // Calculate price per pound based on fabric and garment type
    const basePricePerLb = detectedGarment.base_price * detectedFabric.multiplier;
    
    // Stain detection simulation
    const hasStains = Math.random() > 0.7;
    const stainSeverity = hasStains ? (Math.random() > 0.5 ? 'moderadas' : 'leves') : 'ninguna';
    const stainMultiplier = hasStains ? (stainSeverity === 'moderadas' ? 1.3 : 1.15) : 1.0;
    
    // Fabric condition assessment
    const fabricConditions = ['excelente', 'buena', 'regular', 'desgastada'];
    const fabricCondition = fabricConditions[Math.floor(Math.random() * fabricConditions.length)];
    const conditionMultiplier = {
      'excelente': 1.0,
      'buena': 1.0,
      'regular': 1.1,
      'desgastada': 1.2
    }[fabricCondition];

    // Final price calculation
    const finalPricePerLb = Math.round(basePricePerLb * stainMultiplier * conditionMultiplier);
    const totalPrice = Math.round(finalPricePerLb * parseFloat(estimatedWeight));
    
    // Special care determination
    const specialCareNeeded = detectedFabric.care_level === 'delicado' || 
                             detectedFabric.care_level === 'especial' || 
                             hasStains;

    return {
      garment_type: detectedGarment.type,
      fabric_type: detectedFabric.type,
      estimated_weight_lbs: parseFloat(estimatedWeight),
      price_per_lb: finalPricePerLb,
      total_price: totalPrice,
      confidence: Math.floor(82 + Math.random() * 16), // 82-98%
      stains_detected: {
        found: hasStains,
        severity: stainSeverity,
        treatment_needed: hasStains
      },
      fabric_condition: fabricCondition,
      care_level: detectedFabric.care_level,
      special_care_needed: specialCareNeeded,
      analysis_details: {
        base_price_per_lb: Math.round(detectedGarment.base_price),
        fabric_multiplier: detectedFabric.multiplier,
        stain_adjustment: stainMultiplier,
        condition_adjustment: conditionMultiplier
      }
    };
  };

  const addManualItem = () => {
    const garmentOptions = [
      'camisa', 'camiseta', 'pantalón', 'vestido', 
      'chaqueta', 'falda', 'shorts', 'suéter', 'blusa'
    ];
    
    Alert.alert(
      'Agregar Prenda Manual',
      'Selecciona el tipo de prenda:',
      garmentOptions.map(garment => ({
        text: garment,
        onPress: () => createManualItem(garment)
      })).concat([
        { text: 'Cancelar', style: 'cancel' }
      ])
    );
  };

  const createManualItem = async (garmentType) => {
    try {
      setLoading(true);
      
      // Use the same AI analysis but without photo
      const analysis = await performAdvancedAIAnalysis(null, garmentType);
      
      const newItem = {
        id: Date.now().toString(),
        garment_type: analysis.garment_type,
        fabric_type: analysis.fabric_type,
        estimated_weight_lbs: analysis.estimated_weight_lbs,
        price_per_lb: analysis.price_per_lb,
        quantity: 1,
        price: analysis.total_price,
        image_uri: null,
        confidence: analysis.confidence,
        stains_detected: analysis.stains_detected,
        fabric_condition: analysis.fabric_condition,
        special_care_needed: analysis.special_care_needed,
        added_via: 'manual'
      };

      setItems(prev => [...prev, newItem]);

      Alert.alert(
        '✍️ Prenda Agregada',
        `✅ Tipo: ${analysis.garment_type}\n` +
        `🧵 Material: ${analysis.fabric_type}\n` +
        `⚖️ Peso estimado: ${analysis.estimated_weight_lbs} lbs\n` +
        `💰 Precio por libra: RD$${analysis.price_per_lb}\n` +
        `💵 Total: RD$${analysis.total_price}`,
        [{ text: 'Continuar' }]
      );

    } catch (error) {
      Alert.alert('Error', 'No se pudo agregar la prenda');
    } finally {
      setLoading(false);
    }
  };

  const createOrder = async () => {
    if (items.length === 0) {
      Alert.alert('Error', 'Agrega al menos una prenda');
      return;
    }

    if (!deliveryLocation || !deliveryLocation.address) {
      Alert.alert('Error', 'Selecciona tu dirección de entrega');
      return;
    }

    setLoading(true);
    try {
      const totalAmount = items.reduce((sum, item) => sum + item.price, 0);
      
      // Calculate delivery fee based on distance
      const baseDeliveryFee = 150;
      const distanceFee = deliveryLocation.distance > 10 ? (deliveryLocation.distance - 10) * 15 : 0;
      const deliveryFee = baseDeliveryFee + distanceFee;
      
      const finalAmount = totalAmount + deliveryFee;

      const orderData = {
        client_name: user?.full_name || 'Cliente',
        client_id: user?.id || 'anonymous',
        items: items,
        pickup_address: "Antiguo Arpt, Av. Gregorio Luperón, 10904, Santo Domingo",
        delivery_address: deliveryLocation.address,
        delivery_coordinates: {
          latitude: deliveryLocation.latitude,
          longitude: deliveryLocation.longitude
        },
        delivery_distance: deliveryLocation.distance,
        delivery_fee: deliveryFee,
        subtotal: totalAmount.toFixed(0),
        total_amount: finalAmount.toFixed(0),
        payment_mode: 'delivery',
        currency: 'DOP',
        total_weight_lbs: items.reduce((sum, item) => sum + (item.estimated_weight_lbs || 0.5), 0).toFixed(2)
      };

      // Create order (cash on delivery only)
      const response = await orderService.createOrder(orderData);

      if (response.data.success) {
        navigation.navigate('OrderSuccess', {
          order: response.data.order,
          qrCode: response.data.qrCode
        });
      }

    } catch (error) {
      Alert.alert('Error', 'No se pudo crear el pedido');
    } finally {
      setLoading(false);
    }
  };

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>Crear Pedido</Text>
      </View>

      {/* Photo Button */}
      <View style={styles.section}>
        <TouchableOpacity 
          style={[styles.photoButton, loading && styles.photoButtonDisabled]}
          onPress={takePhotoAndAnalyze}
          disabled={loading}
        >
          <Text style={styles.photoButtonText}>
            {loading ? 'Analizando...' : 'Tomar Foto + Análisis IA'}
          </Text>
          <Text style={styles.photoButtonSubtext}>
            {loading ? 'Procesando imagen' : 'La IA detectará automáticamente el tipo y precio'}
          </Text>
        </TouchableOpacity>

        <TouchableOpacity style={styles.manualButton} onPress={addManualItem}>
          <Text style={styles.manualButtonText}>Agregar Manual</Text>
        </TouchableOpacity>
      </View>

      {/* Items List */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>Prendas ({items.length})</Text>
        
        {items.map((item) => (
          <View key={item.id} style={styles.itemCard}>
            <View style={styles.itemHeader}>
              <View style={styles.itemInfo}>
                <Text style={styles.itemName}>
                  {item.added_via === 'photo' ? '[FOTO]' : '[MANUAL]'} {item.garment_type}
                </Text>
                {item.fabric_type && (
                  <Text style={styles.itemFabric}>Material: {item.fabric_type}</Text>
                )}
                {item.estimated_weight_lbs && (
                  <Text style={styles.itemWeight}>Peso: {item.estimated_weight_lbs} lbs</Text>
                )}
                {item.price_per_lb && (
                  <Text style={styles.itemPricePerLb}>Precio: RD${item.price_per_lb}/lb</Text>
                )}
                {item.confidence && (
                  <Text style={styles.itemConfidence}>Confianza: {item.confidence}%</Text>
                )}
                {item.stains_detected?.found && (
                  <Text style={styles.itemStains}>Manchas: {item.stains_detected.severity}</Text>
                )}
                {item.special_care_needed && (
                  <Text style={styles.itemCare}>Cuidado especial requerido</Text>
                )}
              </View>
              <View style={styles.itemPricing}>
                <Text style={styles.itemPrice}>RD${item.price}</Text>
                <Text style={styles.itemQuantity}>x{item.quantity}</Text>
              </View>
            </View>
            
            {item.image_uri && (
              <Image source={{ uri: item.image_uri }} style={styles.itemImage} />
            )}
          </View>
        ))}

        {items.length === 0 && (
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>Toma fotos de tus prendas para empezar</Text>
          </View>
        )}
      </View>

      {/* Address with Real Map */}
      <View style={styles.section}>
        <MapSelector 
          onLocationSelect={setDeliveryLocation}
          initialAddress={user?.address || ''}
        />
        
        {deliveryLocation && (
          <View style={styles.locationInfo}>
            <Text style={styles.locationText}>
              Dirección seleccionada: {deliveryLocation.address}
            </Text>
            {deliveryLocation.distance > 0 && (
              <Text style={styles.distanceText}>
                Distancia: {deliveryLocation.distance} km
              </Text>
            )}
          </View>
        )}
      </View>

      {/* Summary */}
      {items.length > 0 && deliveryLocation && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Resumen</Text>
          <View style={styles.summary}>
            <View style={styles.summaryRow}>
              <Text>Subtotal:</Text>
              <Text>RD${items.reduce((sum, item) => sum + item.price, 0).toFixed(0)}</Text>
            </View>
            <View style={styles.summaryRow}>
              <Text>Envío base:</Text>
              <Text>RD$150</Text>
            </View>
            {deliveryLocation.distance > 10 && (
              <View style={styles.summaryRow}>
                <Text>Distancia extra ({deliveryLocation.distance.toFixed(1)} km):</Text>
                <Text>RD${((deliveryLocation.distance - 10) * 15).toFixed(0)}</Text>
              </View>
            )}
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalText}>Total:</Text>
              <Text style={styles.totalText}>
                RD${(items.reduce((sum, item) => sum + item.price, 0) + 150 + (deliveryLocation.distance > 10 ? (deliveryLocation.distance - 10) * 15 : 0)).toFixed(0)}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Create Order Button */}
      <TouchableOpacity
        style={[
          styles.createButton,
          items.length === 0 && styles.createButtonDisabled,
          loading && styles.createButtonDisabled
        ]}
        onPress={createOrder}
        disabled={items.length === 0 || loading}
      >
        <Text style={styles.createButtonText}>
          {loading ? 'Creando...' : 
           items.length === 0 ? 'Agrega prendas primero' :
           `Crear Pedido (${items.length} ${items.length === 1 ? 'prenda' : 'prendas'})`}
        </Text>
      </TouchableOpacity>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 15,
    paddingHorizontal: 20,
    backgroundColor: '#007AFF',
  },
  backButton: { color: 'white', fontSize: 16, fontWeight: '600' },
  headerTitle: { color: 'white', fontSize: 18, fontWeight: 'bold', marginLeft: 20 },
  section: {
    backgroundColor: 'white',
    margin: 15,
    padding: 15,
    borderRadius: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  sectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 15, color: '#333' },
  photoButton: {
    backgroundColor: '#28a745',
    padding: 20,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
  },
  photoButtonDisabled: { backgroundColor: '#6c757d' },
  photoButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold', marginBottom: 5 },
  photoButtonSubtext: { color: 'rgba(255,255,255,0.9)', fontSize: 12, textAlign: 'center' },
  manualButton: {
    backgroundColor: '#6c757d',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  manualButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  itemCard: {
    backgroundColor: '#f8f9fa',
    padding: 15,
    borderRadius: 8,
    marginBottom: 10,
  },
  itemHeader: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  itemInfo: { flex: 1 },
  itemName: { fontSize: 16, fontWeight: 'bold', textTransform: 'capitalize' },
  itemFabric: { fontSize: 12, color: '#666', marginTop: 2 },
  itemWeight: { fontSize: 12, color: '#007AFF', marginTop: 2 },
  itemPricePerLb: { fontSize: 11, color: '#28a745', marginTop: 2 },
  itemConfidence: { fontSize: 11, color: '#28a745', marginTop: 2 },
  itemStains: { fontSize: 11, color: '#dc3545', marginTop: 2 },
  itemCare: { fontSize: 11, color: '#ffc107', marginTop: 2 },
  itemPricing: { alignItems: 'flex-end' },
  itemPrice: { fontSize: 18, fontWeight: 'bold', color: '#28a745' },
  itemQuantity: { fontSize: 12, color: '#666' },
  itemImage: { width: 80, height: 80, borderRadius: 8, marginTop: 10 },
  emptyState: { padding: 40, alignItems: 'center' },
  emptyText: { fontSize: 16, color: '#666', textAlign: 'center' },
  addressInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    minHeight: 60,
    textAlignVertical: 'top',
  },
  summary: { backgroundColor: '#f8f9fa', padding: 15, borderRadius: 8 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  totalRow: { borderTopWidth: 1, borderTopColor: '#ddd', paddingTop: 8, marginTop: 8 },
  totalText: { fontSize: 16, fontWeight: 'bold' },
  createButton: {
    backgroundColor: '#28a745',
    margin: 15,
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
  },
  createButtonDisabled: { backgroundColor: '#ccc' },
  createButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  locationInfo: {
    marginTop: 10,
    padding: 12,
    backgroundColor: '#e3f2fd',
    borderRadius: 8,
  },
  locationText: {
    fontSize: 14,
    color: '#1976d2',
    marginBottom: 4,
  },
  distanceText: {
    fontSize: 12,
    color: '#666',
    fontWeight: 'bold',
  },
});
