import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { gamificationService } from '../services/api';

export default function RewardsScreen() {
  const [rewards, setRewards] = useState([]);
  const [userPoints, setUserPoints] = useState(0);

  useEffect(() => {
    loadRewards();
  }, []);

  const loadRewards = async () => {
    try {
      const response = await gamificationService.getRewards();
      setRewards(response.data.rewards || []);
      setUserPoints(response.data.userPoints || 0);
    } catch (error) {
      console.error('Error loading rewards:', error);
    }
  };

  const redeemReward = async (rewardId) => {
    try {
      await gamificationService.redeemReward(rewardId);
      Alert.alert('Éxito', 'Recompensa canjeada exitosamente');
      loadRewards();
    } catch (error) {
      Alert.alert('Error', 'No se pudo canjear la recompensa');
    }
  };

  const renderReward = ({ item }) => (
    <View style={styles.rewardCard}>
      <Text style={styles.rewardName}>{item.name}</Text>
      <Text style={styles.rewardDescription}>{item.description}</Text>
      <Text style={styles.rewardPoints}>{item.points_required} puntos</Text>
      <TouchableOpacity
        style={[styles.redeemButton, !item.can_redeem && styles.disabledButton]}
        onPress={() => redeemReward(item.id)}
        disabled={!item.can_redeem}
      >
        <Text style={styles.redeemButtonText}>
          {item.can_redeem ? 'Canjear' : 'Puntos Insuficientes'}
        </Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.pointsText}>Mis Puntos: {userPoints}</Text>
      </View>
      <FlatList
        data={rewards}
        renderItem={renderReward}
        keyExtractor={(item) => item.id}
        contentContainerStyle={styles.listContainer}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: { padding: 20, backgroundColor: '#007AFF', alignItems: 'center' },
  pointsText: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  listContainer: { padding: 20 },
  rewardCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  rewardName: { fontSize: 16, fontWeight: 'bold', marginBottom: 5 },
  rewardDescription: { fontSize: 14, color: '#666', marginBottom: 10 },
  rewardPoints: { fontSize: 14, fontWeight: 'bold', color: '#007AFF', marginBottom: 10 },
  redeemButton: { backgroundColor: '#28a745', padding: 10, borderRadius: 5, alignItems: 'center' },
  disabledButton: { backgroundColor: '#ccc' },
  redeemButtonText: { color: 'white', fontWeight: 'bold' },
});
