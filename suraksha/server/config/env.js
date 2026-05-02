import dotenv from "dotenv";

dotenv.config();

export const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port: Number(process.env.PORT || 4001),
  mongoUri: process.env.MONGO_URI || "mongodb://127.0.0.1:27017",
  mongoDbName: process.env.MONGO_DB_NAME || "suraksha",
  appSecret: process.env.APP_SECRET || "change-me-in-production",

  // i18n (Azure Translator)
  azureTranslatorKey: process.env.AZURE_TRANSLATOR_KEY || "",
  azureTranslatorRegion: process.env.AZURE_TRANSLATOR_REGION || "",
  azureTranslatorEndpoint:
    process.env.AZURE_TRANSLATOR_ENDPOINT || "https://api.cognitive.microsofttranslator.com",
  i18nSourceLanguage: process.env.I18N_SOURCE_LANGUAGE || "en",
  ipfsMode: process.env.IPFS_MODE || "auto",
  allowIpfsMockFallback: (process.env.ALLOW_IPFS_MOCK_FALLBACK || "true") === "true",
  localIpfsApiUrl: process.env.LOCAL_IPFS_API_URL || "http://127.0.0.1:5001",
  pinataJwt: process.env.PINATA_JWT || "",
  rpcUrl: process.env.RPC_URL || "",
  chainPrivateKey: process.env.CHAIN_PRIVATE_KEY || "",
  registryContractAddress: process.env.REGISTRY_CONTRACT_ADDRESS || "",
  
  // OTP Configuration
  otpMode: process.env.OTP_MODE || "mock", // "mock" or "twilio"
  twilioAccountSid: process.env.TWILIO_ACCOUNT_SID || "",
  twilioAuthToken: process.env.TWILIO_AUTH_TOKEN || "",
  twilioPhoneNumber: process.env.TWILIO_PHONE_NUMBER || "",
};
