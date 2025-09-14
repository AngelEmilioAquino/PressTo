# PressTo - Arquitectura del Sistema

## Visión General

PressTo es una aplicación móvil completa para lavandería inteligente que integra múltiples roles, automatización, seguimiento en tiempo real, gamificación y pagos locales.

## Arquitectura Técnica

### Backend (AWS Serverless)
```
┌─────────────────┐    ┌──────────────────┐    ┌─────────────────┐
│   React Native  │────│   API Gateway    │────│   AWS Lambda    │
│   Mobile App    │    │                  │    │   Functions     │
└─────────────────┘    └──────────────────┘    └─────────────────┘
                                                         │
                       ┌──────────────────┐             │
                       │   AWS Cognito    │─────────────┤
                       │  Authentication  │             │
                       └──────────────────┘             │
                                                         │
                       ┌──────────────────┐             │
                       │   PostgreSQL     │─────────────┤
                       │   (RDS)          │             │
                       └──────────────────┘             │
                                                         │
                       ┌──────────────────┐             │
                       │      AWS S3      │─────────────┘
                       │   Photo Storage  │
                       └──────────────────┘
```

### Componentes Principales

#### 1. Autenticación (AWS Cognito)
- **User Pool**: Gestión de usuarios multi-rol
- **Roles**: Cliente, Empleado, Delivery, Admin
- **Atributos personalizados**: role, phone_number
- **Flujos**: Registro, login, recuperación de contraseña

#### 2. Base de Datos (PostgreSQL en RDS)
```sql
-- Tablas principales
users                 -- Usuarios del sistema
orders                -- Pedidos de lavandería  
order_items           -- Items individuales por pedido
order_status_history  -- Historial de cambios de estado
rewards               -- Sistema de recompensas
point_transactions    -- Transacciones de puntos
user_coupons          -- Cupones generados
digital_queue         -- Fila digital
machines              -- Estado de máquinas
notifications         -- Sistema de notificaciones
```

#### 3. API Functions (AWS Lambda)

**auth.js**
- `POST /auth/register` - Registro de usuarios
- `POST /auth/login` - Autenticación
- `GET /auth/profile` - Perfil de usuario

**orders.js**
- `POST /orders` - Crear pedido con QR
- `GET /orders` - Listar pedidos del usuario
- `GET /orders/{id}` - Detalle de pedido
- `PUT /orders/{id}` - Actualizar estado

**gamification.js**
- `GET /gamification/points` - Puntos del usuario
- `GET /gamification/rewards` - Recompensas disponibles
- `GET /gamification/leaderboard` - Ranking de usuarios
- `POST /gamification/redeem` - Canjear recompensa

#### 4. Almacenamiento (AWS S3)
- **Fotos antes/después**: Detección de manchas con IA
- **QR Codes**: Códigos únicos por pedido
- **Documentos**: Facturas digitales

### Frontend (React Native + Expo)

#### Estructura de Navegación
```
App
├── Auth Stack (No autenticado)
│   ├── LoginScreen
│   └── RegisterScreen
└── Main Stack (Autenticado)
    ├── Cliente Tabs
    │   ├── HomeScreen
    │   ├── OrderTrackingScreen
    │   ├── GamificationScreen
    │   └── ProfileScreen
    ├── Empleado Tabs
    │   ├── HomeScreen
    │   └── ProfileScreen
    ├── Delivery Tabs
    │   ├── HomeScreen
    │   └── ProfileScreen
    └── Admin Tabs
        ├── HomeScreen
        └── ProfileScreen
```

#### Estado Global (Zustand)
- **authStore**: Autenticación y usuario actual
- **orderStore**: Gestión de pedidos
- **gamificationStore**: Puntos y recompensas

## Flujos de Usuario

### 1. Cliente
1. **Registro/Login** → AWS Cognito
2. **Crear Pedido** → Foto/Manual → Genera QR → Almacena en DB
3. **Seguimiento** → Timeline en tiempo real
4. **Notificaciones** → Push + WhatsApp automático
5. **Gamificación** → Puntos por pedidos → Recompensas

### 2. Empleado
1. **Login** → Dashboard de pedidos activos
2. **Cambiar Estado** → Actualiza DB → Dispara notificaciones
3. **Subir Fotos** → S3 → Actualiza historial
4. **Validar Entrega** → Escaneo QR → Completa pedido

### 3. Delivery
1. **Login** → Lista de entregas asignadas
2. **Optimización de Rutas** → Google Maps API
3. **Tracking en Tiempo Real** → Ubicación + ETA
4. **Confirmación** → Escaneo QR en puerta

### 4. Admin
1. **Dashboard** → Analytics y métricas
2. **Gestión** → Usuarios, pedidos, promociones
3. **Control de Máquinas** → Estado y disponibilidad
4. **Aprobaciones** → Tratamientos especiales

## Automatización Inteligente

### Triggers Automáticos
```javascript
// Cambio de estado → Notificaciones automáticas
updateOrderStatus() → {
  updateDatabase()
  sendPushNotification()
  sendWhatsAppMessage()
  awardPoints()
  checkLevelUp()
}
```

### Sistema de Gamificación
- **Puntos por Acción**:
  - Crear pedido: +10 puntos
  - Completar pedido: +50 puntos
  - Retos semanales: +100 puntos
- **Niveles**: Bronce → Plata → Oro → VIP
- **Recompensas**: Descuentos automáticos por puntos

### Chatbot AI (Amazon Lex)
- **Consultas**: Estado de pedidos, puntos, historial
- **Integración**: WhatsApp Business API
- **Respuestas**: Datos en tiempo real desde PostgreSQL

## Integraciones Externas

### Pagos Locales (República Dominicana)
- **CardNet**: Procesador local principal
- **Azul**: Procesador alternativo
- **Stripe**: Respaldo internacional

### Mensajería
- **WhatsApp Business API**: Twilio/360Dialog
- **Push Notifications**: AWS SNS
- **SMS**: AWS SNS

### Mapas y Ubicación
- **Google Maps API**: Rutas optimizadas
- **AWS Location Service**: Alternativa
- **Geolocalización**: Tracking de delivery

## Seguridad

### Autenticación
- **JWT Tokens**: AWS Cognito
- **Roles y Permisos**: Basado en atributos
- **API Gateway**: Autorización por endpoint

### Datos
- **Encriptación**: En tránsito y reposo
- **VPC**: Red privada para RDS
- **Security Groups**: Acceso restringido
- **IAM Roles**: Permisos mínimos necesarios

## Escalabilidad

### Serverless Architecture
- **Auto-scaling**: Lambda functions
- **Pay-per-use**: Solo pagas por uso real
- **Global**: CloudFront para CDN

### Base de Datos
- **RDS**: Auto-scaling de storage
- **Read Replicas**: Para consultas pesadas
- **Connection Pooling**: Optimización de conexiones

## Monitoreo

### AWS CloudWatch
- **Logs**: Todas las funciones Lambda
- **Métricas**: Performance y errores
- **Alertas**: Notificaciones automáticas

### Analytics
- **Usuarios activos**: Métricas de engagement
- **Pedidos**: Volumen y tendencias
- **Revenue**: Ingresos y conversión
