import React, { useState, useEffect } from 'react';
import { View, Text, StyleSheet, FlatList, TouchableOpacity, Alert } from 'react-native';
import { authService } from '../services/api';

export default function UserManagementScreen({ navigation }) {
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    loadUsers();
  }, []);

  const loadUsers = async () => {
    setLoading(true);
    try {
      const response = await authService.getAllUsers();
      setUsers(response.data.users || []);
    } catch (error) {
      console.error('Error loading users:', error);
      Alert.alert('Error', 'No se pudieron cargar los usuarios');
    } finally {
      setLoading(false);
    }
  };

  const changeUserRole = async (userId, currentRole) => {
    const roles = ['cliente', 'empleado', 'admin'];
    const roleNames = { cliente: 'Cliente', empleado: 'Empleado', admin: 'Administrador' };
    
    Alert.alert(
      'Cambiar Rol',
      'Selecciona el nuevo rol:',
      roles.map(role => ({
        text: roleNames[role] + (role === currentRole ? ' (actual)' : ''),
        onPress: () => updateRole(userId, role),
        style: role === currentRole ? 'cancel' : 'default'
      }))
    );
  };

  const updateRole = async (userId, newRole) => {
    try {
      await authService.updateUserRole(userId, newRole);
      Alert.alert('Éxito', 'Rol actualizado correctamente');
      loadUsers();
    } catch (error) {
      Alert.alert('Error', 'No se pudo actualizar el rol');
    }
  };

  const renderUser = ({ item }) => (
    <View style={styles.userCard}>
      <View style={styles.userInfo}>
        <Text style={styles.userName}>{item.full_name}</Text>
        <Text style={styles.userEmail}>{item.email}</Text>
        <Text style={styles.userRole}>Rol: {item.role}</Text>
      </View>
      <TouchableOpacity 
        style={styles.changeButton}
        onPress={() => changeUserRole(item.id, item.role)}
      >
        <Text style={styles.changeButtonText}>Cambiar Rol</Text>
      </TouchableOpacity>
    </View>
  );

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Text style={styles.backButton}>← Volver</Text>
        </TouchableOpacity>
        <Text style={styles.title}>Gestión de Usuarios</Text>
      </View>

      <FlatList
        data={users}
        renderItem={renderUser}
        keyExtractor={(item) => item.id}
        refreshing={loading}
        onRefresh={loadUsers}
        contentContainerStyle={styles.list}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    padding: 20,
    paddingTop: 60,
    backgroundColor: '#007AFF',
  },
  backButton: { color: 'white', fontSize: 16, marginRight: 20 },
  title: { fontSize: 20, fontWeight: 'bold', color: 'white' },
  list: { padding: 20 },
  userCard: {
    backgroundColor: 'white',
    padding: 15,
    borderRadius: 10,
    marginBottom: 10,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  userInfo: { flex: 1 },
  userName: { fontSize: 16, fontWeight: 'bold', color: '#333' },
  userEmail: { fontSize: 14, color: '#666', marginTop: 2 },
  userRole: { fontSize: 14, color: '#007AFF', marginTop: 2, fontWeight: '600' },
  changeButton: {
    backgroundColor: '#28a745',
    paddingHorizontal: 15,
    paddingVertical: 8,
    borderRadius: 8,
  },
  changeButtonText: { color: 'white', fontSize: 14, fontWeight: '600' },
});
