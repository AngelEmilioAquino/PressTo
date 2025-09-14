#!/bin/bash

echo "🚀 Deploying minimal PressTo..."

cd backend

# Create minimal packages without node_modules
echo "📦 Creating minimal packages..."

# Auth
zip working-auth-minimal.zip real-auth-postgres.js

# Orders  
zip real-orders-minimal.zip real-orders-postgres.js

# QR
zip real-qr-minimal.zip real-qr-generator.js

# Queue
zip real-queue-minimal.zip real-queue-postgres.js

echo "🔄 Updating existing Lambda functions..."

# Update only if functions exist
aws lambda update-function-code --function-name pressto-auth --zip-file fileb://working-auth-minimal.zip 2>/dev/null || echo "Auth function not found"

aws lambda update-function-code --function-name pressto-orders --zip-file fileb://real-orders-minimal.zip 2>/dev/null || echo "Orders function not found"

aws lambda update-function-code --function-name pressto-qr-generator --zip-file fileb://real-qr-minimal.zip 2>/dev/null || echo "QR function not found"

aws lambda update-function-code --function-name pressto-queue --zip-file fileb://real-queue-minimal.zip 2>/dev/null || echo "Queue function not found"

echo "✅ Minimal deployment complete!"

cd ..