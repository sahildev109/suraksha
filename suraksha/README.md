# Suraksha - Blockchain-based Digital Tourist ID with KYC

This project now includes a React frontend and a Node.js backend for a digital tourist KYC flow.

## What is implemented

- User profile and KYC metadata is stored in local MongoDB.
- Sensitive documents (Aadhaar front/back or passport) are uploaded to IPFS.
- A deterministic hash of each uploaded document record is prepared and optionally anchored on blockchain.
- MongoDB stores only:
	- profile data
	- masked Aadhaar (last 4)
	- salted hash of Aadhaar number
	- IPFS CID and document hash
	- blockchain transaction details (if configured)

## Architecture

- Frontend: Vite + React in src.
- Backend API: Express in server.
- Database: MongoDB collection tourist_profiles.
- IPFS upload:
	- local node mode (default)
	- Pinata mode (optional)
- Blockchain anchoring: ethers + a minimal contract interface.

## API Endpoints

- GET /api/health
- GET /api/kyc/health
- POST /api/kyc/register (multipart form)
- GET /api/kyc/profile/:id
- GET /api/i18n/:lang

## Environment setup

1. Copy .env.example to .env and fill required values.
2. Required for local run:
	 - MongoDB running locally
	 - IPFS daemon running locally (if IPFS_MODE=local)
3. Optional for blockchain anchoring:
	 - RPC_URL
	 - CHAIN_PRIVATE_KEY
	 - REGISTRY_CONTRACT_ADDRESS

4. Optional for multilingual UI (Azure Translator, used by /api/i18n/:lang):
	 - AZURE_TRANSLATOR_KEY
	 - AZURE_TRANSLATOR_REGION
	 - AZURE_TRANSLATOR_ENDPOINT (defaults to https://api.cognitive.microsofttranslator.com)

If blockchain variables are not set, the app still stores CID and hash in MongoDB and returns an "anchored: false" note.

## Run the app

1. Start backend:

```bash
npm run server
```

2. Start frontend:

```bash
npm run dev
```

3. Open the app and complete Register flow.

## Solidity contract

Reference contract is available at contracts/TouristKYCRegistry.sol. Deploy this contract and set REGISTRY_CONTRACT_ADDRESS to enable real on-chain anchoring.

## Security notes

- Do not commit .env or private keys.
- Replace APP_SECRET in production with a strong secret.
- For stronger compliance, add encryption at rest and role-based access for profile reads.
