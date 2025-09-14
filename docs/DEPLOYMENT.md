# PressTo - Guía de Despliegue

## Prerrequisitos

### 1. Herramientas Necesarias
- **AWS CLI** ✅ (Ya instalado)
- **Node.js** ✅ (v22.14.0)
- **npm** ✅ (v9.9.4)
- **Expo CLI** ✅ (Ya instalado)
- **PostgreSQL Client** (para setup de DB)

### 2. Credenciales AWS
Necesitas una cuenta AWS con permisos para:
- CloudFormation
- Lambda
- API Gateway
- RDS
- S3
- Cognito
- SNS

## Pasos de Despliegue

### 1. Configurar AWS CLI
```bash
aws configure
```
Proporciona:
- AWS Access Key ID
- AWS Secret Access Key
- Default region: `us-east-1`
- Default output format: `json`

### 2. Ejecutar Script de Despliegue
```bash
cd /Users/user/PressTo
./deploy.sh dev
```

El script automáticamente:
1. ✅ Despliega infraestructura (CloudFormation)
2. ✅ Crea base de datos PostgreSQL
3. ✅ Ejecuta schema SQL
4. ✅ Despliega funciones Lambda
5. ✅ Configura API Gateway
6. ✅ Actualiza configuración del frontend

### 3. Verificar Despliegue
Después del despliegue exitoso, verás:
```
🎉 PressTo deployment completed successfully!

📋 Deployment Summary:
   Environment: dev
   API URL: https://xxxxxxxxxx.execute-api.us-east-1.amazonaws.com/dev
   User Pool ID: us-east-1_xxxxxxxxx
   Database: pressto-db-dev.xxxxxxxxxx.us-east-1.rds.amazonaws.com
```

## Configuración Post-Despliegue

### 1. Crear Usuarios de Prueba
```bash
# Cliente
aws cognito-idp admin-create-user \
  --user-pool-id us-east-1_xxxxxxxxx \
  --username cliente@pressto.com \
  --user-attributes Name=email,Value=cliente@pressto.com Name=custom:role,Value=cliente \
  --temporary-password TempPass123! \
  --message-action SUPPRESS

# Empleado
aws cognito-idp admin-create-user \
  --user-pool-id us-east-1_xxxxxxxxx \
  --username empleado@pressto.com \
  --user-attributes Name=email,Value=empleado@pressto.com Name=custom:role,Value=empleado \
  --temporary-password TempPass123! \
  --message-action SUPPRESS

# Delivery
aws cognito-idp admin-create-user \
  --user-pool-id us-east-1_xxxxxxxxx \
  --username delivery@pressto.com \
  --user-attributes Name=email,Value=delivery@pressto.com Name=custom:role,Value=delivery \
  --temporary-password TempPass123! \
  --message-action SUPPRESS

# Admin
aws cognito-idp admin-create-user \
  --user-pool-id us-east-1_xxxxxxxxx \
  --username admin@pressto.com \
  --user-attributes Name=email,Value=admin@pressto.com Name=custom:role,Value=admin \
  --temporary-password TempPass123! \
  --message-action SUPPRESS
```

### 2. Configurar Contraseñas Permanentes
```bash
# Para cada usuario
aws cognito-idp admin-set-user-password \
  --user-pool-id us-east-1_xxxxxxxxx \
  --username cliente@pressto.com \
  --password ClientePass123! \
  --permanent
```

## Ejecutar la Aplicación

### 1. Iniciar Frontend
```bash
cd frontend
npm start
```

### 2. Usar Expo Go
1. Instala **Expo Go** en tu móvil
2. Escanea el QR code que aparece en terminal
3. La app se cargará en tu dispositivo

### 3. Probar Funcionalidades
- **Login**: Usa los usuarios creados
- **Crear Pedido**: Funcionalidad básica
- **Seguimiento**: Timeline de estados
- **Gamificación**: Sistema de puntos

## Configuraciones Adicionales

### 1. WhatsApp Business API
```javascript
// En backend/functions/whatsapp.js
const WHATSAPP_TOKEN = 'tu_token_de_whatsapp';
const WHATSAPP_PHONE_ID = 'tu_phone_number_id';
```

### 2. Pagos Locales
```javascript
// Configurar CardNet/Azul
const CARDNET_MERCHANT_ID = 'tu_merchant_id';
const AZUL_MERCHANT_ID = 'tu_azul_merchant_id';
```

### 3. Google Maps API
```javascript
// En frontend
const GOOGLE_MAPS_API_KEY = 'tu_google_maps_key';
```

## Monitoreo y Logs

### 1. CloudWatch Logs
```bash
# Ver logs de función específica
aws logs describe-log-groups --log-group-name-prefix "/aws/lambda/pressto"

# Ver logs en tiempo real
aws logs tail /aws/lambda/pressto-backend-dev-orders --follow
```

### 2. Métricas
- **API Gateway**: Requests, latencia, errores
- **Lambda**: Invocaciones, duración, errores
- **RDS**: Conexiones, CPU, memoria

## Troubleshooting

### Errores Comunes

#### 1. "Stack already exists"
```bash
# Actualizar stack existente
aws cloudformation update-stack \
  --stack-name pressto-infrastructure-dev \
  --template-body file://infrastructure/cloudformation.yaml
```

#### 2. "Database connection failed"
- Verificar Security Groups
- Confirmar credenciales de DB
- Revisar VPC configuration

#### 3. "Cognito user creation failed"
- Verificar User Pool ID
- Confirmar permisos IAM
- Revisar formato de atributos

### Comandos Útiles

```bash
# Ver stacks de CloudFormation
aws cloudformation list-stacks --stack-status-filter CREATE_COMPLETE UPDATE_COMPLETE

# Ver funciones Lambda
aws lambda list-functions --query 'Functions[?starts_with(FunctionName, `pressto`)].FunctionName'

# Ver User Pools de Cognito
aws cognito-idp list-user-pools --max-items 10

# Ver buckets S3
aws s3 ls | grep pressto
```

## Limpieza (Cleanup)

### Para eliminar todo el proyecto:
```bash
# Eliminar stack de Serverless
cd backend
serverless remove --stage dev

# Eliminar stack de CloudFormation
aws cloudformation delete-stack --stack-name pressto-infrastructure-dev

# Vaciar y eliminar bucket S3 (si es necesario)
aws s3 rm s3://pressto-photos-dev-ACCOUNT_ID --recursive
aws s3 rb s3://pressto-photos-dev-ACCOUNT_ID
```

## Costos Estimados (Desarrollo)

### AWS Free Tier Incluye:
- **Lambda**: 1M requests/mes gratis
- **API Gateway**: 1M requests/mes gratis
- **RDS**: 750 horas/mes db.t3.micro gratis
- **S3**: 5GB storage gratis
- **Cognito**: 50,000 MAU gratis

### Costos Adicionales:
- **RDS**: ~$15/mes después del free tier
- **S3**: ~$0.023/GB/mes
- **Data Transfer**: ~$0.09/GB

**Total estimado**: $0-20/mes para desarrollo

## Próximos Pasos

1. **Configurar CI/CD**: GitHub Actions para deploy automático
2. **Implementar Tests**: Unit tests para Lambda functions
3. **Configurar Staging**: Ambiente de pruebas
4. **Optimizar Performance**: Caching y optimizaciones
5. **Implementar Monitoring**: Alertas y dashboards
