#!/bin/bash

# PressTo Simplified Deployment
set -e

echo "🧺 Deploying PressTo - Simplified Version"

ENVIRONMENT=${1:-dev}
DB_PASSWORD=$(openssl rand -base64 32 | tr -d "=+/" | cut -c1-25)

echo "📦 Deploying basic infrastructure..."
cd infrastructure

aws cloudformation deploy \
    --template-file cloudformation-simple.yaml \
    --stack-name pressto-infrastructure-$ENVIRONMENT \
    --parameter-overrides \
        Environment=$ENVIRONMENT \
        DBPassword=$DB_PASSWORD \
    --capabilities CAPABILITY_IAM \
    --region us-east-1

echo "✅ Basic infrastructure deployed!"

# Get outputs
USER_POOL_ID=$(aws cloudformation describe-stacks \
    --stack-name pressto-infrastructure-$ENVIRONMENT \
    --query 'Stacks[0].Outputs[?OutputKey==`UserPoolId`].OutputValue' \
    --output text \
    --region us-east-1)

BUCKET_NAME=$(aws cloudformation describe-stacks \
    --stack-name pressto-infrastructure-$ENVIRONMENT \
    --query 'Stacks[0].Outputs[?OutputKey==`PhotoBucketName`].OutputValue' \
    --output text \
    --region us-east-1)

echo "✅ User Pool ID: $USER_POOL_ID"
echo "✅ S3 Bucket: $BUCKET_NAME"

# Deploy backend functions
echo "🚀 Deploying backend functions..."
cd ../backend

# Install serverless if not present
if ! command -v serverless &> /dev/null; then
    npm install -g serverless
fi

npm install

# Create simplified serverless config
cat > serverless-simple.yml << EOF
service: pressto-backend-simple

frameworkVersion: '3'

provider:
  name: aws
  runtime: nodejs18.x
  region: us-east-1
  stage: \${opt:stage, 'dev'}
  environment:
    USER_POOL_ID: $USER_POOL_ID
    PHOTO_BUCKET: $BUCKET_NAME

functions:
  hello:
    handler: functions/hello.handler
    events:
      - http:
          path: /hello
          method: get
          cors: true
EOF

# Create simple hello function
mkdir -p functions
cat > functions/hello.js << 'EOF'
exports.handler = async (event) => {
  return {
    statusCode: 200,
    headers: {
      'Access-Control-Allow-Origin': '*',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      message: 'PressTo API is working!',
      timestamp: new Date().toISOString(),
      environment: process.env.USER_POOL_ID ? 'configured' : 'basic'
    })
  };
};
EOF

serverless deploy --config serverless-simple.yml --stage $ENVIRONMENT

API_URL=$(serverless info --config serverless-simple.yml --stage $ENVIRONMENT | grep "ServiceEndpoint:" | awk '{print $2}')

echo "🎉 Deployment completed!"
echo "📋 Summary:"
echo "   API URL: $API_URL"
echo "   User Pool: $USER_POOL_ID"
echo "   S3 Bucket: $BUCKET_NAME"

# Update frontend config
cd ../frontend
sed -i.bak "s|https://your-api-gateway-url.amazonaws.com/dev|$API_URL|g" src/services/api.js
rm -f src/services/api.js.bak

echo "✅ Frontend updated with API URL"
echo "🚀 Ready to test! Run: ./test-app.sh"
