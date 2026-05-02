#!/bin/bash

###############################################################################
# Suraksha Project Setup Script
# This script sets up the complete Suraksha tourist safety platform
# Supports: suraksha app, authority-app dashboard, and all required services
###############################################################################

set -e  # Exit on error

# Color codes for output
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# Helper functions
print_header() {
    echo -e "${BLUE}========================================${NC}"
    echo -e "${BLUE}$1${NC}"
    echo -e "${BLUE}========================================${NC}"
}

print_success() {
    echo -e "${GREEN}✓ $1${NC}"
}

print_error() {
    echo -e "${RED}✗ $1${NC}"
}

print_warning() {
    echo -e "${YELLOW}⚠ $1${NC}"
}

print_info() {
    echo -e "${BLUE}ℹ $1${NC}"
}

# Get script directory
SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
cd "$SCRIPT_DIR"

###############################################################################
# 1. CHECK PREREQUISITES
###############################################################################

print_header "Step 1: Checking Prerequisites"

# Check Node.js
if ! command -v node &> /dev/null; then
    print_error "Node.js is not installed"
    echo "Please install Node.js from https://nodejs.org/"
    exit 1
fi
NODE_VERSION=$(node -v)
print_success "Node.js found: $NODE_VERSION"

# Check npm
if ! command -v npm &> /dev/null; then
    print_error "npm is not installed"
    echo "Please install npm (usually comes with Node.js)"
    exit 1
fi
NPM_VERSION=$(npm -v)
print_success "npm found: $NPM_VERSION"

# Check MongoDB (optional - can use remote MongoDB)
if ! command -v mongod &> /dev/null; then
    print_warning "MongoDB is not installed locally"
    echo "You can:"
    echo "  1. Install MongoDB from https://www.mongodb.com/try/download/community"
    echo "  2. Use MongoDB Atlas (remote): https://www.mongodb.com/cloud/atlas"
    echo "  3. Use Docker: docker run -d -p 27017:27017 --name mongodb mongo"
    echo ""
    read -p "Continue without local MongoDB? (y/n) " -n 1 -r
    echo
    if [[ ! $REPLY =~ ^[Yy]$ ]]; then
        exit 1
    fi
else
    MONGO_VERSION=$(mongod --version | head -1)
    print_success "MongoDB found: $MONGO_VERSION"
fi

###############################################################################
# 2. SETUP ENVIRONMENT VARIABLES
###############################################################################

print_header "Step 2: Setting Up Environment Variables"

# Create .env for suraksha
if [ ! -f "suraksha/.env" ]; then
    print_warning "Creating suraksha/.env file with default values"
    cat > "suraksha/.env" << 'EOF'
# Server Configuration
PORT=4002
MONGO_URI=mongodb://127.0.0.1:27017
MONGO_DB_NAME=suraksha
APP_SECRET=replace-with-strong-random-secret-$(date +%s)
LOG_LEVEL=debug

# Vite dev proxy targets
VITE_CORE_API_TARGET=http://localhost:4000
VITE_KYC_API_TARGET=http://localhost:4001

# IPFS Configuration
# Options: auto, local, pinata, mock
IPFS_MODE=mock
ALLOW_IPFS_MOCK_FALLBACK=true
LOCAL_IPFS_API_URL=http://127.0.0.1:5001
PINATA_JWT=

# Blockchain Configuration (Optional)
RPC_URL=https://eth-sepolia.g.alchemy.com/v2/demo-key
CHAIN_PRIVATE_KEY=your-private-key-here
REGISTRY_CONTRACT_ADDRESS=0x0000000000000000000000000000000000000000

# OTP Configuration
# Options: "mock" (development) or "twilio" (production)
OTP_MODE=mock
# Twilio credentials (only needed if OTP_MODE=twilio)
TWILIO_ACCOUNT_SID=your-twilio-sid
TWILIO_AUTH_TOKEN=your-twilio-token
TWILIO_PHONE_NUMBER=+1234567890

# Azure Translator (Optional - for i18n)
AZURE_TRANSLATOR_KEY=your-azure-translator-key
AZURE_TRANSLATOR_REGION=centralindia
AZURE_TRANSLATOR_ENDPOINT=https://api.cognitive.microsofttranslator.com
I18N_SOURCE_LANGUAGE=en
EOF
    print_success "Created suraksha/.env"
else
    print_success "suraksha/.env already exists"
fi

# Create .env for authority-app/server if needed
if [ ! -f "authority-app/server/.env" ]; then
    print_warning "Creating authority-app/server/.env file"
    cat > "authority-app/server/.env" << 'EOF'
# Authority Server Configuration
PORT=4003
MONGO_URI=mongodb://127.0.0.1:27017
MONGO_DB_NAME=suraksha_authority
APP_SECRET=replace-with-strong-random-secret
LOG_LEVEL=debug
EOF
    print_success "Created authority-app/server/.env"
fi

print_info "⚠️  Review and update .env files with your actual credentials:"
echo "   - suraksha/.env"
echo "   - authority-app/server/.env"
echo ""

###############################################################################
# 3. INSTALL DEPENDENCIES
###############################################################################

print_header "Step 3: Installing Dependencies"

# Install suraksha dependencies
print_info "Installing dependencies for suraksha..."
cd "suraksha"
npm install
print_success "Suraksha dependencies installed"
cd ".."

# Install authority-app/client dependencies
print_info "Installing dependencies for authority-app/client..."
cd "authority-app/client"
npm install
print_success "Authority app client dependencies installed"
cd "../.."

# Install authority-app/server dependencies
print_info "Installing dependencies for authority-app/server..."
cd "authority-app/server"
npm install
print_success "Authority app server dependencies installed"
cd "../.."

###############################################################################
# 4. CREATE NECESSARY DIRECTORIES
###############################################################################

print_header "Step 4: Creating Necessary Directories"

# Create directories if they don't exist
mkdir -p "suraksha/server/storage/mock-ipfs"
mkdir -p "suraksha/logs"
mkdir -p "authority-app/server/logs"
mkdir -p ".mongodb"

print_success "Created required directories"

###############################################################################
# 5. SUMMARY AND NEXT STEPS
###############################################################################

print_header "Setup Complete! 🎉"

echo ""
print_info "Project Structure:"
echo "  • suraksha/          - Main tourist safety app (Frontend + Backend)"
echo "  • authority-app/     - Authority dashboard (Frontend + Backend)"
echo ""

print_info "Services to Run (in separate terminals):"
echo ""
echo "  Terminal 1 - Suraksha Frontend (Vite Dev):"
echo "    cd suraksha && npm run dev"
echo ""
echo "  Terminal 2 - Suraksha Backend (Node.js):"
echo "    cd suraksha && npm run server"
echo ""
echo "  Terminal 3 - Authority App Frontend (Vite Dev):"
echo "    cd authority-app/client && npm run dev"
echo ""
echo "  Terminal 4 - Authority App Backend (Node.js):"
echo "    cd authority-app/server && npm run dev"
echo ""

print_warning "IMPORTANT - Before Running Services:"
echo ""
echo "1. ✓ Verify MongoDB is running:"
echo "     • Local: mongod (should be running on localhost:27017)"
echo "     • Remote: Update MONGO_URI in .env files"
echo ""
echo "2. ✓ Update .env files with your credentials:"
echo "     • suraksha/.env"
echo "     • authority-app/server/.env"
echo ""
echo "3. ✓ For OTP functionality:"
echo "     • Set OTP_MODE=mock (default, for testing)"
echo "     • For production: Set OTP_MODE=twilio + add Twilio credentials"
echo ""
echo "4. ✓ Optional services:"
echo "     • IPFS: Set IPFS_MODE=local, pinata, or mock"
echo "     • Blockchain: Add RPC_URL and contract details"
echo "     • Azure Translator: Add API key for i18n"
echo ""

print_info "API Endpoints:"
echo "  • Suraksha API:       http://localhost:4001"
echo "  • Suraksha App:       http://localhost:5173 (Vite dev)"
echo "  • Authority API:      http://localhost:4003"
echo "  • Authority App:      http://localhost:5174 (Vite dev)"
echo ""

print_info "Quick Start Command (runs all services in one terminal):"
echo "  cd $SCRIPT_DIR && ./start-dev.sh"
echo ""

print_info "Documentation:"
echo "  • OTP Setup: See OTP_IMPLEMENTATION.md"
echo "  • Blockchain: See contracts/TouristKYCRegistry.sol"
echo ""

echo -e "${GREEN}Happy coding! 🚀${NC}"
