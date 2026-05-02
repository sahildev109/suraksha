import crypto from "crypto";
import express from "express";
import multer from "multer";
import { ObjectId } from "mongodb";
import { env } from "../config/env.js";
import { getDb } from "../db/mongo.js";
import { uploadBufferToIpfs } from "../services/ipfsService.js";
import { anchorDocumentHash, toDocHashHex } from "../services/blockchainService.js";
import { logger } from "../utils/logger.js";
import { sendOtp, verifyOtp, getOtpSession } from "../services/otpService.js";

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024,
  },
});

const kycUpload = upload.fields([
  { name: "aadhaarFront", maxCount: 1 },
  { name: "aadhaarBack", maxCount: 1 },
  { name: "passport", maxCount: 1 },
]);

router.use((req, _res, next) => {
  req.on("aborted", () => {
    logger.warn("Request aborted by client", {
      requestId: req.requestId,
      method: req.method,
      url: req.originalUrl,
    });
  });
  next();
});

function secureHash(value) {
  return crypto
    .createHash("sha256")
    .update(`${value}:${env.appSecret}`)
    .digest("hex");
}

function maskLast4(value) {
  if (!value) return null;
  const digits = value.replace(/\D/g, "");
  const last4 = digits.slice(-4);
  return `XXXX-XXXX-${last4}`;
}

router.get("/health", async (req, res) => {
  logger.debug("KYC health check", { requestId: req.requestId });
  const db = await getDb();
  await db.command({ ping: 1 });
  res.json({ ok: true, service: "kyc-api" });
});

/**
 * POST /api/kyc/send-otp
 * Send OTP to phone number
 */
router.post("/send-otp", async (req, res, next) => {
  try {
    const { phone } = req.body;

    if (!phone || phone.length < 10) {
      return res.status(400).json({ error: "Valid phone number is required." });
    }

    logger.info("OTP send request", {
      requestId: req.requestId,
      phone: phone.slice(-4),
    });

    const result = await sendOtp(phone);

    return res.json(result);
  } catch (error) {
    logger.error("OTP send failed", {
      requestId: req.requestId,
      error: error.message,
    });
    return res.status(400).json({ error: error.message });
  }
});

/**
 * POST /api/kyc/verify-otp
 * Verify OTP for phone number
 */
router.post("/verify-otp", async (req, res, next) => {
  try {
    const { phone, otp } = req.body;

    if (!phone || !otp) {
      return res.status(400).json({ error: "Phone and OTP are required." });
    }

    logger.info("OTP verify request", {
      requestId: req.requestId,
      phone: phone.slice(-4),
    });

    const result = await verifyOtp(phone, otp);

    return res.json(result);
  } catch (error) {
    logger.error("OTP verification failed", {
      requestId: req.requestId,
      error: error.message,
    });
    return res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/kyc/otp-status/:phone
 * Get OTP session status
 */
router.get("/otp-status/:phone", async (req, res, next) => {
  try {
    const { phone } = req.params;

    const session = await getOtpSession(phone);

    if (!session) {
      return res.status(404).json({ error: "No OTP session found for this phone." });
    }

    return res.json(session);
  } catch (error) {
    logger.error("OTP status check failed", {
      requestId: req.requestId,
      error: error.message,
    });
    return res.status(400).json({ error: error.message });
  }
});

/**
 * GET /api/kyc/profile-by-phone/:phone
 * Fetch an existing profile using phone number
 */
router.get("/profile-by-phone/:phone", async (req, res, next) => {
  try {
    const { phone } = req.params;

    if (!phone || phone.length < 10) {
      return res.status(400).json({ error: "Valid phone number is required." });
    }

    const db = await getDb();
    const profile = await db.collection("tourist_profiles").findOne({ phone });

    if (!profile) {
      return res.status(404).json({ error: "Profile not found." });
    }

    return res.json({
      ok: true,
      profileId: profile._id?.toString?.() ?? profile._id,
      fullName: profile.fullName,
      age: profile.age ?? null,
      gender: profile.gender ?? null,
      phone: profile.phone,
      isForeigner: profile.isForeigner,
      aadhaar: profile?.aadhaar?.maskedNumber
        ? { maskedNumber: profile.aadhaar.maskedNumber }
        : null,
      kycDocuments: profile.kycDocuments || [],
      createdAt: profile.createdAt || null,
      updatedAt: profile.updatedAt || null,
    });
  } catch (error) {
    logger.error("Profile lookup by phone failed", {
      requestId: req.requestId,
      error: error.message,
    });
    return res.status(500).json({ error: error.message || "Profile lookup failed." });
  }
});

// Register endpoint: handle multipart upload then process registration
router.post("/register", (req, res, next) => {
  kycUpload(req, res, (uploadError) => {
    if (uploadError) {
      logger.error("Multer upload parsing failed", {
        requestId: req.requestId,
        name: uploadError?.name,
        code: uploadError?.code,
        message: uploadError?.message,
      });
      return next(uploadError);
    }
    return next();
  });
}, async (req, res, next) => {
  try {
    logger.info("KYC register request received", {
      requestId: req.requestId,
      bodyKeys: Object.keys(req.body || {}),
    });

    const {
      fullName,
      age,
      gender,
      phone,
      isForeigner,
      aadhaarNumber,
    } = req.body;

    const foreigner = isForeigner === "true" || isForeigner === true;

    if (!fullName || !age || !gender || !phone) {
      return res.status(400).json({ error: "fullName, age, gender, and phone are required." });
    }

    if (!foreigner && !aadhaarNumber) {
      return res.status(400).json({ error: "aadhaarNumber is required for non-foreign tourists." });
    }

    const files = req.files || {};
    const aadhaarFrontFile = files?.aadhaarFront?.[0];
    const aadhaarBackFile = files?.aadhaarBack?.[0];
    const passportFile = files?.passport?.[0];

    logger.debug("KYC files parsed", {
      requestId: req.requestId,
      hasAadhaarFront: Boolean(aadhaarFrontFile),
      hasAadhaarBack: Boolean(aadhaarBackFile),
      hasPassport: Boolean(passportFile),
      aadhaarFrontSize: aadhaarFrontFile?.size,
      aadhaarBackSize: aadhaarBackFile?.size,
      passportSize: passportFile?.size,
    });

    if (!foreigner && (!aadhaarFrontFile || !aadhaarBackFile)) {
      return res.status(400).json({ error: "Aadhaar front and back documents are required." });
    }

    if (foreigner && !passportFile) {
      return res.status(400).json({ error: "Passport document is required for foreign tourists." });
    }

    const db = await getDb();
    const userRef = `tourist-${Date.now()}`;
    logger.debug("KYC userRef generated", {
      requestId: req.requestId,
      userRef,
      foreigner,
    });

    const docsToUpload = [];
    if (aadhaarFrontFile) docsToUpload.push({ key: "aadhaarFront", file: aadhaarFrontFile, docType: "AADHAAR_FRONT" });
    if (aadhaarBackFile) docsToUpload.push({ key: "aadhaarBack", file: aadhaarBackFile, docType: "AADHAAR_BACK" });
    if (passportFile) docsToUpload.push({ key: "passport", file: passportFile, docType: "PASSPORT" });

    const uploadedDocs = [];

    for (const item of docsToUpload) {
      logger.info("Uploading document to IPFS", {
        requestId: req.requestId,
        docType: item.docType,
        fileName: item.file.originalname,
        fileSize: item.file.size,
      });

      const cid = await uploadBufferToIpfs({
        buffer: item.file.buffer,
        fileName: item.file.originalname,
      });

      logger.info("IPFS upload completed", {
        requestId: req.requestId,
        docType: item.docType,
        cid,
      });

      const docHashHex = toDocHashHex(`${item.docType}:${cid}:${userRef}`);
      logger.debug("Computed document hash", {
        requestId: req.requestId,
        docType: item.docType,
        docHashHex,
      });

      const anchorResult = await anchorDocumentHash({
        docHashHex,
        cid,
        docType: item.docType,
        subjectRef: userRef,
      });

      logger.info("Blockchain anchor result", {
        requestId: req.requestId,
        docType: item.docType,
        anchored: anchorResult.anchored,
        txHash: anchorResult.txHash || null,
        reason: anchorResult.reason || null,
      });

      uploadedDocs.push({
        type: item.docType,
        originalName: item.file.originalname,
        mimeType: item.file.mimetype,
        cid,
        docHashHex,
        anchored: anchorResult.anchored,
        txHash: anchorResult.txHash || null,
        blockNumber: anchorResult.blockNumber || null,
        anchorNote: anchorResult.reason || null,
      });
    }

    const profile = {
      fullName,
      age: Number(age),
      gender,
      phone,
      isForeigner: foreigner,
      aadhaar: foreigner
        ? null
        : {
            maskedNumber: maskLast4(aadhaarNumber),
            hashedNumber: secureHash(aadhaarNumber),
          },
      kycDocuments: uploadedDocs,
      createdAt: new Date(),
      updatedAt: new Date(),
    };

    const insertResult = await db.collection("tourist_profiles").insertOne(profile);

    logger.info("KYC profile inserted", {
      requestId: req.requestId,
      profileId: insertResult.insertedId,
      docsCount: uploadedDocs.length,
    });

    return res.status(201).json({
      ok: true,
      profileId: insertResult.insertedId,
      fullName: profile.fullName,
      isForeigner: profile.isForeigner,
      kycDocuments: profile.kycDocuments,
    });
  } catch (error) {
    logger.error("KYC register failed", {
      requestId: req.requestId,
      name: error?.name,
      message: error?.message,
      stack: error?.stack,
      code: error?.code,
      causeCode: error?.cause?.code,
    });
    return next(error);
  }
});

router.get("/profile/:id", async (req, res, next) => {
  try {
    logger.debug("Profile fetch requested", {
      requestId: req.requestId,
      profileId: req.params.id,
    });

    if (!ObjectId.isValid(req.params.id)) {
      return res.status(400).json({ error: "Invalid profile id." });
    }

    const db = await getDb();
    const profile = await db
      .collection("tourist_profiles")
      .findOne({ _id: new ObjectId(req.params.id) });

    if (!profile) {
      return res.status(404).json({ error: "Profile not found." });
    }

    // Return a safe/sanitized profile view (do not expose Aadhaar hashed number)
    return res.json({
      ok: true,
      profileId: profile._id?.toString?.() ?? profile._id,
      fullName: profile.fullName,
      age: profile.age ?? null,
      gender: profile.gender ?? null,
      phone: profile.phone,
      isForeigner: profile.isForeigner,
      aadhaar: profile?.aadhaar?.maskedNumber
        ? { maskedNumber: profile.aadhaar.maskedNumber }
        : null,
      kycDocuments: profile.kycDocuments || [],
      createdAt: profile.createdAt || null,
      updatedAt: profile.updatedAt || null,
    });
  } catch (error) {
    logger.error("Profile fetch failed", {
      requestId: req.requestId,
      profileId: req.params.id,
      name: error?.name,
      message: error?.message,
      stack: error?.stack,
    });
    return next(error);
  }
});

export default router;
