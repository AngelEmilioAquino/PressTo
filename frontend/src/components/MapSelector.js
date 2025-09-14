import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert, TextInput } from 'react-native';
import * as Location from 'expo-location';

export default function MapSelector({ onLocationSelect, initialAddress = '' }) {
  const [currentLocation, setCurrentLocation] = useState(null);
  const [address, setAddress] = useState(initialAddress);
  const [loading, setLoading] = useState(false);
  const [suggestions, setSuggestions] = useState([]);

  useEffect(() => {
    getCurrentLocation();
  }, []);

  const getCurrentLocation = async () => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') {
        Alert.alert('Error', 'Necesitamos permisos de ubicación');
        return;
      }

      setLoading(true);
      const location = await Location.getCurrentPositionAsync({});
      setCurrentLocation(location.coords);
      
      // Reverse geocoding with OpenStreetMap Nominatim (free)
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${location.coords.latitude}&lon=${location.coords.longitude}&addressdetails=1`
      );
      const data = await response.json();
      
      if (data.display_name) {
        const formattedAddress = data.display_name.split(',').slice(0, 3).join(', ');
        setAddress(formattedAddress);
        onLocationSelect({
          address: formattedAddress,
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          distance: 0
        });
      }
    } catch (error) {
      console.error('Location error:', error);
      Alert.alert('Error', 'No se pudo obtener la ubicación');
    } finally {
      setLoading(false);
    }
  };

  const searchAddress = async (query) => {
    if (query.length < 3) {
      setSuggestions([]);
      return;
    }

    try {
      // Free geocoding with OpenStreetMap Nominatim
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodeURIComponent(query)}&countrycodes=do&limit=5&addressdetails=1`
      );
      const data = await response.json();
      
      const formattedSuggestions = data.map(item => ({
        address: item.display_name,
        latitude: parseFloat(item.lat),
        longitude: parseFloat(item.lon),
        distance: currentLocation ? calculateDistance(
          currentLocation.latitude,
          currentLocation.longitude,
          parseFloat(item.lat),
          parseFloat(item.lon)
        ) : 0
      }));
      
      setSuggestions(formattedSuggestions);
    } catch (error) {
      console.error('Search error:', error);
    }
  };

  const calculateDistance = (lat1, lon1, lat2, lon2) => {
    const R = 6371; // Earth's radius in km
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLon = (lon2 - lon1) * Math.PI / 180;
    const a = Math.sin(dLat/2) * Math.sin(dLat/2) +
              Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) *
              Math.sin(dLon/2) * Math.sin(dLon/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return Math.round(R * c * 100) / 100; // Round to 2 decimals
  };

  const selectSuggestion = (suggestion) => {
    setAddress(suggestion.address);
    setSuggestions([]);
    onLocationSelect(suggestion);
  };

  return (
    <View style={styles.container}>
      <Text style={styles.label}>Dirección de Entrega</Text>
      
      <View style={styles.inputContainer}>
        <TextInput
          style={styles.input}
          value={address}
          onChangeText={(text) => {
            setAddress(text);
            searchAddress(text);
          }}
          placeholder="Escribir dirección o buscar..."
          multiline
        />
        
        <TouchableOpacity 
          style={styles.locationButton}
          onPress={getCurrentLocation}
          disabled={loading}
        >
          <Text style={styles.locationButtonText}>
            {loading ? 'Ubicando...' : 'Mi Ubicación'}
          </Text>
        </TouchableOpacity>
      </View>

      {suggestions.length > 0 && (
        <View style={styles.suggestions}>
          {suggestions.map((suggestion, index) => (
            <TouchableOpacity
              key={index}
              style={styles.suggestionItem}
              onPress={() => selectSuggestion(suggestion)}
            >
              <Text style={styles.suggestionAddress}>
                {suggestion.address.split(',').slice(0, 2).join(', ')}
              </Text>
              <Text style={styles.suggestionDistance}>
                {suggestion.distance > 0 ? `${suggestion.distance} km` : ''}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}

      {currentLocation && (
        <View style={styles.info}>
          <Text style={styles.infoText}>
            Ubicación actual: {currentLocation.latitude.toFixed(4)}, {currentLocation.longitude.toFixed(4)}
          </Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    marginBottom: 20,
  },
  label: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  inputContainer: {
    flexDirection: 'row',
    gap: 10,
  },
  input: {
    flex: 1,
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    minHeight: 50,
    textAlignVertical: 'top',
    backgroundColor: 'white',
  },
  locationButton: {
    backgroundColor: '#007AFF',
    paddingHorizontal: 15,
    paddingVertical: 12,
    borderRadius: 8,
    justifyContent: 'center',
  },
  locationButtonText: {
    color: 'white',
    fontWeight: 'bold',
    fontSize: 12,
  },
  suggestions: {
    backgroundColor: 'white',
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    marginTop: 5,
    maxHeight: 200,
  },
  suggestionItem: {
    padding: 12,
    borderBottomWidth: 1,
    borderBottomColor: '#eee',
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  suggestionAddress: {
    flex: 1,
    fontSize: 14,
    color: '#333',
  },
  suggestionDistance: {
    fontSize: 12,
    color: '#666',
    fontWeight: 'bold',
  },
  info: {
    marginTop: 10,
    padding: 10,
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
  },
  infoText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
});
