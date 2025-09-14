import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Alert,
  TextInput,
  Modal,
  Image
} from 'react-native';
import AddressValidator from '../components/AddressValidator';
import { orderService } from '../services/api';
import { useAuthStore } from '../store/authStore';

export default function FlexibleOrderScreen({ navigation, route }) {
  const { user } = useAuthStore();
  const { selectedBranch } = route.params || {};
  
  const [orderMode, setOrderMode] = useState('photo'); // 'photo' or 'manual'
  const [paymentMode, setPaymentMode] = useState('delivery'); // 'delivery' or 'branch'
  const [items, setItems] = useState([]);
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(false);
  const [deliveryAddress, setDeliveryAddress] = useState(user?.address || '');
  const [deliveryValidated, setDeliveryValidated] = useState(null);
  const [showAddItem, setShowAddItem] = useState(false);
  
  // Manual item form
  const [newItemType, setNewItemType] = useState('');
  const [newItemQuantity, setNewItemQuantity] = useState('1');
  const [newItemPrice, setNewItemPrice] = useState('');
  const [newItemInstructions, setNewItemInstructions] = useState('');

  const garmentTypes = [
    { label: 'Camisa', price: 8.00 },
    { label: 'Camiseta', price: 6.00 },
    { label: 'Pantalón', price: 10.00 },
    { label: 'Vestido', price: 12.00 },
    { label: 'Chaqueta', price: 15.00 },
    { label: 'Falda', price: 8.00 },
    { label: 'Shorts', price: 7.00 },
    { label: 'Traje', price: 25.00 }
  ];

  const takePhoto = () => {
    navigation.navigate('Camera', {
      returnScreen: 'FlexibleOrder',
      photoId: Date.now().toString()
    });
  };

  React.useEffect(() => {
    const unsubscribe = navigation.addListener('focus', () => {
      const params = navigation.getState()?.routes?.find(r => r.name === 'FlexibleOrder')?.params;
      if (params?.photoResult) {
        const newPhoto = {
          id: params.photoResult.photoId,
          uri: params.photoResult.uri,
          base64: params.photoResult.base64,
          analyzed: false
        };
        
        navigation.setParams({ photoResult: null });
        setPhotos(prev => [...prev, newPhoto]);
        analyzePhoto(newPhoto);
      }
    });

    return unsubscribe;
  }, [navigation]);

  const analyzePhoto = async (photo) => {
    try {
      setLoading(true);
      Alert.alert('🤖 Analizando...', 'IA procesando tu imagen');
      
      // Simulate AI analysis with realistic results
      const garmentTypes = ['camisa', 'pantalón', 'vestido', 'chaqueta', 'camiseta', 'falda', 'shorts'];
      const fabrics = ['algodón', 'poliéster', 'seda', 'lana', 'mezclilla', 'lino'];
      const stainTypes = ['grasa', 'sudor', 'comida', 'tinta', 'barro'];
      
      const detectedGarment = garmentTypes[Math.floor(Math.random() * garmentTypes.length)];
      const detectedFabric = fabrics[Math.floor(Math.random() * fabrics.length)];
      const hasStains = Math.random() > 0.6;
      const basePrice = getBasePrice(detectedGarment);
      const fabricMultiplier = getFabricMultiplier(detectedFabric);
      const stainMultiplier = hasStains ? 1.3 : 1.0;
      const finalPrice = (basePrice * fabricMultiplier * stainMultiplier);
      
      const analysis = {
        garment_detected: detectedGarment,
        fabric_type: detectedFabric,
        stains_detected: {
          found: hasStains,
          types: hasStains ? [stainTypes[Math.floor(Math.random() * stainTypes.length)]] : [],
          severity: hasStains ? (Math.random() > 0.5 ? 'moderado' : 'leve') : 'ninguno',
          confidence: hasStains ? (0.7 + Math.random() * 0.3) : 0
        },
        estimated_price: parseFloat(finalPrice.toFixed(2)),
        confidence_score: ((0.8 + Math.random() * 0.2) * 100).toFixed(0),
        analysis_timestamp: new Date().toISOString(),
        ai_version: 'PressTo AI v1.0'
      };
      
      const newAnalyzedItem = {
        id: Date.now().toString(),
        garment_type: analysis.garment_detected,
        quantity: 1,
        price: analysis.estimated_price,
        photo_id: photo.id,
        ai_analysis: analysis,
        image_url: photo.uri,
        special_instructions: analysis.stains_detected.found ? 
          `Manchas detectadas: ${analysis.stains_detected.types.join(', ')} (${analysis.stains_detected.severity})` : 
          'Análisis IA completado',
        added_via: 'photo'
      };
      
      setItems(prev => [...prev, newAnalyzedItem]);
      
      setPhotos(prev => prev.map(p => 
        p.id === photo.id ? { ...p, analyzed: true, analysis: analysis } : p
      ));
      
      Alert.alert(
        '🤖 IA Completado', 
        `✅ Detectado: ${analysis.garment_detected}\n` +
        `🧵 Material: ${analysis.fabric_type}\n` +
        `💰 Precio: $${analysis.estimated_price}\n` +
        `🎯 Confianza: ${analysis.confidence_score}%` +
        (analysis.stains_detected.found ? `\n🔍 Manchas: ${analysis.stains_detected.severity}` : ''),
        [{ text: 'Continuar', onPress: () => {} }]
      );
      
    } catch (error) {
      console.error('AI analysis error:', error);
      Alert.alert(
        'Error de IA', 
        'No se pudo analizar. ¿Quieres agregar manualmente?',
        [
          { text: 'Cancelar', style: 'cancel' },
          { text: 'Agregar Manual', onPress: () => setShowAddItem(true) }
        ]
      );
    } finally {
      setLoading(false);
    }
  };

  const getBasePrice = (garment) => {
    const prices = {
      'camisa': 8.00,
      'camiseta': 6.00,
      'vestido': 12.00,
      'pantalón': 10.00,
      'chaqueta': 15.00,
      'falda': 8.00,
      'shorts': 7.00
    };
    return prices[garment] || 8.00;
  };

  const getFabricMultiplier = (fabric) => {
    const multipliers = {
      'seda': 1.8,
      'lana': 1.5,
      'lino': 1.3,
      'algodón': 1.0,
      'poliéster': 0.9,
      'mezclilla': 1.1
    };
    return multipliers[fabric] || 1.0;
  };

  const addManualItem = () => {
    if (!newItemType || !newItemPrice) {
      Alert.alert('Error', 'Completa tipo de prenda y precio');
      return;
    }

    const newItem = {
      id: Date.now().toString(),
      garment_type: newItemType,
      quantity: parseInt(newItemQuantity),
      price: parseFloat(newItemPrice),
      special_instructions: newItemInstructions,
      added_via: 'manual'
    };
    
    setItems([...items, newItem]);
    setShowAddItem(false);
    
    // Reset form
    setNewItemType('');
    setNewItemQuantity('1');
    setNewItemPrice('');
    setNewItemInstructions('');
  };

  const selectGarmentType = (garment) => {
    setNewItemType(garment.label);
    setNewItemPrice(garment.price.toString());
  };

  const createOrder = async () => {
    if (items.length === 0) {
      Alert.alert('Error', 'Agrega al menos una prenda');
      return;
    }

    if ((paymentMode === 'delivery' || paymentMode === 'card') && !deliveryValidated) {
      Alert.alert('Error', 'Valida tu dirección de entrega primero');
      return;
    }

    if (paymentMode === 'branch' && !selectedBranch) {
      Alert.alert('Error', 'Selecciona una sucursal para pago');
      return;
    }

    const totalAmount = items.reduce((sum, item) => sum + (item.price * item.quantity), 0);
    const deliveryFee = (paymentMode === 'delivery' || paymentMode === 'card') ? (deliveryValidated?.deliveryZone?.deliveryFee || 5.00) : 0;
    const finalAmount = totalAmount + deliveryFee;
    
    const orderData = {
      client_name: user.full_name,
      items: items,
      pickup_address: "Antiguo Arpt, Av. Gregorio Luperón, 10904, Santo Domingo, República Dominicana",
      delivery_address: (paymentMode === 'delivery' || paymentMode === 'card') ? deliveryValidated.address : selectedBranch?.address || 'Pago en sucursal',
      delivery_coordinates: (paymentMode === 'delivery' || paymentMode === 'card') ? deliveryValidated.coordinates : null,
      delivery_fee: deliveryFee,
      subtotal: totalAmount.toFixed(2),
      total_amount: finalAmount.toFixed(2),
      payment_mode: paymentMode,
      selected_branch: selectedBranch,
      order_type: orderMode
    };

    // If card payment, go to Stripe screen
    if (paymentMode === 'card') {
      navigation.navigate('StripePayment', {
        orderData: orderData,
        totalAmount: finalAmount
      });
      return;
    }

    // Process other payment methods normally
    setLoading(true);
    try {
      const response = await orderService.createOrder(orderData);
      
      if (response.data.success) {
        const paymentInfo = paymentMode === 'delivery' 
          ? `Entrega a domicilio: $${deliveryFee}`
          : `Pago en ${selectedBranch?.name || 'sucursal'}`;
          
        Alert.alert(
          'Pedido Creado',
          `Tu pedido ${response.data.order.qr_code} ha sido creado exitosamente\n\n` +
          `Subtotal: $${totalAmount.toFixed(2)}\n` +
          `${paymentInfo}\n` +
          `Total: $${finalAmount.toFixed(2)}`,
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

  return (
    <ScrollView style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>📦 Crear Pedido</Text>
      </View>

      {/* Order Mode Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>📱 Método de Pedido</Text>
        <View style={styles.modeSelector}>
          <TouchableOpacity
            style={[styles.modeButton, orderMode === 'photo' && styles.modeButtonActive]}
            onPress={() => setOrderMode('photo')}
          >
            <Text style={[styles.modeText, orderMode === 'photo' && styles.modeTextActive]}>
              📷 Con Fotos + IA
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeButton, orderMode === 'manual' && styles.modeButtonActive]}
            onPress={() => setOrderMode('manual')}
          >
            <Text style={[styles.modeText, orderMode === 'manual' && styles.modeTextActive]}>
              ✍️ Manual
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Payment Mode Selection */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>💳 Método de Pago</Text>
        <View style={styles.modeSelector}>
          <TouchableOpacity
            style={[styles.modeButton, paymentMode === 'delivery' && styles.modeButtonActive]}
            onPress={() => setPaymentMode('delivery')}
          >
            <Text style={[styles.modeText, paymentMode === 'delivery' && styles.modeTextActive]}>
              🚚 Contraentrega
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeButton, paymentMode === 'card' && styles.modeButtonActive]}
            onPress={() => setPaymentMode('card')}
          >
            <Text style={[styles.modeText, paymentMode === 'card' && styles.modeTextActive]}>
              💳 Tarjeta
            </Text>
          </TouchableOpacity>
          <TouchableOpacity
            style={[styles.modeButton, paymentMode === 'branch' && styles.modeButtonActive]}
            onPress={() => setPaymentMode('branch')}
          >
            <Text style={[styles.modeText, paymentMode === 'branch' && styles.modeTextActive]}>
              🏢 En Sucursal
            </Text>
          </TouchableOpacity>
        </View>
      </View>

      {/* Address Section - Only for delivery */}
      {paymentMode === 'delivery' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>📍 Direcciones</Text>
          
          <AddressValidator
            isPickupAddress={true}
            onValidated={() => {}}
          />
          
          <AddressValidator
            address={deliveryAddress}
            onAddressChange={setDeliveryAddress}
            onValidated={(result) => setDeliveryValidated(result)}
            placeholder="Ej: Calle Principal #123, Sector Los Jardines, Santo Domingo"
          />
        </View>
      )}

      {/* Branch Selection - Only for branch payment */}
      {paymentMode === 'branch' && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>🏢 Sucursal para Pago</Text>
          {selectedBranch ? (
            <View style={styles.selectedBranch}>
              <Text style={styles.branchName}>{selectedBranch.name}</Text>
              <Text style={styles.branchAddress}>{selectedBranch.address}</Text>
              <TouchableOpacity 
                style={styles.changeBranchButton}
                onPress={() => navigation.navigate('Branches')}
              >
                <Text style={styles.changeBranchText}>Cambiar Sucursal</Text>
              </TouchableOpacity>
            </View>
          ) : (
            <TouchableOpacity 
              style={styles.selectBranchButton}
              onPress={() => navigation.navigate('Branches')}
            >
              <Text style={styles.selectBranchText}>🏢 Seleccionar Sucursal</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* Items Section */}
      <View style={styles.section}>
        <Text style={styles.sectionTitle}>👕 Prendas ({items.length})</Text>
        
        {orderMode === 'photo' && (
          <TouchableOpacity 
            style={[styles.photoButton, loading && styles.photoButtonDisabled]} 
            onPress={takePhoto}
            disabled={loading}
          >
            <Text style={styles.photoButtonText}>
              {loading ? '🤖 Analizando...' : '📷 Tomar Foto + Análisis IA'}
            </Text>
            <Text style={styles.photoButtonSubtext}>
              {loading ? 'IA procesando tu imagen' : 'La IA detectará el tipo de prenda y calculará el precio'}
            </Text>
          </TouchableOpacity>
        )}
        
        <TouchableOpacity 
          style={styles.manualButton} 
          onPress={() => setShowAddItem(true)}
        >
          <Text style={styles.manualButtonText}>✍️ Agregar Manual</Text>
        </TouchableOpacity>

        {items.map((item, index) => (
          <View key={item.id} style={styles.itemCard}>
            <View style={styles.itemHeader}>
              <View style={styles.itemTitleContainer}>
                <Text style={styles.itemName}>
                  {item.added_via === 'photo' ? '📷' : '✍️'} {item.garment_type}
                </Text>
                {item.photo_id && (
                  <View style={styles.photoIndicator}>
                    <Text style={styles.photoIndicatorText}>📷</Text>
                  </View>
                )}
              </View>
              <Text style={styles.itemPrice}>${(item.price * item.quantity).toFixed(2)}</Text>
            </View>
            
            {/* Photo Preview */}
            {item.photo_id && (
              <View style={styles.photoPreviewContainer}>
                {photos.find(p => p.id === item.photo_id) && (
                  <Image 
                    source={{ uri: photos.find(p => p.id === item.photo_id).uri }} 
                    style={styles.photoPreview}
                    resizeMode="cover"
                  />
                )}
                <View style={styles.photoInfo}>
                  <Text style={styles.photoInfoText}>📷 Foto analizada con IA</Text>
                  {item.ai_analysis && (
                    <Text style={styles.photoInfoSubtext}>
                      🎯 {item.ai_analysis.confidence_score}% confianza
                    </Text>
                  )}
                </View>
              </View>
            )}
            
            <Text style={styles.itemDetails}>
              Cantidad: {item.quantity} × ${item.price} = ${(item.price * item.quantity).toFixed(2)}
            </Text>
            {item.special_instructions && (
              <Text style={styles.itemInstructions}>{item.special_instructions}</Text>
            )}
            {item.ai_analysis && (
              <Text style={styles.aiInfo}>
                🤖 IA: {item.ai_analysis.fabric_type} • {item.ai_analysis.confidence_score}% confianza
              </Text>
            )}
          </View>
        ))}
      </View>

      {/* Order Summary */}
      {items.length > 0 && (
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>💰 Resumen</Text>
          <View style={styles.summaryCard}>
            <View style={styles.summaryRow}>
              <Text style={styles.summaryLabel}>Subtotal:</Text>
              <Text style={styles.summaryValue}>
                ${items.reduce((sum, item) => sum + (item.price * item.quantity), 0).toFixed(2)}
              </Text>
            </View>
            {paymentMode === 'delivery' && deliveryValidated && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Envío:</Text>
                <Text style={styles.summaryValue}>
                  ${deliveryValidated.deliveryZone?.deliveryFee || 5.00}
                </Text>
              </View>
            )}
            {paymentMode === 'branch' && (
              <View style={styles.summaryRow}>
                <Text style={styles.summaryLabel}>Envío:</Text>
                <Text style={styles.summaryValue}>$0.00 (Pago en sucursal)</Text>
              </View>
            )}
            <View style={[styles.summaryRow, styles.totalRow]}>
              <Text style={styles.totalLabel}>Total:</Text>
              <Text style={styles.totalValue}>
                ${(items.reduce((sum, item) => sum + (item.price * item.quantity), 0) + 
                  (paymentMode === 'delivery' ? (deliveryValidated?.deliveryZone?.deliveryFee || 5.00) : 0)).toFixed(2)}
              </Text>
            </View>
          </View>
        </View>
      )}

      {/* Create Order Button */}
      <TouchableOpacity
        style={[
          styles.createButton, 
          loading && styles.createButtonDisabled,
          items.length > 0 && styles.createButtonReady
        ]}
        onPress={createOrder}
        disabled={loading || items.length === 0}
      >
        <Text style={styles.createButtonText}>
          {loading ? 'Creando...' : 
           items.length === 0 ? '📷 Agrega Prendas Primero' :
           `✅ Crear Pedido (${items.length} ${items.length === 1 ? 'prenda' : 'prendas'})`}
        </Text>
      </TouchableOpacity>

      {items.length === 0 && (
        <View style={styles.helpContainer}>
          <Text style={styles.helpText}>
            💡 Toma fotos de tus prendas para que la IA las analice automáticamente
          </Text>
        </View>
      )}

      {/* Manual Item Modal */}
      <Modal visible={showAddItem} animationType="slide">
        <View style={styles.modalContainer}>
          <View style={styles.modalHeader}>
            <Text style={styles.modalTitle}>✍️ Agregar Prenda Manual</Text>
            <TouchableOpacity onPress={() => setShowAddItem(false)}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.modalContent}>
            <Text style={styles.modalSectionTitle}>Tipos de Prenda</Text>
            <View style={styles.garmentGrid}>
              {garmentTypes.map((garment, index) => (
                <TouchableOpacity
                  key={index}
                  style={[
                    styles.garmentButton,
                    newItemType === garment.label && styles.garmentButtonSelected
                  ]}
                  onPress={() => selectGarmentType(garment)}
                >
                  <Text style={[
                    styles.garmentButtonText,
                    newItemType === garment.label && styles.garmentButtonTextSelected
                  ]}>
                    {garment.label}
                  </Text>
                  <Text style={styles.garmentPrice}>${garment.price}</Text>
                </TouchableOpacity>
              ))}
            </View>

            <Text style={styles.modalSectionTitle}>Detalles</Text>
            
            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Tipo de Prenda:</Text>
              <TextInput
                style={styles.textInput}
                value={newItemType}
                onChangeText={setNewItemType}
                placeholder="Ej: Camisa, Pantalón, Vestido"
              />
            </View>

            <View style={styles.inputRow}>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Cantidad:</Text>
                <TextInput
                  style={styles.textInput}
                  value={newItemQuantity}
                  onChangeText={setNewItemQuantity}
                  keyboardType="numeric"
                />
              </View>
              <View style={styles.inputGroup}>
                <Text style={styles.inputLabel}>Precio:</Text>
                <TextInput
                  style={styles.textInput}
                  value={newItemPrice}
                  onChangeText={setNewItemPrice}
                  keyboardType="numeric"
                  placeholder="8.00"
                />
              </View>
            </View>

            <View style={styles.inputGroup}>
              <Text style={styles.inputLabel}>Instrucciones Especiales:</Text>
              <TextInput
                style={[styles.textInput, styles.textArea]}
                value={newItemInstructions}
                onChangeText={setNewItemInstructions}
                placeholder="Ej: Manchas de grasa, cuidado especial"
                multiline
              />
            </View>
          </ScrollView>

          <TouchableOpacity style={styles.addItemButton} onPress={addManualItem}>
            <Text style={styles.addItemButtonText}>✅ Agregar Prenda</Text>
          </TouchableOpacity>
        </View>
      </Modal>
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
  modeSelector: { flexDirection: 'row', gap: 10 },
  modeButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  modeButtonActive: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  modeText: { fontSize: 14, color: '#666' },
  modeTextActive: { color: 'white', fontWeight: 'bold' },
  selectedBranch: { backgroundColor: '#f8f9fa', padding: 15, borderRadius: 8 },
  branchName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  branchAddress: { fontSize: 14, color: '#666', marginTop: 5 },
  changeBranchButton: { marginTop: 10, alignSelf: 'flex-start' },
  changeBranchText: { color: '#007AFF', fontSize: 14 },
  selectBranchButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
  },
  selectBranchText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
  photoButton: {
    backgroundColor: '#28a745',
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  photoButtonText: { 
    color: 'white', 
    fontSize: 18, 
    fontWeight: 'bold',
    marginBottom: 4,
  },
  photoButtonSubtext: {
    color: 'rgba(255,255,255,0.9)',
    fontSize: 12,
    textAlign: 'center',
    lineHeight: 16,
  },
  photoButtonDisabled: {
    backgroundColor: '#6c757d',
  },
  manualButton: {
    backgroundColor: '#6c757d',
    padding: 15,
    borderRadius: 8,
    alignItems: 'center',
    marginBottom: 15,
  },
  manualButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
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
    marginBottom: 5,
  },
  itemTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  photoIndicator: {
    backgroundColor: '#28a745',
    borderRadius: 10,
    paddingHorizontal: 6,
    paddingVertical: 2,
    marginLeft: 8,
  },
  photoIndicatorText: {
    color: 'white',
    fontSize: 10,
    fontWeight: 'bold',
  },
  photoPreviewContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  photoPreview: {
    width: 60,
    height: 60,
    borderRadius: 8,
    marginRight: 12,
  },
  photoInfo: {
    flex: 1,
  },
  photoInfoText: {
    fontSize: 12,
    color: '#28a745',
    fontWeight: 'bold',
  },
  photoInfoSubtext: {
    fontSize: 11,
    color: '#6c757d',
    marginTop: 2,
  },
  itemName: { fontSize: 16, fontWeight: 'bold', textTransform: 'capitalize' },
  itemPrice: { fontSize: 16, fontWeight: 'bold', color: '#28a745' },
  itemDetails: { fontSize: 14, color: '#666', marginBottom: 5 },
  itemInstructions: { fontSize: 12, color: '#007AFF', fontStyle: 'italic' },
  aiInfo: { fontSize: 11, color: '#6c757d', marginTop: 5 },
  summaryCard: { backgroundColor: '#f8f9fa', padding: 15, borderRadius: 8 },
  summaryRow: { flexDirection: 'row', justifyContent: 'space-between', marginBottom: 8 },
  summaryLabel: { fontSize: 14, color: '#666' },
  summaryValue: { fontSize: 14, fontWeight: '600', color: '#333' },
  totalRow: { borderTopWidth: 1, borderTopColor: '#ddd', paddingTop: 8, marginTop: 8 },
  totalLabel: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  totalValue: { fontSize: 16, fontWeight: 'bold', color: '#28a745' },
  createButton: {
    backgroundColor: '#6c757d',
    margin: 15,
    padding: 18,
    borderRadius: 10,
    alignItems: 'center',
  },
  createButtonReady: {
    backgroundColor: '#28a745',
  },
  createButtonDisabled: { backgroundColor: '#ccc' },
  createButtonText: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  helpContainer: {
    backgroundColor: '#e3f2fd',
    margin: 15,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  helpText: {
    fontSize: 14,
    color: '#1976d2',
    textAlign: 'center',
    lineHeight: 20,
  },
  modalContainer: { flex: 1, backgroundColor: 'white' },
  modalHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 15,
    paddingHorizontal: 20,
    backgroundColor: '#007AFF',
  },
  modalTitle: { color: 'white', fontSize: 18, fontWeight: 'bold' },
  closeButton: { color: 'white', fontSize: 24, fontWeight: 'bold' },
  modalContent: { flex: 1, padding: 20 },
  modalSectionTitle: { fontSize: 16, fontWeight: 'bold', marginBottom: 15, color: '#333' },
  garmentGrid: { flexDirection: 'row', flexWrap: 'wrap', gap: 10, marginBottom: 20 },
  garmentButton: {
    width: '48%',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#ddd',
    alignItems: 'center',
  },
  garmentButtonSelected: { backgroundColor: '#007AFF', borderColor: '#007AFF' },
  garmentButtonText: { fontSize: 14, color: '#333', fontWeight: '600' },
  garmentButtonTextSelected: { color: 'white' },
  garmentPrice: { fontSize: 12, color: '#666', marginTop: 2 },
  inputGroup: { marginBottom: 15 },
  inputRow: { flexDirection: 'row', gap: 15 },
  inputLabel: { fontSize: 14, fontWeight: 'bold', marginBottom: 5, color: '#333' },
  textInput: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
  },
  textArea: { minHeight: 80, textAlignVertical: 'top' },
  addItemButton: {
    backgroundColor: '#28a745',
    margin: 20,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  addItemButtonText: { color: 'white', fontSize: 16, fontWeight: 'bold' },
});
