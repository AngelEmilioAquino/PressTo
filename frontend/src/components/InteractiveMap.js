import React, { useState } from 'react';
import { View, StyleSheet, Text, TouchableOpacity, Alert } from 'react-native';
import { WebView } from 'react-native-webview';

export default function InteractiveMap({ 
  latitude = 18.4861, 
  longitude = -69.9312, 
  address = "",
  onLocationChange,
  editable = false 
}) {
  const [currentLat, setCurrentLat] = useState(latitude);
  const [currentLng, setCurrentLng] = useState(longitude);
  const [mapLoaded, setMapLoaded] = useState(false);

  const mapHTML = `
    <!DOCTYPE html>
    <html>
    <head>
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
        <script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
        <style>
            body { margin: 0; padding: 0; }
            #map { height: 100vh; width: 100vw; }
            .custom-popup {
                font-family: Arial, sans-serif;
                text-align: center;
                padding: 10px;
            }
            .location-info {
                background: white;
                padding: 10px;
                border-radius: 5px;
                box-shadow: 0 2px 5px rgba(0,0,0,0.2);
                margin: 5px;
                font-size: 12px;
            }
        </style>
    </head>
    <body>
        <div id="map"></div>
        <div class="location-info">
            📍 Lat: <span id="lat">${latitude}</span>, Lng: <span id="lng">${longitude}</span>
            <br>📍 ${address || 'Ubicación seleccionada'}
        </div>
        
        <script>
            // Initialize map
            var map = L.map('map').setView([${latitude}, ${longitude}], 15);
            
            // Add OpenStreetMap tiles
            L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
                attribution: '© OpenStreetMap contributors'
            }).addTo(map);
            
            // Add marker
            var marker = L.marker([${latitude}, ${longitude}], {
                draggable: ${editable}
            }).addTo(map);
            
            // Custom popup content
            var popupContent = \`
                <div class="custom-popup">
                    <h3>📍 Ubicación</h3>
                    <p><strong>Dirección:</strong><br>${address || 'Ubicación seleccionada'}</p>
                    <p><strong>Coordenadas:</strong><br>Lat: ${latitude}<br>Lng: ${longitude}</p>
                    ${editable ? '<p><em>Arrastra el marcador para cambiar ubicación</em></p>' : ''}
                </div>
            \`;
            
            marker.bindPopup(popupContent).openPopup();
            
            // Handle marker drag (if editable)
            ${editable ? `
            marker.on('dragend', function(e) {
                var position = e.target.getLatLng();
                document.getElementById('lat').textContent = position.lat.toFixed(6);
                document.getElementById('lng').textContent = position.lng.toFixed(6);
                
                // Send coordinates back to React Native
                window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'locationChanged',
                    latitude: position.lat,
                    longitude: position.lng
                }));
                
                // Update popup
                marker.setPopupContent(\`
                    <div class="custom-popup">
                        <h3>📍 Nueva Ubicación</h3>
                        <p><strong>Coordenadas:</strong><br>Lat: \${position.lat.toFixed(6)}<br>Lng: \${position.lng.toFixed(6)}</p>
                        <p><em>Arrastra para ajustar</em></p>
                    </div>
                \`);
            });
            ` : ''}
            
            // Handle map click (if editable)
            ${editable ? `
            map.on('click', function(e) {
                marker.setLatLng(e.latlng);
                document.getElementById('lat').textContent = e.latlng.lat.toFixed(6);
                document.getElementById('lng').textContent = e.latlng.lng.toFixed(6);
                
                window.ReactNativeWebView.postMessage(JSON.stringify({
                    type: 'locationChanged',
                    latitude: e.latlng.lat,
                    longitude: e.latlng.lng
                }));
                
                marker.setPopupContent(\`
                    <div class="custom-popup">
                        <h3>📍 Nueva Ubicación</h3>
                        <p><strong>Coordenadas:</strong><br>Lat: \${e.latlng.lat.toFixed(6)}<br>Lng: \${e.latlng.lng.toFixed(6)}</p>
                        <p><em>Toca en otro lugar para cambiar</em></p>
                    </div>
                \`).openPopup();
            });
            ` : ''}
            
            // Add delivery zones (Dominican Republic)
            var zones = [
                {
                    name: 'Santo Domingo Centro',
                    center: [18.4861, -69.9312],
                    radius: 5000,
                    color: '#007AFF',
                    fee: 2.00
                },
                {
                    name: 'Santo Domingo Norte', 
                    center: [18.5204, -69.9540],
                    radius: 8000,
                    color: '#28a745',
                    fee: 3.50
                },
                {
                    name: 'Santo Domingo Este',
                    center: [18.4896, -69.8597], 
                    radius: 10000,
                    color: '#ffc107',
                    fee: 4.00
                },
                {
                    name: 'Santiago',
                    center: [19.4517, -70.6970],
                    radius: 15000,
                    color: '#dc3545',
                    fee: 8.00
                }
            ];
            
            // Add delivery zone circles
            zones.forEach(function(zone) {
                L.circle(zone.center, {
                    color: zone.color,
                    fillColor: zone.color,
                    fillOpacity: 0.1,
                    radius: zone.radius
                }).addTo(map).bindPopup(\`
                    <div class="custom-popup">
                        <h3>\${zone.name}</h3>
                        <p>💰 Costo de envío: $\${zone.fee}</p>
                        <p>📏 Radio: \${zone.radius/1000}km</p>
                    </div>
                \`);
            });
            
            // Add PressTo location
            L.marker([18.4861, -69.9312], {
                icon: L.divIcon({
                    html: '<div style="background: #ff6b35; color: white; border-radius: 50%; width: 30px; height: 30px; display: flex; align-items: center; justify-content: center; font-weight: bold;">🧺</div>',
                    iconSize: [30, 30],
                    className: 'pressto-marker'
                })
            }).addTo(map).bindPopup(\`
                <div class="custom-popup">
                    <h3>🧺 PressTo</h3>
                    <p><strong>Sede Principal</strong></p>
                    <p>Antiguo Arpt, Av. Gregorio Luperón, 10904</p>
                    <p>Santo Domingo, República Dominicana</p>
                </div>
            \`);
            
            // Notify React Native that map is loaded
            window.ReactNativeWebView.postMessage(JSON.stringify({
                type: 'mapLoaded'
            }));
        </script>
    </body>
    </html>
  `;

  const handleMessage = (event) => {
    try {
      const data = JSON.parse(event.nativeEvent.data);
      
      switch (data.type) {
        case 'mapLoaded':
          setMapLoaded(true);
          break;
          
        case 'locationChanged':
          setCurrentLat(data.latitude);
          setCurrentLng(data.longitude);
          if (onLocationChange) {
            onLocationChange(data.latitude, data.longitude);
          }
          break;
      }
    } catch (error) {
      console.error('Map message error:', error);
    }
  };

  const centerMap = () => {
    Alert.alert(
      'Centrar Mapa',
      '¿Deseas centrar el mapa en tu ubicación actual?',
      [
        { text: 'Cancelar', style: 'cancel' },
        { text: 'Centrar', onPress: () => {
          // In a real app, you'd get current location here
          Alert.alert('Info', 'Función de geolocalización no implementada en demo');
        }}
      ]
    );
  };

  return (
    <View style={styles.container}>
      <View style={styles.mapContainer}>
        <WebView
          source={{ html: mapHTML }}
          style={styles.webview}
          onMessage={handleMessage}
          javaScriptEnabled={true}
          domStorageEnabled={true}
          startInLoadingState={true}
          renderLoading={() => (
            <View style={styles.loadingContainer}>
              <Text style={styles.loadingText}>🗺️ Cargando mapa...</Text>
            </View>
          )}
        />
        
        {!mapLoaded && (
          <View style={styles.loadingOverlay}>
            <Text style={styles.loadingText}>🗺️ Inicializando OpenStreetMap...</Text>
          </View>
        )}
      </View>
      
      <View style={styles.controls}>
        <View style={styles.coordinatesDisplay}>
          <Text style={styles.coordinatesText}>
            📍 {currentLat.toFixed(6)}, {currentLng.toFixed(6)}
          </Text>
        </View>
        
        {editable && (
          <TouchableOpacity style={styles.centerButton} onPress={centerMap}>
            <Text style={styles.centerButtonText}>🎯 Mi Ubicación</Text>
          </TouchableOpacity>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  mapContainer: {
    flex: 1,
    position: 'relative',
  },
  webview: {
    flex: 1,
  },
  loadingContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: '#f5f5f5',
  },
  loadingOverlay: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    justifyContent: 'center',
    alignItems: 'center',
    backgroundColor: 'rgba(245, 245, 245, 0.9)',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
    textAlign: 'center',
  },
  controls: {
    backgroundColor: 'white',
    padding: 15,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  coordinatesDisplay: {
    backgroundColor: '#f8f9fa',
    padding: 10,
    borderRadius: 8,
    marginBottom: 10,
  },
  coordinatesText: {
    fontSize: 14,
    color: '#333',
    textAlign: 'center',
    fontFamily: 'monospace',
  },
  centerButton: {
    backgroundColor: '#007AFF',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  centerButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
});
