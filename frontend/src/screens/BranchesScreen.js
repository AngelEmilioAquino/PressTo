import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Alert,
  Linking
} from 'react-native';
import { locationService } from '../services/locationService';

export default function BranchesScreen({ navigation }) {
  const [branches, setBranches] = useState([]);
  const [nearestBranch, setNearestBranch] = useState(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [userLocation, setUserLocation] = useState(null);
  const [filter, setFilter] = useState('all');

  useEffect(() => {
    loadBranches();
    getCurrentLocationAndNearest();
  }, []);

  const getCurrentLocationAndNearest = async () => {
    try {
      const location = await locationService.getCurrentLocation();
      if (location.success) {
        setUserLocation(location.coordinates);
        await findNearestBranch(location.coordinates.lat, location.coordinates.lng);
      }
    } catch (error) {
      console.error('Location error:', error);
    }
  };

  const loadBranches = async () => {
    try {
      const params = new URLSearchParams({
        action: 'branches',
        status: 'active'
      });

      if (userLocation) {
        params.append('lat', userLocation.lat.toString());
        params.append('lng', userLocation.lng.toString());
      }

      if (filter !== 'all') {
        params.append('type', filter);
      }

      const response = await fetch(`https://0fid3tl2ph.execute-api.us-east-1.amazonaws.com/dev/branches?${params}`);
      const data = await response.json();

      if (data.branches) {
        setBranches(data.branches);
      }
    } catch (error) {
      console.error('Error loading branches:', error);
      Alert.alert('Error', 'No se pudieron cargar las sucursales');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const findNearestBranch = async (lat, lng) => {
    try {
      const response = await fetch(`https://0fid3tl2ph.execute-api.us-east-1.amazonaws.com/dev/branches?action=nearest&lat=${lat}&lng=${lng}`);
      const data = await response.json();

      if (data.nearest_branch) {
        setNearestBranch(data.nearest_branch);
      }
    } catch (error) {
      console.error('Error finding nearest branch:', error);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadBranches();
    if (userLocation) {
      findNearestBranch(userLocation.lat, userLocation.lng);
    }
  };

  const callBranch = (phone) => {
    Linking.openURL(`tel:${phone}`);
  };

  const openMaps = (branch) => {
    const url = `https://maps.google.com/?q=${branch.coordinates.lat},${branch.coordinates.lng}`;
    Linking.openURL(url);
  };

  const getAvailabilityColor = (availability) => {
    switch (availability) {
      case 'high': return '#28a745';
      case 'medium': return '#ffc107';
      case 'low': return '#dc3545';
      default: return '#6c757d';
    }
  };

  const getAvailabilityText = (availability) => {
    switch (availability) {
      case 'high': return 'Alta Disponibilidad';
      case 'medium': return 'Disponibilidad Media';
      case 'low': return 'Baja Disponibilidad';
      default: return 'No Disponible';
    }
  };

  const renderBranch = (branch) => (
    <View key={branch.id} style={styles.branchCard}>
      <View style={styles.branchHeader}>
        <View style={styles.branchTitleContainer}>
          <Text style={styles.branchIcon}>
            {branch.type === 'main' ? '🏢' : branch.type === 'tourist' ? '🏖️' : '🏪'}
          </Text>
          <View>
            <Text style={styles.branchName}>{branch.name}</Text>
            {branch.distance && (
              <Text style={styles.branchDistance}>📍 {branch.distance}km de distancia</Text>
            )}
          </View>
        </View>
        
        <View style={[styles.statusBadge, { backgroundColor: getAvailabilityColor(branch.availability) }]}>
          <Text style={styles.statusText}>
            {branch.is_open ? '🟢 Abierto' : '🔴 Cerrado'}
          </Text>
        </View>
      </View>

      <Text style={styles.branchAddress}>{branch.address}</Text>
      
      <View style={styles.branchInfo}>
        <Text style={styles.infoText}>⏰ {branch.hours}</Text>
        <Text style={styles.infoText}>📞 {branch.phone}</Text>
        <Text style={styles.infoText}>👤 {branch.manager}</Text>
      </View>

      <View style={styles.availabilityContainer}>
        <View style={styles.availabilityInfo}>
          <Text style={[styles.availabilityText, { color: getAvailabilityColor(branch.availability) }]}>
            {getAvailabilityText(branch.availability)}
          </Text>
          <Text style={styles.waitTime}>⏳ Espera: {branch.estimated_wait}</Text>
        </View>
        
        <View style={styles.capacityBar}>
          <View 
            style={[
              styles.capacityFill, 
              { 
                width: `${(branch.current_load / branch.capacity) * 100}%`,
                backgroundColor: getAvailabilityColor(branch.availability)
              }
            ]} 
          />
        </View>
        <Text style={styles.capacityText}>
          {branch.current_load}/{branch.capacity} pedidos
        </Text>
      </View>

      <View style={styles.servicesContainer}>
        <Text style={styles.servicesTitle}>Servicios:</Text>
        <View style={styles.servicesList}>
          {branch.services.map((service, index) => (
            <View key={index} style={styles.serviceTag}>
              <Text style={styles.serviceText}>{service}</Text>
            </View>
          ))}
        </View>
      </View>

      <View style={styles.branchActions}>
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => callBranch(branch.phone)}
        >
          <Text style={styles.actionButtonText}>📞 Llamar</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={styles.actionButton}
          onPress={() => openMaps(branch)}
        >
          <Text style={styles.actionButtonText}>🗺️ Ubicación</Text>
        </TouchableOpacity>
        
        <TouchableOpacity 
          style={[styles.actionButton, styles.primaryButton]}
          onPress={() => navigation.navigate('CreateOrder', { selectedBranch: branch })}
        >
          <Text style={[styles.actionButtonText, styles.primaryButtonText]}>📦 Pedido</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.headerTitle}>🏢 Sucursales PressTo</Text>
        <TouchableOpacity onPress={getCurrentLocationAndNearest}>
          <Text style={styles.locationButton}>📍</Text>
        </TouchableOpacity>
      </View>

      {nearestBranch && (
        <View style={styles.nearestContainer}>
          <Text style={styles.nearestTitle}>🎯 Sucursal Más Cercana</Text>
          <View style={styles.nearestCard}>
            <Text style={styles.nearestName}>{nearestBranch.name}</Text>
            <Text style={styles.nearestDistance}>📍 {nearestBranch.distance}km • 🚗 {nearestBranch.travel_time} min</Text>
            <Text style={[styles.nearestStatus, { color: getAvailabilityColor(nearestBranch.availability) }]}>
              {getAvailabilityText(nearestBranch.availability)} • {nearestBranch.estimated_wait}
            </Text>
          </View>
        </View>
      )}

      <View style={styles.filtersContainer}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false}>
          {[
            { key: 'all', label: 'Todas', icon: '🏢' },
            { key: 'main', label: 'Principal', icon: '🏢' },
            { key: 'branch', label: 'Sucursales', icon: '🏪' },
            { key: 'tourist', label: 'Turísticas', icon: '🏖️' }
          ].map(filterOption => (
            <TouchableOpacity
              key={filterOption.key}
              style={[
                styles.filterButton,
                filter === filterOption.key && styles.filterButtonActive
              ]}
              onPress={() => {
                setFilter(filterOption.key);
                setLoading(true);
                loadBranches();
              }}
            >
              <Text style={[
                styles.filterText,
                filter === filterOption.key && styles.filterTextActive
              ]}>
                {filterOption.icon} {filterOption.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      </View>

      <ScrollView 
        style={styles.branchesContainer}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={onRefresh} />
        }
      >
        {loading ? (
          <View style={styles.loadingContainer}>
            <Text style={styles.loadingText}>🔄 Cargando sucursales...</Text>
          </View>
        ) : branches.length > 0 ? (
          branches.map(renderBranch)
        ) : (
          <View style={styles.emptyContainer}>
            <Text style={styles.emptyText}>No hay sucursales disponibles</Text>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingTop: 60,
    paddingBottom: 15,
    paddingHorizontal: 20,
    backgroundColor: '#007AFF',
  },
  backButton: {
    color: 'white',
    fontSize: 16,
    fontWeight: '600',
  },
  headerTitle: {
    color: 'white',
    fontSize: 18,
    fontWeight: 'bold',
  },
  locationButton: {
    color: 'white',
    fontSize: 20,
  },
  nearestContainer: {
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
  nearestTitle: {
    fontSize: 16,
    fontWeight: 'bold',
    marginBottom: 10,
    color: '#333',
  },
  nearestCard: {
    backgroundColor: '#f8f9fa',
    padding: 12,
    borderRadius: 8,
  },
  nearestName: {
    fontSize: 16,
    fontWeight: 'bold',
    color: '#333',
  },
  nearestDistance: {
    fontSize: 14,
    color: '#666',
    marginTop: 2,
  },
  nearestStatus: {
    fontSize: 14,
    fontWeight: '600',
    marginTop: 4,
  },
  filtersContainer: {
    paddingHorizontal: 15,
    marginBottom: 10,
  },
  filterButton: {
    backgroundColor: 'white',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 10,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  filterButtonActive: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  filterText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  filterTextActive: {
    color: 'white',
  },
  branchesContainer: {
    flex: 1,
    paddingHorizontal: 15,
  },
  branchCard: {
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
  branchHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    marginBottom: 10,
  },
  branchTitleContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  branchIcon: {
    fontSize: 24,
    marginRight: 10,
  },
  branchName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
  },
  branchDistance: {
    fontSize: 12,
    color: '#666',
    marginTop: 2,
  },
  statusBadge: {
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  statusText: {
    color: 'white',
    fontSize: 12,
    fontWeight: 'bold',
  },
  branchAddress: {
    fontSize: 14,
    color: '#666',
    marginBottom: 10,
    lineHeight: 20,
  },
  branchInfo: {
    marginBottom: 15,
  },
  infoText: {
    fontSize: 14,
    color: '#666',
    marginBottom: 3,
  },
  availabilityContainer: {
    marginBottom: 15,
  },
  availabilityInfo: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  availabilityText: {
    fontSize: 14,
    fontWeight: 'bold',
  },
  waitTime: {
    fontSize: 12,
    color: '#666',
  },
  capacityBar: {
    height: 6,
    backgroundColor: '#e9ecef',
    borderRadius: 3,
    marginBottom: 5,
  },
  capacityFill: {
    height: '100%',
    borderRadius: 3,
  },
  capacityText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
  },
  servicesContainer: {
    marginBottom: 15,
  },
  servicesTitle: {
    fontSize: 14,
    fontWeight: 'bold',
    marginBottom: 8,
    color: '#333',
  },
  servicesList: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  serviceTag: {
    backgroundColor: '#e3f2fd',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
  },
  serviceText: {
    fontSize: 12,
    color: '#1976d2',
    fontWeight: '500',
  },
  branchActions: {
    flexDirection: 'row',
    gap: 10,
  },
  actionButton: {
    flex: 1,
    backgroundColor: '#f8f9fa',
    paddingVertical: 10,
    borderRadius: 8,
    alignItems: 'center',
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  primaryButton: {
    backgroundColor: '#007AFF',
    borderColor: '#007AFF',
  },
  actionButtonText: {
    fontSize: 14,
    color: '#495057',
    fontWeight: '600',
  },
  primaryButtonText: {
    color: 'white',
  },
  loadingContainer: {
    padding: 40,
    alignItems: 'center',
  },
  loadingText: {
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    padding: 40,
    alignItems: 'center',
  },
  emptyText: {
    fontSize: 16,
    color: '#666',
  },
});
