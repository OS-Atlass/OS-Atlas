#!/bin/bash
echo "🧪 Testing Backend Connection..."
echo ""

# Test 1: Check if backend is running
echo "1. Testing backend health endpoint..."
if curl -s http://localhost:4000/health > /dev/null 2>&1; then
    echo "   ✅ Backend is running on localhost:4000"
    curl -s http://localhost:4000/health | head -1
else
    echo "   ❌ Backend is NOT running on localhost:4000"
    echo "   → Start it with: cd backend && npm run dev"
fi

echo ""
echo "2. Testing login endpoint..."
if curl -s -X POST http://localhost:4000/api/auth/login \
    -H "Content-Type: application/json" \
    -d '{"email":"test","password":"test"}' > /dev/null 2>&1; then
    echo "   ✅ Login endpoint is accessible"
else
    echo "   ❌ Cannot reach login endpoint"
fi

echo ""
echo "3. Checking frontend .env.local..."
if [ -f frontend/.env.local ]; then
    echo "   ✅ .env.local exists"
    if grep -q "NEXT_PUBLIC_API_BASE_URL=http://localhost:4000" frontend/.env.local; then
        echo "   ✅ API URL is set to localhost:4000"
    else
        echo "   ⚠️  API URL might not be set correctly"
        grep "NEXT_PUBLIC_API_BASE_URL" frontend/.env.local || echo "   → Not found in .env.local"
    fi
else
    echo "   ⚠️  .env.local not found (will use default localhost:4000)"
fi

echo ""
echo "✅ Test complete!"
