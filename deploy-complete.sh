#!/bin/bash

# PressTo Complete Deployment Script
set -e

echo "🧺 Deploying PressTo - Complete Production System"

# Colors
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

ENVIRONMENT=${1:-dev}
echo -e "${YELLOW}📦 Deploying to environment: $ENVIRONMENT${NC}"

# Generate secure database password
DB_PASSWORD=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-25)
echo -e "${YELLOW}🔐 Generated secure database password${NC}"

# Deploy complete infrastructure
echo -e "${BLUE}🏗️  Deploying complete infrastructure...${NC}"
cd infrastructure

aws cloudformation deploy \
    --template-file cloudformation-complete.yaml \
    --stack-name pressto-complete-$ENVIRONMENT \
    --parameter-overrides \
        Environment=$ENVIRONMENT \
        DBPassword=$DB_PASSWORD \
    --capabilities CAPABILITY_IAM \
    --region us-east-1

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Infrastructure deployed successfully${NC}"
else
    echo -e "${RED}❌ Infrastructure deployment failed${NC}"
    exit 1
fi

# Get infrastructure outputs
echo -e "${YELLOW}📋 Getting infrastructure outputs...${NC}"
DB_ENDPOINT=$(aws cloudformation describe-stacks \
    --stack-name pressto-complete-$ENVIRONMENT \
    --query 'Stacks[0].Outputs[?OutputKey==`DatabaseEndpoint`].OutputValue' \
    --output text \
    --region us-east-1)

USER_POOL_ID=$(aws cloudformation describe-stacks \
    --stack-name pressto-complete-$ENVIRONMENT \
    --query 'Stacks[0].Outputs[?OutputKey==`UserPoolId`].OutputValue' \
    --output text \
    --region us-east-1)

USER_POOL_CLIENT_ID=$(aws cloudformation describe-stacks \
    --stack-name pressto-complete-$ENVIRONMENT \
    --query 'Stacks[0].Outputs[?OutputKey==`UserPoolClientId`].OutputValue' \
    --output text \
    --region us-east-1)

PHOTO_BUCKET=$(aws cloudformation describe-stacks \
    --stack-name pressto-complete-$ENVIRONMENT \
    --query 'Stacks[0].Outputs[?OutputKey==`PhotoBucketName`].OutputValue' \
    --output text \
    --region us-east-1)

WEBSOCKET_API_ID=$(aws cloudformation describe-stacks \
    --stack-name pressto-complete-$ENVIRONMENT \
    --query 'Stacks[0].Outputs[?OutputKey==`WebSocketAPIId`].OutputValue' \
    --output text \
    --region us-east-1)

echo -e "${GREEN}✅ Database Endpoint: $DB_ENDPOINT${NC}"
echo -e "${GREEN}✅ User Pool ID: $USER_POOL_ID${NC}"
echo -e "${GREEN}✅ Photo Bucket: $PHOTO_BUCKET${NC}"
echo -e "${GREEN}✅ WebSocket API: $WEBSOCKET_API_ID${NC}"

# Wait for RDS to be available
echo -e "${YELLOW}⏳ Waiting for database to be available...${NC}"
aws rds wait db-instance-available --db-instance-identifier pressto-db-$ENVIRONMENT --region us-east-1

# Setup database schema
echo -e "${BLUE}🗄️  Setting up database schema...${NC}"
cd ../backend

# Install PostgreSQL client if not present
if ! command -v psql &> /dev/null; then
    echo -e "${YELLOW}📦 Installing PostgreSQL client...${NC}"
    brew install postgresql
fi

# Create database and schema
echo -e "${YELLOW}📊 Creating database schema...${NC}"
PGPASSWORD=$DB_PASSWORD psql -h $DB_ENDPOINT -U pressto_admin -d postgres -c "CREATE DATABASE pressto;" || true
PGPASSWORD=$DB_PASSWORD psql -h $DB_ENDPOINT -U pressto_admin -d pressto -f schema.sql

echo -e "${GREEN}✅ Database schema created${NC}"

# Deploy backend functions
echo -e "${BLUE}🚀 Deploying backend functions...${NC}"

# Install serverless if not present
if ! command -v serverless &> /dev/null; then
    sudo npm install -g serverless
fi

npm install

# Create complete serverless config
cat > serverless-complete.yml << EOF
service: pressto-backend-complete

frameworkVersion: '^3.0.0'

provider:
  name: aws
  runtime: nodejs18.x
  region: us-east-1
  stage: \${opt:stage, 'dev'}
  environment:
    DB_HOST: $DB_ENDPOINT
    DB_NAME: pressto
    DB_USER: pressto_admin
    DB_PASSWORD: $DB_PASSWORD
    USER_POOL_ID: $USER_POOL_ID
    USER_POOL_CLIENT_ID: $USER_POOL_CLIENT_ID
    PHOTO_BUCKET: $PHOTO_BUCKET
    WEBSOCKET_API_ID: $WEBSOCKET_API_ID
    STRIPE_SECRET_KEY: \${env:STRIPE_SECRET_KEY, 'sk_test_...'}
    TWILIO_ACCOUNT_SID: \${env:TWILIO_ACCOUNT_SID, 'AC...'}
    TWILIO_AUTH_TOKEN: \${env:TWILIO_AUTH_TOKEN, '...'}
    GOOGLE_MAPS_API_KEY: \${env:GOOGLE_MAPS_API_KEY, '...'}
  vpc:
    securityGroupIds:
      - $(aws cloudformation describe-stacks --stack-name pressto-complete-$ENVIRONMENT --query 'Stacks[0].Outputs[?OutputKey==`LambdaSecurityGroupId`].OutputValue' --output text --region us-east-1 || echo 'sg-default')
    subnetIds:
      - $(aws ec2 describe-subnets --filters "Name=tag:Name,Values=*Private*" --query 'Subnets[0].SubnetId' --output text --region us-east-1 || echo 'subnet-default')
      - $(aws ec2 describe-subnets --filters "Name=tag:Name,Values=*Private*" --query 'Subnets[1].SubnetId' --output text --region us-east-1 || echo 'subnet-default')

functions:
  # Authentication
  auth:
    handler: functions/auth.handler
    events:
      - http:
          path: /auth/{action+}
          method: ANY
          cors: true

  # Orders Management
  orders:
    handler: functions/orders.handler
    events:
      - http:
          path: /orders
          method: ANY
          cors: true
          authorizer:
            type: COGNITO_USER_POOLS
            authorizerId: !Ref ApiGatewayAuthorizer
      - http:
          path: /orders/{id}
          method: ANY
          cors: true
          authorizer:
            type: COGNITO_USER_POOLS
            authorizerId: !Ref ApiGatewayAuthorizer

  # Real-time updates
  websocket:
    handler: functions/websocket.handler
    events:
      - websocket:
          route: \$connect
      - websocket:
          route: \$disconnect
      - websocket:
          route: updateStatus

  # Gamification
  gamification:
    handler: functions/gamification.handler
    events:
      - http:
          path: /gamification/{action}
          method: ANY
          cors: true
          authorizer:
            type: COGNITO_USER_POOLS
            authorizerId: !Ref ApiGatewayAuthorizer

  # Payments with Stripe
  payments:
    handler: functions/payments.handler
    events:
      - http:
          path: /payments/{action}
          method: ANY
          cors: true

  # WhatsApp Integration
  whatsapp:
    handler: functions/whatsapp.handler
    events:
      - http:
          path: /whatsapp/webhook
          method: POST
          cors: true

  # Chatbot
  chatbot:
    handler: functions/chatbot.handler
    events:
      - http:
          path: /chatbot
          method: POST
          cors: true

  # Address Geocoding
  geocoding:
    handler: functions/geocoding.handler
    events:
      - http:
          path: /geocoding
          method: POST
          cors: true

resources:
  Resources:
    ApiGatewayAuthorizer:
      Type: AWS::ApiGateway::Authorizer
      Properties:
        Name: CognitoAuthorizer
        Type: COGNITO_USER_POOLS
        IdentitySource: method.request.header.Authorization
        RestApiId: !Ref ApiGatewayRestApi
        ProviderARNs:
          - arn:aws:cognito-idp:us-east-1:\${aws:accountId}:userpool/$USER_POOL_ID

plugins:
  - serverless-offline
EOF

# Deploy serverless functions
serverless deploy --config serverless-complete.yml --stage $ENVIRONMENT

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Backend functions deployed successfully${NC}"
else
    echo -e "${RED}❌ Backend deployment failed${NC}"
    exit 1
fi

# Get API Gateway URL
API_URL=$(serverless info --config serverless-complete.yml --stage $ENVIRONMENT | grep "ServiceEndpoint:" | awk '{print $2}')
WEBSOCKET_URL="wss://\${WEBSOCKET_API_ID}.execute-api.us-east-1.amazonaws.com/$ENVIRONMENT"

echo -e "${GREEN}✅ API Gateway URL: $API_URL${NC}"
echo -e "${GREEN}✅ WebSocket URL: $WEBSOCKET_URL${NC}"

# Update frontend configuration
echo -e "${BLUE}📱 Updating frontend configuration...${NC}"
cd ../frontend

# Update API configuration
cat > src/config/api.js << EOF
export const API_CONFIG = {
  API_URL: '$API_URL',
  WEBSOCKET_URL: '$WEBSOCKET_URL',
  USER_POOL_ID: '$USER_POOL_ID',
  USER_POOL_CLIENT_ID: '$USER_POOL_CLIENT_ID',
  PHOTO_BUCKET: '$PHOTO_BUCKET',
  STRIPE_PUBLISHABLE_KEY: 'pk_test_...',
  GOOGLE_MAPS_API_KEY: 'AIza...',
  USE_MOCK_API: false
};
EOF

# Update API service to use real endpoints
sed -i.bak "s|https://your-api-gateway-url.amazonaws.com/dev|$API_URL|g" src/services/api.js
sed -i.bak "s|USE_MOCK_API = true|USE_MOCK_API = false|g" src/services/api.js
rm -f src/services/api.js.bak

echo -e "${GREEN}✅ Frontend configuration updated${NC}"

# Create test users
echo -e "${BLUE}👥 Creating test users...${NC}"

# Create test users with different roles
aws cognito-idp admin-create-user \
  --user-pool-id $USER_POOL_ID \
  --username cliente@pressto.com \
  --user-attributes Name=email,Value=cliente@pressto.com Name=custom:role,Value=cliente Name=custom:address,Value="Av. Principal 123, Santo Domingo" \
  --temporary-password TempPass123! \
  --message-action SUPPRESS \
  --region us-east-1

aws cognito-idp admin-set-user-password \
  --user-pool-id $USER_POOL_ID \
  --username cliente@pressto.com \
  --password ClientePass123! \
  --permanent \
  --region us-east-1

aws cognito-idp admin-create-user \
  --user-pool-id $USER_POOL_ID \
  --username empleado@pressto.com \
  --user-attributes Name=email,Value=empleado@pressto.com Name=custom:role,Value=empleado \
  --temporary-password TempPass123! \
  --message-action SUPPRESS \
  --region us-east-1

aws cognito-idp admin-set-user-password \
  --user-pool-id $USER_POOL_ID \
  --username empleado@pressto.com \
  --password EmpleadoPass123! \
  --permanent \
  --region us-east-1

aws cognito-idp admin-create-user \
  --user-pool-id $USER_POOL_ID \
  --username delivery@pressto.com \
  --user-attributes Name=email,Value=delivery@pressto.com Name=custom:role,Value=delivery \
  --temporary-password TempPass123! \
  --message-action SUPPRESS \
  --region us-east-1

aws cognito-idp admin-set-user-password \
  --user-pool-id $USER_POOL_ID \
  --username delivery@pressto.com \
  --password DeliveryPass123! \
  --permanent \
  --region us-east-1

aws cognito-idp admin-create-user \
  --user-pool-id $USER_POOL_ID \
  --username admin@pressto.com \
  --user-attributes Name=email,Value=admin@pressto.com Name=custom:role,Value=admin \
  --temporary-password TempPass123! \
  --message-action SUPPRESS \
  --region us-east-1

aws cognito-idp admin-set-user-password \
  --user-pool-id $USER_POOL_ID \
  --username admin@pressto.com \
  --password AdminPass123! \
  --permanent \
  --region us-east-1

echo -e "${GREEN}✅ Test users created${NC}"

# Final summary
echo -e "${GREEN}"
echo "🎉 PressTo Complete System Deployed Successfully!"
echo ""
echo "📋 Deployment Summary:"
echo "   Environment: $ENVIRONMENT"
echo "   API URL: $API_URL"
echo "   WebSocket URL: $WEBSOCKET_URL"
echo "   Database: $DB_ENDPOINT"
echo "   User Pool: $USER_POOL_ID"
echo "   Photo Bucket: $PHOTO_BUCKET"
echo ""
echo "👥 Test Users Created:"
echo "   Cliente: cliente@pressto.com / ClientePass123!"
echo "   Empleado: empleado@pressto.com / EmpleadoPass123!"
echo "   Delivery: delivery@pressto.com / DeliveryPass123!"
echo "   Admin: admin@pressto.com / AdminPass123!"
echo ""
echo "🔧 Next Steps:"
echo "   1. Set environment variables for integrations:"
echo "      export STRIPE_SECRET_KEY='sk_test_...'"
echo "      export TWILIO_ACCOUNT_SID='AC...'"
echo "      export GOOGLE_MAPS_API_KEY='AIza...'"
echo "   2. cd frontend && npm start"
echo "   3. Test real-time functionality!"
echo ""
echo "💰 Estimated Monthly Cost: ~\$28.45"
echo -e "${NC}"

# Save deployment info
cat > ../deployment-complete-info.txt << EOF
PressTo Complete Deployment Information
======================================
Environment: $ENVIRONMENT
Deployed: $(date)
API URL: $API_URL
WebSocket URL: $WEBSOCKET_URL
Database Endpoint: $DB_ENDPOINT
Database Password: $DB_PASSWORD
User Pool ID: $USER_POOL_ID
User Pool Client ID: $USER_POOL_CLIENT_ID
Photo Bucket: $PHOTO_BUCKET

Test Users:
- Cliente: cliente@pressto.com / ClientePass123!
- Empleado: empleado@pressto.com / EmpleadoPass123!
- Delivery: delivery@pressto.com / DeliveryPass123!
- Admin: admin@pressto.com / AdminPass123!

Integration Environment Variables Needed:
- STRIPE_SECRET_KEY=sk_test_...
- TWILIO_ACCOUNT_SID=AC...
- TWILIO_AUTH_TOKEN=...
- GOOGLE_MAPS_API_KEY=AIza...

Features Deployed:
✅ PostgreSQL Database with full schema
✅ Real-time WebSocket updates
✅ Cognito authentication with roles
✅ S3 photo storage with AI processing
✅ Complete Lambda backend
✅ Stripe payments integration
✅ WhatsApp messaging (Twilio)
✅ Google Maps geocoding
✅ Chatbot functionality
✅ Push notifications
EOF

echo -e "${YELLOW}💾 Complete deployment info saved to deployment-complete-info.txt${NC}"
