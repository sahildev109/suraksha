# Suraksha Project Setup Guide

Complete setup instructions for the Suraksha tourist safety platform and Authority dashboard.

## Quick Start

### For Windows Users
```bash
# Double-click or run in PowerShell:
.\setup.bat
```

### For macOS/Linux Users
```bash
# Make script executable
chmod +x setup.sh

# Run setup
./setup.sh
```

## What the Setup Script Does

1. ✅ **Checks Prerequisites**: Verifies Node.js, npm, and MongoDB installation
2. ✅ **Sets Up Environment Files**: Creates `.env` files with sensible defaults
3. ✅ **Installs Dependencies**: Runs `npm install` for all projects
4. ✅ **Creates Directories**: Sets up necessary folders for logs and storage
5. ✅ **Provides Next Steps**: Shows how to run the services

## Project Structure

```
suraksha_dft1/
├── suraksha/                      # Main tourist safety app
│   ├── src/                       # React frontend source
│   ├── server/                    # Node.js backend
│   ├── package.json
│   └── .env                       # Environment variables
│
├── authority-app/                 # Authority dashboard
│   ├── client/                    # React frontend
│   │   └── package.json
│   └── server/                    # Node.js backend
│       └── package.json
│
├── setup.sh                       # Setup script (macOS/Linux)
├── setup.bat                      # Setup script (Windows)
└── start-dev.ps1                  # Start all services (PowerShell)
```

## Prerequisites

### Required
- **Node.js** (v16+): [Download](https://nodejs.org/)
- **npm** (v7+): Usually comes with Node.js

### Required for Database
Choose ONE option:

#### Option 1: Local MongoDB
- **MongoDB Community**: [Download](https://www.mongodb.com/try/download/community)
- Start with: `mongod`

#### Option 2: MongoDB Atlas (Cloud)
- Free tier available: [MongoDB Atlas](https://www.mongodb.com/cloud/atlas)
- Update `MONGO_URI` in `.env` files

#### Option 3: Docker
```bash
docker run -d -p 27017:27017 --name mongodb mongo
```

### Optional (for advanced features)
- **Twilio**: For production OTP (SMS)
- **Azure Translator**: For multilingual support
- **Pinata/IPFS**: For decentralized file storage
- **Ethereum RPC**: For blockchain integration

## Manual Setup (if not using script)

### 1. Install Dependencies

```bash
# Suraksha app
cd suraksha
npm install

# Authority app - Client
cd ../authority-app/client
npm install

# Authority app - Server
cd ../server
npm install
```

### 2. Create Environment Files

#### suraksha/.env
```env
# Server
PORT=4002
MONGO_URI=mongodb://127.0.0.1:27017
MONGO_DB_NAME=suraksha
APP_SECRET=change-me-in-production
LOG_LEVEL=debug

# Frontend proxies
VITE_CORE_API_TARGET=http://localhost:4000
VITE_KYC_API_TARGET=http://localhost:4001

# IPFS (options: auto, local, pinata, mock)
IPFS_MODE=mock
ALLOW_IPFS_MOCK_FALLBACK=true

# OTP (options: mock, twilio)
OTP_MODE=mock

# Optional: Blockchain
RPC_URL=https://eth-sepolia.g.alchemy.com/v2/your-key
CHAIN_PRIVATE_KEY=your-private-key
REGISTRY_CONTRACT_ADDRESS=0x...

# Optional: Azure Translator
AZURE_TRANSLATOR_KEY=your-key
AZURE_TRANSLATOR_REGION=centralindia
```

#### authority-app/server/.env
```env
PORT=4003
MONGO_URI=mongodb://127.0.0.1:27017
MONGO_DB_NAME=suraksha_authority
APP_SECRET=change-me-in-production
```

### 3. Create Required Directories
```bash
mkdir -p suraksha/server/storage/mock-ipfs
mkdir -p suraksha/logs
mkdir -p authority-app/server/logs
```

## Running the Services

### Option 1: Using PowerShell Script (Windows)
```powershell
.\start-dev.ps1
```
This opens 4 separate terminals running all services.

### Option 2: Manual Terminal Approach (All Platforms)

Open **4 separate terminals** and run:

#### Terminal 1 - Suraksha Frontend
```bash
cd suraksha
npm run dev
```
→ Opens at `http://localhost:5173`

#### Terminal 2 - Suraksha Backend
```bash
cd suraksha
npm run server
```
→ API at `http://localhost:4002`

#### Terminal 3 - Authority Dashboard Frontend
```bash
cd authority-app/client
npm run dev
```
→ Opens at `http://localhost:5174`

#### Terminal 4 - Authority Dashboard Backend
```bash
cd authority-app/server
npm run dev
```
→ API at `http://localhost:4003`

### Option 3: Run Services Individually
```bash
# Production builds
npm run build      # Frontend
npm run server     # Backend (watch mode)

# Preview production build
npm run preview
```

## Available Npm Scripts

### Suraksha (suraksha/)
```bash
npm run dev        # Start Vite dev server (frontend)
npm run server     # Start Node.js server with nodemon (watch mode)
npm run build      # Build for production
npm run preview    # Preview production build
npm run lint       # Run ESLint
npm run i18n:check # Validate i18n keys
```

### Authority App Client (authority-app/client/)
```bash
npm run dev    # Start Vite dev server
npm run build  # Build for production
npm run lint   # Run ESLint
```

### Authority App Server (authority-app/server/)
```bash
npm run dev # Start server with nodemon
```

## Environment Configuration Details

### Database (MongoDB)

| Variable | Description | Example |
|----------|-------------|---------|
| `MONGO_URI` | MongoDB connection string | `mongodb://127.0.0.1:27017` |
| `MONGO_DB_NAME` | Database name | `suraksha` |

For MongoDB Atlas:
```
mongodb+srv://username:password@cluster.mongodb.net/?retryWrites=true&w=majority
```

### OTP Service

| Mode | Use Case | Configuration |
|------|----------|---------------|
| `mock` | Development/Testing | No setup needed |
| `twilio` | Production SMS | Add Twilio credentials |

**For Twilio OTP:**
1. Sign up at [Twilio Console](https://console.twilio.com)
2. Get Account SID and Auth Token
3. Get a verified phone number
4. Update `.env`:
   ```env
   OTP_MODE=twilio
   TWILIO_ACCOUNT_SID=your-sid
   TWILIO_AUTH_TOKEN=your-token
   TWILIO_PHONE_NUMBER=+1234567890
   ```

### IPFS Configuration

| Mode | Description | Setup |
|------|-------------|-------|
| `auto` | Auto-detect (local → pinata → mock) | None |
| `local` | Local IPFS node | Install IPFS CLI |
| `pinata` | Pinata pinning service | Add JWT token |
| `mock` | Mock storage (dev only) | None |

### Azure Translator (Optional)

For multi-language support:

1. Create Azure account
2. Create Translator resource
3. Get API key and region
4. Update `.env`:
   ```env
   AZURE_TRANSLATOR_KEY=your-key
   AZURE_TRANSLATOR_REGION=centralindia
   AZURE_TRANSLATOR_ENDPOINT=https://api.cognitive.microsofttranslator.com
   ```

### Blockchain Integration (Optional)

For on-chain tourist KYC registry:

1. Deploy contract or get existing address
2. Get Ethereum RPC endpoint (Alchemy, Infura)
3. Get private key for transactions
4. Update `.env`:
   ```env
   RPC_URL=https://eth-sepolia.g.alchemy.com/v2/your-key
   CHAIN_PRIVATE_KEY=0x...
   REGISTRY_CONTRACT_ADDRESS=0x...
   ```

## Troubleshooting

### MongoDB Connection Error
```
Error: connect ECONNREFUSED 127.0.0.1:27017
```
**Solution:**
- Ensure MongoDB is running: `mongod`
- Or use MongoDB Atlas and update `MONGO_URI`
- Or use Docker: `docker run -d -p 27017:27017 mongo`

### Port Already in Use
```
Error: listen EADDRINUSE: address already in use :::4002
```
**Solution:**
- Change `PORT` in `.env`
- Or kill process: `lsof -ti:4002 | xargs kill -9` (macOS/Linux)

### npm Module Not Found
```
Error: Cannot find module 'express'
```
**Solution:**
```bash
npm install
npm ci  # Clean install
```

### Vite Dev Server Not Starting
```
Error: ENOENT: no such file or directory
```
**Solution:**
```bash
npm install
npm run dev
```

### .env File Not Being Loaded
**Solution:**
- Ensure `.env` is in correct directory
- Restart the server process
- Check that `dotenv` is imported: `import dotenv from "dotenv"`

## API Endpoints

### Suraksha API (http://localhost:4002)
```
POST   /api/kyc/send-otp          - Send OTP to phone
POST   /api/kyc/verify-otp        - Verify OTP
POST   /api/i18n                  - Translate text
GET    /api/tourists              - List tourists
POST   /api/tourists              - Create tourist record
```

### Authority API (http://localhost:4003)
```
GET    /api/incidents             - List incidents
GET    /api/tourists              - List tourists
GET    /api/dashboard             - Dashboard statistics
```

## Security Checklist

- [ ] Change `APP_SECRET` in `.env` to a strong random value
- [ ] Never commit `.env` files to version control
- [ ] Use environment-specific configs for dev/staging/production
- [ ] Verify API keys are only used with correct endpoints
- [ ] Enable HTTPS for production
- [ ] Implement rate limiting for OTP endpoints
- [ ] Regular security audits of smart contracts
- [ ] Rotate secrets periodically

## Development Workflow

### Code Style
```bash
npm run lint           # Check for linting issues
npm run lint -- --fix  # Auto-fix issues
```

### Building for Production
```bash
# In suraksha/ and authority-app/client/
npm run build
npm run preview
```

### Debugging

#### Frontend (React)
- Use React DevTools browser extension
- Check browser console for errors
- Use VS Code debugger for breakpoints

#### Backend (Node.js)
```bash
# Start with debugging
node --inspect-brk server/index.js
# Open chrome://inspect in Chrome
```

## Additional Resources

- **OTP Implementation**: [OTP_IMPLEMENTATION.md](./OTP_IMPLEMENTATION.md)
- **Smart Contracts**: [TouristKYCRegistry.sol](./suraksha/contracts/TouristKYCRegistry.sol)
- **Blockchain Service**: [blockchainService.js](./suraksha/server/services/blockchainService.js)
- **IPFS Service**: [ipfsService.js](./suraksha/server/services/ipfsService.js)

## Support

For issues or questions:
1. Check this guide's troubleshooting section
2. Review `.env` configuration
3. Check logs in `suraksha/logs/` and `authority-app/server/logs/`
4. Verify all prerequisites are installed

---

**Setup completed!** 🎉 You're ready to develop on Suraksha.
