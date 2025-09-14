import * as Location from 'expo-location';
import { Alert } from 'react-native';

export const locationService = {
  // Get current location with high accuracy
  getCurrentLocation: async () => {
    try {
      // Request permissions
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        Alert.alert(
          'Permisos de Ubicación',
          'Necesitamos acceso a tu ubicación para validar la dirección de entrega',
          [
            { text: 'Cancelar', style: 'cancel' },
            { text: 'Configuración', onPress: () => Location.requestForegroundPermissionsAsync() }
          ]
        );
        return { success: false, error: 'Permisos denegados' };
      }

      // Get current position with high accuracy
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.High,
        timeout: 15000,
        maximumAge: 60000, // Cache for 1 minute
      });

      return {
        success: true,
        coordinates: {
          lat: location.coords.latitude,
          lng: location.coords.longitude,
          accuracy: location.coords.accuracy,
          altitude: location.coords.altitude,
          heading: location.coords.heading,
          speed: location.coords.speed
        },
        timestamp: location.timestamp
      };

    } catch (error) {
      console.error('Location error:', error);
      return {
        success: false,
        error: error.message || 'No se pudo obtener la ubicación'
      };
    }
  },

  // Watch location changes
  watchLocation: async (callback) => {
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      
      if (status !== 'granted') {
        return null;
      }

      const subscription = await Location.watchPositionAsync(
        {
          accuracy: Location.Accuracy.High,
          timeInterval: 5000, // Update every 5 seconds
          distanceInterval: 10, // Update every 10 meters
        },
        (location) => {
          callback({
            success: true,
            coordinates: {
              lat: location.coords.latitude,
              lng: location.coords.longitude,
              accuracy: location.coords.accuracy
            },
            timestamp: location.timestamp
          });
        }
      );

      return subscription;

    } catch (error) {
      console.error('Watch location error:', error);
      return null;
    }
  },

  // Reverse geocode coordinates to address
  reverseGeocode: async (latitude, longitude) => {
    try {
      const addresses = await Location.reverseGeocodeAsync({
        latitude,
        longitude
      });

      if (addresses.length > 0) {
        const address = addresses[0];
        const formattedAddress = [
          address.streetNumber,
          address.street,
          address.district,
          address.city,
          address.region,
          address.country
        ].filter(Boolean).join(', ');

        return {
          success: true,
          address: formattedAddress,
          components: address,
          formatted: {
            street: `${address.streetNumber || ''} ${address.street || ''}`.trim(),
            district: address.district,
            city: address.city,
            region: address.region,
            country: address.country,
            postalCode: address.postalCode
          }
        };
      }

      return { success: false, error: 'No se encontró dirección' };

    } catch (error) {
      console.error('Reverse geocode error:', error);
      return { success: false, error: 'Error al obtener dirección' };
    }
  },

  // Check if location is in Dominican Republic
  isInDominicanRepublic: (latitude, longitude) => {
    // Dominican Republic bounds
    const DR_BOUNDS = {
      north: 19.9,
      south: 17.5,
      east: -68.3,
      west: -72.0
    };

    return (
      latitude >= DR_BOUNDS.south &&
      latitude <= DR_BOUNDS.north &&
      longitude >= DR_BOUNDS.west &&
      longitude <= DR_BOUNDS.east
    );
  },

  // Calculate distance between two points
  calculateDistance: (lat1, lng1, lat2, lng2) => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c;
  },

  // Get PressTo branch locations
  getBranchLocations: () => {
    return [
      {
        id: 'main',
        name: 'PressTo Sede Principal',
        address: 'Antiguo Arpt, Av. Gregorio Luperón, 10904, Santo Domingo',
        coordinates: { lat: 18.4861, lng: -69.9312 },
        phone: '+1 (809) 555-0100',
        hours: 'Lun-Vie: 7:00 AM - 8:00 PM, Sáb: 8:00 AM - 6:00 PM',
        services: ['Recogida', 'Entrega', 'Lavado Express', 'Planchado'],
        type: 'main',
        icon: '🏢'
      },
      {
        id: 'centro',
        name: 'PressTo Centro',
        address: 'Calle El Conde #123, Zona Colonial, Santo Domingo',
        coordinates: { lat: 18.4734, lng: -69.8845 },
        phone: '+1 (809) 555-0101',
        hours: 'Lun-Vie: 8:00 AM - 7:00 PM, Sáb: 9:00 AM - 5:00 PM',
        services: ['Recogida', 'Entrega', 'Lavado Express'],
        type: 'branch',
        icon: '🏪'
      },
      {
        id: 'naco',
        name: 'PressTo Naco',
        address: 'Av. Tiradentes #456, Naco, Santo Domingo',
        coordinates: { lat: 18.4821, lng: -69.9234 },
        phone: '+1 (809) 555-0102',
        hours: 'Lun-Vie: 8:00 AM - 7:00 PM, Sáb: 9:00 AM - 5:00 PM',
        services: ['Recogida', 'Entrega', 'Tintorería'],
        type: 'branch',
        icon: '🏪'
      },
      {
        id: 'santiago',
        name: 'PressTo Santiago',
        address: 'Calle del Sol #789, Santiago de los Caballeros',
        coordinates: { lat: 19.4517, lng: -70.6970 },
        phone: '+1 (809) 555-0103',
        hours: 'Lun-Vie: 8:00 AM - 6:00 PM, Sáb: 9:00 AM - 4:00 PM',
        services: ['Recogida', 'Entrega', 'Lavado Express'],
        type: 'branch',
        icon: '🏪'
      },
      {
        id: 'punta_cana',
        name: 'PressTo Punta Cana',
        address: 'Blvd. Turístico del Este, Punta Cana',
        coordinates: { lat: 18.5601, lng: -68.3725 },
        phone: '+1 (809) 555-0104',
        hours: 'Lun-Dom: 9:00 AM - 6:00 PM',
        services: ['Lavado Express', 'Servicio Hotelero'],
        type: 'tourist',
        icon: '🏖️'
      }
    ];
  },

  // Find nearest branch
  findNearestBranch: (userLat, userLng) => {
    const branches = locationService.getBranchLocations();
    let nearestBranch = null;
    let minDistance = Infinity;

    branches.forEach(branch => {
      const distance = locationService.calculateDistance(
        userLat, userLng,
        branch.coordinates.lat, branch.coordinates.lng
      );

      if (distance < minDistance) {
        minDistance = distance;
        nearestBranch = { ...branch, distance: distance.toFixed(2) };
      }
    });

    return nearestBranch;
  },

  // Get branches within radius
  getBranchesInRadius: (userLat, userLng, radiusKm = 50) => {
    const branches = locationService.getBranchLocations();
    
    return branches
      .map(branch => ({
        ...branch,
        distance: locationService.calculateDistance(
          userLat, userLng,
          branch.coordinates.lat, branch.coordinates.lng
        )
      }))
      .filter(branch => branch.distance <= radiusKm)
      .sort((a, b) => a.distance - b.distance)
      .map(branch => ({
        ...branch,
        distance: branch.distance.toFixed(2)
      }));
  },

  // Get delivery zones for Dominican Republic
  getDeliveryZones: () => {
    return [
      {
        name: 'Santo Domingo Centro',
        coordinates: { lat: 18.4861, lng: -69.9312 },
        radius: 5,
        fee: 2.00,
        color: '#007AFF'
      },
      {
        name: 'Santo Domingo Norte',
        coordinates: { lat: 18.5204, lng: -69.9540 },
        radius: 8,
        fee: 3.50,
        color: '#28a745'
      },
      {
        name: 'Santo Domingo Este',
        coordinates: { lat: 18.4896, lng: -69.8597 },
        radius: 10,
        fee: 4.00,
        color: '#ffc107'
      },
      {
        name: 'Santiago',
        coordinates: { lat: 19.4517, lng: -70.6970 },
        radius: 15,
        fee: 8.00,
        color: '#dc3545'
      }
    ];
  },

  // Check delivery zone and calculate fee
  checkDeliveryZone: (userLat, userLng) => {
    const zones = locationService.getDeliveryZones();
    
    for (const zone of zones) {
      const distance = locationService.calculateDistance(
        userLat, userLng,
        zone.coordinates.lat, zone.coordinates.lng
      );
      
      if (distance <= zone.radius) {
        return {
          inZone: true,
          zone: zone.name,
          distance: distance.toFixed(2),
          deliveryFee: zone.fee,
          color: zone.color
        };
      }
    }
    
    return {
      inZone: false,
      nearestZone: zones[0].name,
      deliveryFee: 15.00,
      color: '#6c757d'
    };
  }
};
