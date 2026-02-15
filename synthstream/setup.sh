#!/bin/bash

echo "🎬 SynthStream Setup Script"
echo "=========================="
echo ""

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
RED='\033[0;31m'
NC='\033[0m' # No Color

# Check if Node.js is installed
if ! command -v node &> /dev/null; then
    echo -e "${RED}❌ Node.js is not installed. Please install Node.js v16 or higher.${NC}"
    exit 1
fi

echo -e "${GREEN}✓ Node.js found: $(node --version)${NC}"

# Check if MongoDB is installed
if ! command -v mongod &> /dev/null; then
    echo -e "${RED}❌ MongoDB is not installed. Please install MongoDB v5 or higher.${NC}"
    exit 1
fi

echo -e "${GREEN}✓ MongoDB found${NC}"
echo ""

# Install backend dependencies
echo -e "${BLUE}📦 Installing backend dependencies...${NC}"
cd backend
npm install
if [ $? -eq 0 ]; then
    echo -e "${GREEN}✓ Backend dependencies installed${NC}"
else
    echo -e "${RED}❌ Failed to install backend dependencies${NC}"
    exit 1
fi
cd ..
echo ""

# Create upload directories
echo -e "${BLUE}📁 Creating upload directories...${NC}"
mkdir -p uploads/videos
mkdir -p uploads/thumbnails
echo -e "${GREEN}✓ Upload directories created${NC}"
echo ""

# Check if MongoDB is running
echo -e "${BLUE}🔍 Checking MongoDB status...${NC}"
if pgrep -x mongod > /dev/null; then
    echo -e "${GREEN}✓ MongoDB is running${NC}"
else
    echo -e "${RED}⚠️  MongoDB is not running${NC}"
    echo "   Starting MongoDB..."
    
    # Try to start MongoDB
    if command -v systemctl &> /dev/null; then
        sudo systemctl start mongod
    else
        mongod --fork --logpath /var/log/mongodb/mongod.log
    fi
    
    sleep 2
    
    if pgrep -x mongod > /dev/null; then
        echo -e "${GREEN}✓ MongoDB started successfully${NC}"
    else
        echo -e "${RED}❌ Failed to start MongoDB. Please start it manually.${NC}"
    fi
fi
echo ""

# Generate random JWT secret
echo -e "${BLUE}🔐 Generating JWT secret...${NC}"
JWT_SECRET=$(openssl rand -base64 32)
echo -e "${GREEN}✓ JWT secret generated${NC}"
echo ""

# Update .env file with generated secret
echo -e "${BLUE}📝 Updating .env file...${NC}"
cd backend
if [ -f .env ]; then
    # Backup existing .env
    cp .env .env.backup
    # Update JWT_SECRET
    sed -i "s|JWT_SECRET=.*|JWT_SECRET=$JWT_SECRET|" .env
    echo -e "${GREEN}✓ .env file updated${NC}"
else
    echo -e "${RED}❌ .env file not found${NC}"
fi
cd ..
echo ""

echo -e "${GREEN}✅ Setup complete!${NC}"
echo ""
echo "=========================="
echo "📋 Next Steps:"
echo "=========================="
echo ""
echo "1. Start the backend server:"
echo -e "   ${BLUE}cd backend && npm start${NC}"
echo ""
echo "2. In a new terminal, serve the frontend:"
echo -e "   ${BLUE}cd frontend && python3 -m http.server 3000${NC}"
echo -e "   Or use: ${BLUE}npx http-server frontend -p 3000${NC}"
echo ""
echo "3. Open your browser:"
echo -e "   ${BLUE}http://localhost:3000${NC}"
echo ""
echo "=========================="
echo "📚 Useful Commands:"
echo "=========================="
echo ""
echo "• Check MongoDB status:"
echo "  sudo systemctl status mongod"
echo ""
echo "• View backend logs:"
echo "  cd backend && npm start"
echo ""
echo "• View MongoDB logs:"
echo "  tail -f /var/log/mongodb/mongod.log"
echo ""
echo "=========================="
echo -e "${GREEN}Happy streaming! 🎬${NC}"
echo ""
