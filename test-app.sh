#!/bin/bash

# PressTo Quick Test Script
echo "🧺 Testing PressTo Application"

# Colors
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${YELLOW}📱 Starting React Native Metro bundler...${NC}"

# Navigate to frontend directory
cd /Users/user/PressTo/frontend

# Check if node_modules exists
if [ ! -d "node_modules" ]; then
    echo -e "${YELLOW}📦 Installing dependencies...${NC}"
    npm install
fi

# Start the Metro bundler
echo -e "${GREEN}✅ Starting Expo development server...${NC}"
echo -e "${YELLOW}📱 Scan the QR code with Expo Go app on your phone${NC}"
echo -e "${YELLOW}🔗 Or press 'w' to open in web browser${NC}"

npm start
