# PressTo - Guía de Pruebas

## Prueba Rápida de la App (Sin Backend)

### 1. Ejecutar la aplicación móvil
```bash
cd /Users/user/PressTo
./test-app.sh
```

### 2. Probar en dispositivo
1. Instala **Expo Go** en tu móvil
2. Escanea el QR code que aparece en terminal
3. La app se cargará en tu dispositivo

### 3. Funcionalidades a probar (Frontend Only)

#### Pantalla de Login
- ✅ Interfaz completa
- ✅ Validación de campos
- ✅ Navegación a registro
- ❌ Login real (requiere backend)

#### Pantalla de Registro  
- ✅ Formulario completo
- ✅ Validación de contraseñas
- ✅ Navegación
- ❌ Registro real (requiere backend)

#### Navegación por Roles
- ✅ Tabs diferentes por rol
- ✅ Pantallas específicas
- ✅ Iconografía y colores

## Prueba Completa (Con Backend)

### 1. Configurar AWS
```bash
aws configure
# Proporcionar credenciales AWS
```

### 2. Desplegar Backend
```bash
cd /Users/user/PressTo
./deploy.sh dev
```

### 3. Crear usuarios de prueba
```bash
# Después del despliegue, usar los comandos AWS CLI
# que aparecen en deployment-info.txt
```

### 4. Probar funcionalidades completas

#### Cliente
- ✅ Login/Registro
- ✅ Dashboard con estadísticas
- ✅ Crear pedidos (básico)
- ✅ Seguimiento de pedidos
- ✅ Sistema de gamificación
- ✅ Puntos y recompensas

#### Empleado
- ✅ Dashboard de pedidos activos
- ✅ Cambio de estados
- ✅ Gestión de procesos

#### Delivery
- ✅ Lista de entregas
- ✅ Asignación de pedidos
- ✅ Completar entregas

#### Admin
- ✅ Dashboard administrativo
- ✅ Estadísticas generales
- ✅ Gestión de pedidos
- ✅ Clientes VIP

## Integraciones Pendientes

### WhatsApp Business API
```javascript
// Configurar en backend/functions/whatsapp.js
const WHATSAPP_TOKEN = 'tu_token_aqui';
const WHATSAPP_PHONE_ID = 'tu_phone_id_aqui';
```

### Pagos Locales (RD)
```javascript
// Configurar CardNet/Azul
const CARDNET_CONFIG = {
  merchantId: 'tu_merchant_id',
  apiKey: 'tu_api_key'
};
```

### Google Maps
```javascript
// Configurar en frontend
const GOOGLE_MAPS_API_KEY = 'tu_google_maps_key';
```

### Cámara y QR
```javascript
// Ya configurado, solo necesita permisos
import { Camera } from 'expo-camera';
import { BarCodeScanner } from 'expo-barcode-scanner';
```

## Casos de Prueba

### Flujo Cliente Completo
1. **Registro** → Crear cuenta nueva
2. **Login** → Iniciar sesión
3. **Crear Pedido** → Subir foto o manual
4. **Seguimiento** → Ver timeline de estados
5. **Puntos** → Verificar acumulación
6. **Recompensas** → Canjear cupones

### Flujo Empleado
1. **Login** → Acceso con rol empleado
2. **Ver Pedidos** → Lista de pedidos activos
3. **Cambiar Estado** → Actualizar proceso
4. **Subir Foto** → Documentar proceso

### Flujo Delivery
1. **Login** → Acceso con rol delivery
2. **Tomar Entrega** → Asignar pedido
3. **Ver Ruta** → Navegación (mock)
4. **Completar** → Marcar como entregado

### Flujo Admin
1. **Login** → Acceso administrativo
2. **Dashboard** → Ver métricas
3. **Aprobar Pedidos** → Gestión manual
4. **Ver Clientes VIP** → Rankings

## Métricas de Performance

### Frontend
- ✅ Carga inicial < 3 segundos
- ✅ Navegación fluida
- ✅ Responsive design
- ✅ Manejo de errores

### Backend (Cuando esté desplegado)
- ✅ APIs < 500ms respuesta
- ✅ Base de datos optimizada
- ✅ Notificaciones automáticas
- ✅ Escalabilidad serverless

## Debugging

### Frontend Issues
```bash
# Limpiar cache
cd frontend
npm start -- --clear

# Ver logs detallados
npx react-native log-android  # Android
npx react-native log-ios      # iOS
```

### Backend Issues
```bash
# Ver logs de Lambda
aws logs tail /aws/lambda/pressto-backend-dev-orders --follow

# Ver métricas
aws cloudwatch get-metric-statistics --namespace AWS/Lambda
```

## Próximos Tests

### Integración Completa
- [ ] WhatsApp chatbot
- [ ] Pagos reales
- [ ] Notificaciones push
- [ ] Geolocalización
- [ ] Cámara y QR scanner

### Performance
- [ ] Load testing
- [ ] Stress testing
- [ ] Security testing
- [ ] Accessibility testing

### User Experience
- [ ] Usability testing
- [ ] A/B testing
- [ ] Analytics integration
- [ ] Crash reporting
