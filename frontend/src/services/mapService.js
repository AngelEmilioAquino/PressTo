// OpenStreetMap service - Free alternative to Google Maps
export const mapService = {
  // Geocode address using Nominatim (OpenStreetMap)
  geocodeAddress: async (address) => {
    try {
      const encodedAddress = encodeURIComponent(address);
      const response = await fetch(
        `https://nominatim.openstreetmap.org/search?format=json&q=${encodedAddress}&limit=1&addressdetails=1&countrycodes=do`,
        {
          headers: {
            'User-Agent': 'PressTo-App/1.0'
          }
        }
      );
      
      const data = await response.json();
      
      if (data.length > 0) {
        const result = data[0];
        return {
          success: true,
          address: result.display_name,
          coordinates: {
            lat: parseFloat(result.lat),
            lng: parseFloat(result.lon)
          },
          components: result.address,
          confidence: parseFloat(result.importance) || 0.5
        };
      }
      
      return { success: false, error: 'Dirección no encontrada' };
    } catch (error) {
      console.error('Geocoding error:', error);
      return { success: false, error: 'Error del servicio de mapas' };
    }
  },

  // Reverse geocode coordinates to address
  reverseGeocode: async (lat, lng) => {
    try {
      const response = await fetch(
        `https://nominatim.openstreetmap.org/reverse?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
        {
          headers: {
            'User-Agent': 'PressTo-App/1.0'
          }
        }
      );
      
      const data = await response.json();
      
      if (data && data.display_name) {
        return {
          success: true,
          address: data.display_name,
          components: data.address
        };
      }
      
      return { success: false, error: 'Ubicación no encontrada' };
    } catch (error) {
      console.error('Reverse geocoding error:', error);
      return { success: false, error: 'Error del servicio de mapas' };
    }
  },

  // Calculate distance between two points (Haversine formula)
  calculateDistance: (lat1, lng1, lat2, lng2) => {
    const R = 6371; // Earth's radius in kilometers
    const dLat = (lat2 - lat1) * Math.PI / 180;
    const dLng = (lng2 - lng1) * Math.PI / 180;
    const a = 
      Math.sin(dLat/2) * Math.sin(dLat/2) +
      Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * 
      Math.sin(dLng/2) * Math.sin(dLng/2);
    const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1-a));
    return R * c; // Distance in kilometers
  },

  // Get delivery zones for Dominican Republic
  getDeliveryZones: () => {
    return [
      {
        name: 'Santo Domingo Centro',
        coordinates: { lat: 18.4861, lng: -69.9312 },
        radius: 5, // km
        fee: 2.00
      },
      {
        name: 'Santo Domingo Norte',
        coordinates: { lat: 18.5204, lng: -69.9540 },
        radius: 8,
        fee: 3.50
      },
      {
        name: 'Santo Domingo Este',
        coordinates: { lat: 18.4896, lng: -69.8597 },
        radius: 10,
        fee: 4.00
      },
      {
        name: 'Santiago',
        coordinates: { lat: 19.4517, lng: -70.6970 },
        radius: 15,
        fee: 8.00
      }
    ];
  },

  // Check if address is in delivery zone
  isInDeliveryZone: (userLat, userLng) => {
    const zones = mapService.getDeliveryZones();
    
    for (const zone of zones) {
      const distance = mapService.calculateDistance(
        userLat, userLng,
        zone.coordinates.lat, zone.coordinates.lng
      );
      
      if (distance <= zone.radius) {
        return {
          inZone: true,
          zone: zone.name,
          distance: distance.toFixed(2),
          deliveryFee: zone.fee
        };
      }
    }
    
    return {
      inZone: false,
      nearestZone: zones[0].name,
      deliveryFee: 15.00 // Higher fee for outside zones
    };
  },

  // Validate Dominican Republic address
  validateDominicanAddress: (address) => {
    const dominicanKeywords = [
      'santo domingo', 'santiago', 'puerto plata', 'la romana',
      'san pedro', 'barahona', 'moca', 'bonao', 'azua',
      'república dominicana', 'dominican republic', 'rd'
    ];
    
    const lowerAddress = address.toLowerCase();
    return dominicanKeywords.some(keyword => lowerAddress.includes(keyword));
  }
};
