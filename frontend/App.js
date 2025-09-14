import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createStackNavigator } from '@react-navigation/stack';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';

// Screens
import LoginScreen from './src/screens/LoginScreen';
import RegisterScreen from './src/screens/RegisterScreen';
import ClientDashboard from './src/screens/ClientDashboard';
import CreateOrderScreen from './src/screens/CreateOrderScreen';
import FlexibleOrderScreen from './src/screens/FlexibleOrderScreen';
import SimpleOrderScreen from './src/screens/SimpleOrderScreen';
import CameraScreen from './src/screens/CameraScreen';
import BranchesScreen from './src/screens/BranchesScreen';
import OrderDetailScreen from './src/screens/OrderDetailScreen';
import OrderSuccessScreen from './src/screens/OrderSuccessScreen';
import OrdersListScreen from './src/screens/OrdersListScreen';
import QRScannerScreen from './src/screens/QRScannerScreen';
import RewardsScreen from './src/screens/RewardsScreen';
import EmployeeDashboard from './src/screens/EmployeeDashboard';
import DeliveryDashboard from './src/screens/DeliveryDashboard';
import AdminDashboard from './src/screens/AdminDashboard';

const Stack = createStackNavigator();

export default function App() {
  return (
    <SafeAreaProvider>
      <NavigationContainer>
        <StatusBar style="auto" />
        <Stack.Navigator 
          initialRouteName="Login"
          screenOptions={{
            headerShown: false,
            gestureEnabled: true,
          }}
        >
          <Stack.Screen name="Login" component={LoginScreen} />
          <Stack.Screen 
            name="Register" 
            component={RegisterScreen}
            options={{ 
              headerShown: true, 
              title: 'Registro',
              headerBackTitleVisible: false 
            }}
          />
          
          {/* Client Screens */}
          <Stack.Screen name="ClientDashboard" component={ClientDashboard} />
          <Stack.Screen 
            name="CreateOrder" 
            component={CreateOrderScreen}
            options={{ 
              headerShown: true, 
              title: 'Crear Pedido',
              headerBackTitleVisible: false 
            }}
          />
          <Stack.Screen 
            name="Camera" 
            component={CameraScreen}
            options={{ 
              headerShown: false,
              presentation: 'fullScreenModal'
            }}
          />
          <Stack.Screen 
            name="Branches" 
            component={BranchesScreen}
            options={{ 
              headerShown: false
            }}
          />
          <Stack.Screen 
            name="FlexibleOrder" 
            component={FlexibleOrderScreen}
            options={{ 
              headerShown: false
            }}
          />
          <Stack.Screen 
            name="SimpleOrder" 
            component={SimpleOrderScreen}
            options={{ 
              headerShown: false
            }}
          />
          <Stack.Screen 
            name="OrderDetail" 
            component={OrderDetailScreen}
            options={{ 
              headerShown: true, 
              title: 'Detalle del Pedido',
              headerBackTitleVisible: false 
            }}
          />
          <Stack.Screen 
            name="OrderSuccess" 
            component={OrderSuccessScreen}
            options={{ 
              headerShown: false
            }}
          />
          <Stack.Screen 
            name="OrdersList" 
            component={OrdersListScreen}
            options={{ 
              headerShown: true, 
              title: 'Mis Pedidos',
              headerBackTitleVisible: false 
            }}
          />
          <Stack.Screen 
            name="QRScanner" 
            component={QRScannerScreen}
            options={{ 
              headerShown: true, 
              title: 'Escanear QR',
              headerBackTitleVisible: false 
            }}
          />
          <Stack.Screen 
            name="Rewards" 
            component={RewardsScreen}
            options={{ 
              headerShown: true, 
              title: 'Recompensas',
              headerBackTitleVisible: false 
            }}
          />
          
          {/* Employee Screens */}
          <Stack.Screen name="EmployeeDashboard" component={EmployeeDashboard} />
          
          {/* Delivery Screens */}
          <Stack.Screen name="DeliveryDashboard" component={DeliveryDashboard} />
          
          {/* Admin Screens */}
          <Stack.Screen name="AdminDashboard" component={AdminDashboard} />
        </Stack.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}
