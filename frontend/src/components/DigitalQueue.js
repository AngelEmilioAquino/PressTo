import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, TouchableOpacity, Alert } from 'react-native';
import { useAuthStore } from '../store/authStore';

export default function DigitalQueue() {
  const { user } = useAuthStore();
  const [queueData, setQueueData] = useState(null);
  const [timeRemaining, setTimeRemaining] = useState(0);
  const [isInQueue, setIsInQueue] = useState(false);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadQueueStatus();
    const interval = setInterval(loadQueueStatus, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (timeRemaining > 0) {
      const timer = setTimeout(() => {
        setTimeRemaining(prev => prev - 1);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [timeRemaining]);

  const loadQueueStatus = async () => {
    if (loading) return;
    
    try {
      setLoading(true);
      const response = await fetch('https://fq507jfprh.execute-api.us-east-1.amazonaws.com/dev/queue');
      const data = await response.json();
      
      if (data.success && data.queue && Array.isArray(data.queue)) {
        const userInQueue = data.queue.find(item => item.user_id === user?.id);
        
        if (userInQueue) {
          setQueueData({
            position: userInQueue.position,
            totalInQueue: data.totalInQueue,
            estimatedWaitTime: userInQueue.estimatedWaitTime,
            status: 'waiting'
          });
          setTimeRemaining(userInQueue.estimatedWaitTime * 60);
          setIsInQueue(true);
        } else {
          setIsInQueue(false);
          setQueueData(null);
        }
      } else {
        setIsInQueue(false);
        setQueueData(null);
      }
    } catch (error) {
      // Silently handle errors - don't show to user
      setIsInQueue(false);
      setQueueData(null);
    } finally {
      setLoading(false);
    }
  };

  const joinQueue = async () => {
    if (loading) return;
    
    try {
      setLoading(true);
      const response = await fetch('https://fq507jfprh.execute-api.us-east-1.amazonaws.com/dev/queue', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          user_id: user?.id || '1',
          user_name: user?.full_name || user?.email || 'Usuario'
        })
      });
      
      const data = await response.json();
      
      if (data.success) {
        Alert.alert('Éxito', data.message);
        await loadQueueStatus();
      } else {
        Alert.alert('Info', data.message);
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo unir a la fila');
    } finally {
      setLoading(false);
    }
  };

  const leaveQueue = async () => {
    if (loading) return;
    
    try {
      setLoading(true);
      const response = await fetch('https://fq507jfprh.execute-api.us-east-1.amazonaws.com/dev/queue', {
        method: 'DELETE',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ user_id: user?.id || '1' })
      });
      
      const data = await response.json();
      
      if (data.success) {
        setIsInQueue(false);
        setQueueData(null);
        setTimeRemaining(0);
        Alert.alert('Éxito', data.message);
      }
    } catch (error) {
      Alert.alert('Error', 'No se pudo salir de la fila');
    } finally {
      setLoading(false);
    }
  };

  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const getQueueStatus = () => {
    if (!queueData) return 'normal';
    if (queueData.position <= 3) return 'next';
    if (timeRemaining < 300) return 'urgent';
    return 'normal';
  };

  if (!isInQueue || !queueData) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>🏪 Fila Digital</Text>
        <Text style={styles.description}>
          Únete a la fila digital para evitar esperas
        </Text>
        <TouchableOpacity 
          style={[styles.joinButton, loading && styles.disabledButton]} 
          onPress={joinQueue}
          disabled={loading}
        >
          <Text style={styles.joinButtonText}>
            {loading ? 'Uniéndose...' : 'Unirse a la Fila'}
          </Text>
        </TouchableOpacity>
      </View>
    );
  }

  const status = getQueueStatus();

  return (
    <View style={[styles.container, styles[`${status}Container`]]}>
      <Text style={styles.title}>🏪 Fila Digital</Text>
      
      <View style={styles.positionContainer}>
        <Text style={styles.positionNumber}>{queueData.position}</Text>
        <Text style={styles.positionLabel}>Tu posición</Text>
      </View>

      <View style={styles.infoRow}>
        <View style={styles.infoItem}>
          <Text style={styles.infoNumber}>{queueData.totalInQueue}</Text>
          <Text style={styles.infoLabel}>Total en fila</Text>
        </View>
        <View style={styles.infoItem}>
          <Text style={styles.infoNumber}>{Math.max(0, queueData.position - 1)}</Text>
          <Text style={styles.infoLabel}>Delante de ti</Text>
        </View>
      </View>

      <View style={styles.timerContainer}>
        <Text style={styles.timerLabel}>Tiempo estimado:</Text>
        <Text style={[styles.timer, styles[`${status}Timer`]]}>
          {formatTime(timeRemaining)}
        </Text>
      </View>

      {status === 'next' && (
        <Text style={styles.nextAlert}>🔔 ¡Prepárate! Eres el siguiente</Text>
      )}

      {status === 'urgent' && (
        <Text style={styles.urgentAlert}>⚠️ ¡Apúrate! Quedan pocos minutos</Text>
      )}

      <TouchableOpacity 
        style={[styles.leaveButton, loading && styles.disabledButton]} 
        onPress={leaveQueue}
        disabled={loading}
      >
        <Text style={styles.leaveButtonText}>
          {loading ? 'Saliendo...' : 'Salir de la Fila'}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: 'white',
    borderRadius: 15,
    padding: 20,
    margin: 10,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  normalContainer: {
    borderLeftWidth: 4,
    borderLeftColor: '#007AFF',
  },
  nextContainer: {
    borderLeftWidth: 4,
    borderLeftColor: '#34C759',
    backgroundColor: '#F0FFF4',
  },
  urgentContainer: {
    borderLeftWidth: 4,
    borderLeftColor: '#FF3B30',
    backgroundColor: '#FFF5F5',
  },
  title: {
    fontSize: 18,
    fontWeight: 'bold',
    textAlign: 'center',
    marginBottom: 15,
    color: '#333',
  },
  description: {
    fontSize: 14,
    color: '#666',
    textAlign: 'center',
    marginBottom: 15,
  },
  positionContainer: {
    alignItems: 'center',
    marginBottom: 20,
  },
  positionNumber: {
    fontSize: 48,
    fontWeight: 'bold',
    color: '#007AFF',
  },
  positionLabel: {
    fontSize: 14,
    color: '#666',
  },
  infoRow: {
    flexDirection: 'row',
    justifyContent: 'space-around',
    marginBottom: 20,
  },
  infoItem: {
    alignItems: 'center',
  },
  infoNumber: {
    fontSize: 24,
    fontWeight: 'bold',
    color: '#333',
  },
  infoLabel: {
    fontSize: 12,
    color: '#666',
  },
  timerContainer: {
    alignItems: 'center',
    marginBottom: 15,
  },
  timerLabel: {
    fontSize: 14,
    color: '#666',
    marginBottom: 5,
  },
  timer: {
    fontSize: 32,
    fontWeight: 'bold',
  },
  normalTimer: {
    color: '#007AFF',
  },
  nextTimer: {
    color: '#34C759',
  },
  urgentTimer: {
    color: '#FF3B30',
  },
  nextAlert: {
    fontSize: 14,
    color: '#34C759',
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 10,
  },
  urgentAlert: {
    fontSize: 14,
    color: '#FF3B30',
    textAlign: 'center',
    fontWeight: 'bold',
    marginBottom: 10,
  },
  joinButton: {
    backgroundColor: '#007AFF',
    padding: 15,
    borderRadius: 10,
    alignItems: 'center',
  },
  joinButtonText: {
    color: 'white',
    fontSize: 16,
    fontWeight: 'bold',
  },
  leaveButton: {
    backgroundColor: '#FF3B30',
    padding: 12,
    borderRadius: 8,
    alignItems: 'center',
  },
  leaveButtonText: {
    color: 'white',
    fontSize: 14,
    fontWeight: 'bold',
  },
  disabledButton: {
    opacity: 0.6,
  },
});
