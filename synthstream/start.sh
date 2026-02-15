#!/bin/bash

# Colors
GREEN='\033[0;32m'
BLUE='\033[0;34m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${BLUE}🎬 Starting SynthStream...${NC}"
echo ""

# Check if MongoDB is running
if ! pgrep -x mongod > /dev/null; then
    echo -e "${YELLOW}⚠️  MongoDB is not running. Starting MongoDB...${NC}"
    if command -v systemctl &> /dev/null; then
        sudo systemctl start mongod
    else
        mongod --fork --logpath /var/log/mongodb/mongod.log
    fi
    sleep 2
fi

# Start backend in background
echo -e "${GREEN}🚀 Starting backend server...${NC}"
cd backend
npm start &
BACKEND_PID=$!
cd ..

# Wait for backend to start
sleep 3

# Start frontend
echo -e "${GREEN}🌐 Starting frontend server...${NC}"
cd frontend

if command -v python3 &> /dev/null; then
    python3 -m http.server 3000 &
    FRONTEND_PID=$!
elif command -v python &> /dev/null; then
    python -m http.server 3000 &
    FRONTEND_PID=$!
else
    echo -e "${YELLOW}Python not found. Please start frontend manually:${NC}"
    echo -e "  cd frontend && npx http-server -p 3000"
fi

cd ..

echo ""
echo -e "${GREEN}✅ SynthStream is running!${NC}"
echo ""
echo "=========================="
echo -e "Backend:  ${BLUE}http://localhost:5000${NC}"
echo -e "Frontend: ${BLUE}http://localhost:3000${NC}"
echo "=========================="
echo ""
echo "Press Ctrl+C to stop all servers"
echo ""

# Wait for Ctrl+C
trap "echo ''; echo 'Stopping servers...'; kill $BACKEND_PID 2>/dev/null; kill $FRONTEND_PID 2>/dev/null; exit" INT

# Keep script running
wait
