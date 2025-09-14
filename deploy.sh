#!/bin/bash

# PressTo Deployment Script
set -e

echo "🧺 Deploying PressTo - Lavandería Inteligente"

# Colors for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

# Check if AWS CLI is configured
if ! aws sts get-caller-identity > /dev/null 2>&1; then
    echo -e "${RED}❌ AWS CLI not configured. Please run 'aws configure' first.${NC}"
    exit 1
fi

# Set environment
ENVIRONMENT=${1:-dev}
echo -e "${YELLOW}📦 Deploying to environment: $ENVIRONMENT${NC}"

# Generate random password for database
DB_PASSWORD=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-25)
echo -e "${YELLOW}🔐 Generated database password${NC}"

# Deploy infrastructure
echo -e "${YELLOW}🏗️  Deploying infrastructure...${NC}"
cd infrastructure

aws cloudformation deploy \
    --template-file cloudformation.yaml \
    --stack-name pressto-infrastructure-$ENVIRONMENT \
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
    --stack-name pressto-infrastructure-$ENVIRONMENT \
    --query 'Stacks[0].Outputs[?OutputKey==`DatabaseEndpoint`].OutputValue' \
    --output text \
    --region us-east-1)

USER_POOL_ID=$(aws cloudformation describe-stacks \
    --stack-name pressto-infrastructure-$ENVIRONMENT \
    --query 'Stacks[0].Outputs[?OutputKey==`UserPoolId`].OutputValue' \
    --output text \
    --region us-east-1)

echo -e "${GREEN}✅ Database Endpoint: $DB_ENDPOINT${NC}"
echo -e "${GREEN}✅ User Pool ID: $USER_POOL_ID${NC}"

# Setup database
echo -e "${YELLOW}🗄️  Setting up database...${NC}"
cd ../backend

# Install dependencies
npm install

# Create database and tables
echo -e "${YELLOW}📊 Creating database schema...${NC}"
PGPASSWORD=$DB_PASSWORD psql -h $DB_ENDPOINT -U pressto_admin -d postgres -c "CREATE DATABASE pressto;" || true
PGPASSWORD=$DB_PASSWORD psql -h $DB_ENDPOINT -U pressto_admin -d pressto -f schema.sql

echo -e "${GREEN}✅ Database setup completed${NC}"

# Deploy backend
echo -e "${YELLOW}🚀 Deploying backend functions...${NC}"
export DB_PASSWORD=$DB_PASSWORD
npm install -g serverless

serverless deploy --stage $ENVIRONMENT

if [ $? -eq 0 ]; then
    echo -e "${GREEN}✅ Backend deployed successfully${NC}"
else
    echo -e "${RED}❌ Backend deployment failed${NC}"
    exit 1
fi

# Get API Gateway URL
API_URL=$(serverless info --stage $ENVIRONMENT | grep "ServiceEndpoint:" | awk '{print $2}')
echo -e "${GREEN}✅ API Gateway URL: $API_URL${NC}"

# Update frontend configuration
echo -e "${YELLOW}📱 Updating frontend configuration...${NC}"
cd ../frontend

# Update API URL in frontend
sed -i.bak "s|https://your-api-gateway-url.amazonaws.com/dev|$API_URL|g" src/services/api.js
rm src/services/api.js.bak

echo -e "${GREEN}✅ Frontend configuration updated${NC}"

# Create environment file
cat > .env << EOF
API_URL=$API_URL
USER_POOL_ID=$USER_POOL_ID
ENVIRONMENT=$ENVIRONMENT
EOF

echo -e "${GREEN}✅ Environment file created${NC}"

# Final summary
echo -e "${GREEN}"
echo "🎉 PressTo deployment completed successfully!"
echo ""
echo "📋 Deployment Summary:"
echo "   Environment: $ENVIRONMENT"
echo "   API URL: $API_URL"
echo "   User Pool ID: $USER_POOL_ID"
echo "   Database: $DB_ENDPOINT"
echo ""
echo "📱 Next Steps:"
echo "   1. cd frontend && npm start (to run mobile app)"
echo "   2. Test the application with Expo Go"
echo "   3. Create test users for different roles"
echo ""
echo "🔐 Database Password (save this securely):"
echo "   $DB_PASSWORD"
echo -e "${NC}"

# Save deployment info
cat > ../deployment-info.txt << EOF
PressTo Deployment Information
=============================
Environment: $ENVIRONMENT
Deployed: $(date)
API URL: $API_URL
User Pool ID: $USER_POOL_ID
Database Endpoint: $DB_ENDPOINT
Database Password: $DB_PASSWORD

Test Users to Create:
- Cliente: cliente@pressto.com
- Empleado: empleado@pressto.com  
- Delivery: delivery@pressto.com
- Admin: admin@pressto.com
EOF

echo -e "${YELLOW}💾 Deployment info saved to deployment-info.txt${NC}"
