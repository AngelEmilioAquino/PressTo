#!/bin/bash

echo "🚀 Deploying PressTo with all improvements..."

# Set AWS region
export AWS_DEFAULT_REGION=us-east-1

# Create deployment packages
cd backend

echo "📦 Creating deployment packages..."

# Auth function
zip -r working-auth-fixed.zip real-auth-postgres.js node_modules/ -x "*.git*" "*.DS_Store*"

# Orders function with QR
zip -r real-orders-fixed.zip real-orders-postgres.js node_modules/ -x "*.git*" "*.DS_Store*"

# QR Generator
zip -r real-qr-fixed.zip real-qr-generator.js node_modules/ -x "*.git*" "*.DS_Store*"

# Queue function
zip -r real-queue-fixed.zip real-queue-postgres.js node_modules/ -x "*.git*" "*.DS_Store*"

# Maps function
zip -r real-maps-fixed.zip real-google-maps.js node_modules/ -x "*.git*" "*.DS_Store*"

# AI Analysis
zip -r real-ai-fixed.zip real-ai-analysis.js node_modules/ -x "*.git*" "*.DS_Store*"

# WhatsApp notifications
zip -r real-whatsapp-fixed.zip real-whatsapp-notifications.js node_modules/ -x "*.git*" "*.DS_Store*"

# Stripe payments
zip -r real-stripe-fixed.zip real-stripe-payments.js node_modules/ -x "*.git*" "*.DS_Store*"

echo "☁️ Deploying to AWS..."

# Deploy CloudFormation stack
aws cloudformation deploy \
  --template-file cloudformation-working.yaml \
  --stack-name pressto-complete \
  --capabilities CAPABILITY_IAM \
  --parameter-overrides \
    DBPassword=PressTo2024! \
    JWTSecret=pressto-jwt-secret-key-2024 \
    StripeSecretKey=sk_test_your_stripe_key \
    GoogleMapsAPIKey=your_google_maps_key \
    WhatsAppToken=your_whatsapp_token

# Update Lambda functions
echo "🔄 Updating Lambda functions..."

aws lambda update-function-code \
  --function-name pressto-auth \
  --zip-file fileb://working-auth-fixed.zip

aws lambda update-function-code \
  --function-name pressto-orders \
  --zip-file fileb://real-orders-fixed.zip

aws lambda update-function-code \
  --function-name pressto-qr-generator \
  --zip-file fileb://real-qr-fixed.zip

aws lambda update-function-code \
  --function-name pressto-queue \
  --zip-file fileb://real-queue-fixed.zip

aws lambda update-function-code \
  --function-name pressto-maps \
  --zip-file fileb://real-maps-fixed.zip

aws lambda update-function-code \
  --function-name pressto-ai-analysis \
  --zip-file fileb://real-ai-fixed.zip

aws lambda update-function-code \
  --function-name pressto-whatsapp \
  --zip-file fileb://real-whatsapp-fixed.zip

aws lambda update-function-code \
  --function-name pressto-payments \
  --zip-file fileb://real-stripe-fixed.zip

echo "🗄️ Updating database schema..."

# Get RDS endpoint
RDS_ENDPOINT=$(aws cloudformation describe-stacks \
  --stack-name pressto-complete \
  --query 'Stacks[0].Outputs[?OutputKey==`DatabaseEndpoint`].OutputValue' \
  --output text)

echo "Database endpoint: $RDS_ENDPOINT"

# Update database schema (you'll need to run this manually with psql)
echo "Run this command to update the database:"
echo "psql -h $RDS_ENDPOINT -U pressto_admin -d pressto -f schema-real.sql"

echo "✅ Deployment complete!"
echo ""
echo "📱 Frontend setup:"
echo "cd frontend && npm install && npm start"
echo ""
echo "🔗 API Gateway URL:"
aws cloudformation describe-stacks \
  --stack-name pressto-complete \
  --query 'Stacks[0].Outputs[?OutputKey==`ApiGatewayUrl`].OutputValue' \
  --output text

cd ..