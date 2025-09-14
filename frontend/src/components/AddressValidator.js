import React, { useState } from 'react';
import { View, Text, StyleSheet, TextInput, TouchableOpacity, Alert, Modal, ScrollView } from 'react-native';
import InteractiveMap from './InteractiveMap';
import { mapService } from '../services/mapService';
import { locationService } from '../services/locationService';

export default function AddressValidator({ 
  address, 
  onAddressChange, 
  onValidated, 
  placeholder = "Ingresa tu dirección completa",
  isPickupAddress = false 
}) {
  const [loading, setLoading] = useState(false);
  const [showMap, setShowMap] = useState(false);
  const [validationResult, setValidationResult] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [gettingLocation, setGettingLocation] = useState(false);

  // Dirección fija de PressTo
  const PRESSTO_ADDRESS = "Antiguo Arpt, Av. Gregorio Luperón, 10904, Santo Domingo, República Dominicana";
  const PRESSTO_COORDINATES = { lat: 18.4861, lng: -69.9312 };

  const getCurrentLocation = async () => {
    setGettingLocation(true);
    try {
      const locationResult = await locationService.getCurrentLocation();
      
      if (locationResult.success) {
        if (!locationService.isInDominicanRepublic(
          locationResult.coordinates.lat, 
          locationResult.coordinates.lng
        )) {
          Alert.alert(
            'Ubicación Fuera de Cobertura',
            'Tu ubicación actual está fuera de República Dominicana. Solo atendemos en RD.',
            [{ text: 'Entendido' }]
          );
          return;
        }

        const addressResult = await locationService.reverseGeocode(
          locationResult.coordinates.lat,
          locationResult.coordinates.lng
        );

        if (addressResult.success) {
          onAddressChange(addressResult.address);
          
          const deliveryZone = locationService.checkDeliveryZone(
            locationResult.coordinates.lat,
            locationResult.coordinates.lng
          );

          const result = {
            success: true,
            address: addressResult.address,
            coordinates: locationResult.coordinates,
            components: addressResult.components,
            deliveryZone,
            accuracy: locationResult.coordinates.accuracy,
            source: 'gps'
          };

          setValidationResult(result);
          onValidated(result);
          setShowMap(true);

          Alert.alert(
            '📍 Ubicación Obtenida',
            `Dirección: ${addressResult.address}\n` +
            `Precisión: ${Math.round(locationResult.coordinates.accuracy)}m\n` +
            `${deliveryZone.inZone ? `Zona: ${deliveryZone.zone} - $${deliveryZone.deliveryFee}` : `Fuera de zona - $${deliveryZone.deliveryFee}`}`
          );

        } else {
          Alert.alert('Error', 'No se pudo obtener la dirección de tu ubicación');
        }

      } else {
        Alert.alert('Error de Ubicación', locationResult.error);
      }

    } catch (error) {
      Alert.alert('Error', 'No se pudo obtener tu ubicación');
    } finally {
      setGettingLocation(false);
    }
  };

  const validateAddress = async () => {
    if (!address.trim()) {
      Alert.alert('Error', 'Ingresa una dirección');
      return;
    }

    setLoading(true);
    try {
      if (isPickupAddress) {
        const result = {
          success: true,
          address: PRESSTO_ADDRESS,
          coordinates: PRESSTO_COORDINATES,
          components: {
            road: "Av. Gregorio Luperón",
            city: "Santo Domingo",
            country: "República Dominicana"
          },
          confidence: 1.0,
          source: 'fixed'
        };
        
        setValidationResult(result);
        onValidated(result);
        setShowMap(true);
        return;
      }

      const result = await mapService.geocodeAddress(address);
      
      if (result.success) {
        if (!mapService.validateDominicanAddress(result.address)) {
          Alert.alert(
            'Dirección Fuera de Cobertura',
            'Solo atendemos en República Dominicana. ¿Deseas continuar de todas formas?',
            [
              { text: 'Cancelar', style: 'cancel' },
              { 
                text: 'Continuar', 
                onPress: () => {
                  const enhancedResult = {
                    ...result,
                    deliveryZone: { inZone: false, deliveryFee: 15.00 },
                    source: 'manual'
                  };
                  setValidationResult(enhancedResult);
                  onValidated(enhancedResult);
                  setShowMap(true);
                }
              }
            ]
          );
          return;
        }

        const deliveryZone = locationService.checkDeliveryZone(
          result.coordinates.lat, 
          result.coordinates.lng
        );

        const enhancedResult = {
          ...result,
          deliveryZone,
          source: 'manual'
        };

        setValidationResult(enhancedResult);
        onValidated(enhancedResult);
        setShowMap(true);

        if (!deliveryZone.inZone) {
          Alert.alert(
            'Zona de Entrega',
            `Esta dirección está fuera de nuestras zonas principales.\nCosto de envío: $${deliveryZone.deliveryFee}`,
            [{ text: 'Entendido' }]
          );
        }

      } else {
        Alert.alert('Dirección No Encontrada', 'Verifica que la dirección esté bien escrita');
      }

    } catch (error) {
      Alert.alert('Error', 'No se pudo validar la dirección');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>
        {isPickupAddress ? '📍 Dirección de Recogida (PressTo)' : '🏠 Dirección de Entrega'}
      </Text>
      
      {isPickupAddress ? (
        <View style={styles.fixedAddressContainer}>
          <Text style={styles.fixedAddress}>{PRESSTO_ADDRESS}</Text>
          <TouchableOpacity 
            style={styles.viewMapButton}
            onPress={() => {
              setValidationResult({
                success: true,
                address: PRESSTO_ADDRESS,
                coordinates: PRESSTO_COORDINATES,
                source: 'fixed'
              });
              setShowMap(true);
            }}
          >
            <Text style={styles.viewMapButtonText}>🗺️ Ver en Mapa</Text>
          </TouchableOpacity>
        </View>
      ) : (
        <>
          <TextInput
            style={styles.input}
            value={address}
            onChangeText={onAddressChange}
            placeholder={placeholder}
            multiline
          />
          
          <View style={styles.buttonRow}>
            <TouchableOpacity 
              style={[styles.actionButton, styles.locationButton]}
              onPress={getCurrentLocation}
              disabled={gettingLocation}
            >
              <Text style={styles.locationButtonText}>
                {gettingLocation ? '📍 Obteniendo...' : '📍 Mi Ubicación'}
              </Text>
            </TouchableOpacity>
            
            <TouchableOpacity 
              style={[styles.actionButton, styles.validateButton]}
              onPress={validateAddress}
              disabled={loading}
            >
              <Text style={styles.validateButtonText}>
                {loading ? 'Validando...' : '🔍 Validar'}
              </Text>
            </TouchableOpacity>
          </View>
        </>
      )}

      {validationResult && (
        <View style={styles.resultContainer}>
          <Text style={styles.resultText}>
            ✅ Dirección validada {validationResult.source === 'gps' ? '(GPS)' : ''}
          </Text>
          {validationResult.accuracy && (
            <Text style={styles.accuracyText}>
              📍 Precisión: {Math.round(validationResult.accuracy)}m
            </Text>
          )}
          {validationResult.deliveryZone && (
            <Text style={styles.deliveryInfo}>
              {validationResult.deliveryZone.inZone 
                ? `📍 Zona: ${validationResult.deliveryZone.zone} - $${validationResult.deliveryZone.deliveryFee}`
                : `📍 Fuera de zona - $${validationResult.deliveryZone.deliveryFee}`
              }
            </Text>
          )}
        </View>
      )}

      <Modal visible={showMap} animationType="slide">
        <View style={styles.mapModal}>
          <View style={styles.mapHeader}>
            <Text style={styles.mapTitle}>📍 Ubicación en Mapa</Text>
            <TouchableOpacity onPress={() => setShowMap(false)}>
              <Text style={styles.closeButton}>✕</Text>
            </TouchableOpacity>
          </View>

          <ScrollView style={styles.mapContent}>
            {validationResult && (
              <View style={styles.locationInfo}>
                <Text style={styles.locationTitle}>
                  📍 Ubicación {validationResult.source === 'gps' ? 'GPS' : 'Confirmada'}
                </Text>
                <Text style={styles.locationAddress}>{validationResult.address}</Text>
                
                <View style={styles.coordinatesContainer}>
                  <Text style={styles.coordinatesText}>
                    📐 Coordenadas: {validationResult.coordinates.lat.toFixed(6)}, {validationResult.coordinates.lng.toFixed(6)}
                  </Text>
                  {validationResult.accuracy && (
                    <Text style={styles.coordinatesText}>
                      🎯 Precisión: {Math.round(validationResult.accuracy)} metros
                    </Text>
                  )}
                </View>

                {validationResult.deliveryZone && (
                  <View style={styles.deliveryZoneInfo}>
                    <Text style={styles.deliveryZoneTitle}>🚚 Información de Entrega</Text>
                    <Text style={styles.deliveryZoneText}>
                      {validationResult.deliveryZone.inZone 
                        ? `✅ Dentro de zona: ${validationResult.deliveryZone.zone}`
                        : '⚠️ Fuera de zonas principales'
                      }
                    </Text>
                    <Text style={styles.deliveryFee}>
                      💰 Costo de envío: ${validationResult.deliveryZone.deliveryFee}
                    </Text>
                    {validationResult.deliveryZone.distance && (
                      <Text style={styles.deliveryDistance}>
                        📏 Distancia al centro: {validationResult.deliveryZone.distance}km
                      </Text>
                    )}
                  </View>
                )}

                <InteractiveMap
                  latitude={validationResult.coordinates.lat}
                  longitude={validationResult.coordinates.lng}
                  address={validationResult.address}
                  editable={!isPickupAddress}
                  onLocationChange={(lat, lng) => {
                    if (!isPickupAddress) {
                      const updatedResult = {
                        ...validationResult,
                        coordinates: { lat, lng }
                      };
                      setValidationResult(updatedResult);
                      onValidated(updatedResult);
                    }
                  }}
                />
              </View>
            )}
          </ScrollView>

          <TouchableOpacity 
            style={styles.confirmButton}
            onPress={() => setShowMap(false)}
          >
            <Text style={styles.confirmButtonText}>✅ Confirmar Ubicación</Text>
          </TouchableOpacity>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 15,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  fixedAddressContainer: {
    backgroundColor: '#e3f2fd',
    padding: 15,
    borderRadius: 10,
    borderWidth: 1,
    borderColor: '#2196f3',
  },
  fixedAddress: {
    fontSize: 14,
    color: '#1976d2',
    marginBottom: 10,
    lineHeight: 20,
  },
  viewMapButton: {
    backgroundColor: '#2196f3',
    padding: 10,
    borderRadius: 8,
    alignItems: 'center',
  },
  viewMapButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    minHeight: 60,
    textAlignVertical: 'top',
    backgroundColor: 'white',
  },
  buttonRow: {
    flexDirection: 'row',
    gap: 10,
    marginTop: 10,
  },
  actionButton: {
    flex: 1,
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  locationButton: {
    backgroundColor: '#28a745',
  },
  locationButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 14,
  },
  validateButton: {
    backgroundColor: '#007AFF',
  },
  validateButtonText: {
    color: 'white',
    fontWeight: 'bold',
  },
  resultContainer: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#d4edda',
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#c3e6cb',
  },
  resultText: {
    color: '#155724',
    fontWeight: 'bold',
  },
  accuracyText: {
    color: '#155724',
    fontSize: 11,
    marginTop: 2,
  },
  deliveryInfo: {
    color: '#155724',
    fontSize: 12,
    marginTop: 5,
  },
  mapModal: {
    flex: 1,
    backgroundColor: 'white',
  },
  mapHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#007AFF',
  },
  mapTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: 'white',
  },
  closeButton: {
    fontSize: 24,
    color: 'white',
    fontWeight: 'bold',
  },
  mapContent: {
    flex: 1,
    padding: 20,
  },
  locationInfo: {
    backgroundColor: 'white',
    borderRadius: 10,
    padding: 15,
    marginBottom: 20,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  locationTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  locationAddress: {
    fontSize: 14,
    color: '#666',
    marginBottom: 15,
    lineHeight: 20,
  },
  coordinatesContainer: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 8,
    marginBottom: 15,
  },
  coordinatesText: {
    fontSize: 12,
    color: '#666',
    fontFamily: 'monospace',
  },
  deliveryZoneInfo: {
    backgroundColor: '#fff3cd',
    padding: 15,
    borderRadius: 8,
    marginBottom: 15,
  },
  deliveryZoneTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#856404',
  },
  deliveryZoneText: {
    fontSize: 14,
    color: '#856404',
    marginBottom: 5,
  },
  deliveryFee: {
    fontSize: 14,
    fontWeight: 'bold',
    color: '#856404',
  },
  deliveryDistance: {
    fontSize: 12,
    color: '#856404',
    marginTop: 2,
  },
  confirmButton: {
    backgroundColor: '#28a745',
    margin: 20,
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  confirmButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
