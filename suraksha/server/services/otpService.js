import twilio from "twilio";
import { env } from "../config/env.js";
import { getDb } from "../db/mongo.js";
import { logger } from "../utils/logger.js";

const otpExpiry = 10 * 60 * 1000; // 10 minutes

// Initialize Twilio client
const twilioClient = env.otpMode === "twilio"
  ? twilio(env.twilioAccountSid, env.twilioAuthToken)
  : null;

/**
 * Generate a random 6-digit OTP
 */
function generateOtp() {
  return String(Math.floor(100000 + Math.random() * 900000));
}

/**
 * Send OTP to phone number
 * Supports both real Twilio SMS and mock mode
 */
export async function sendOtp(phone) {
  if (!phone || phone.length < 10) {
    throw new Error("Invalid phone number");
  }

  const otp = generateOtp();
  const expiresAt = new Date(Date.now() + otpExpiry);

  try {
    const db = await getDb();

    // Store OTP in database
    await db.collection("otp_sessions").updateOne(
      { phone },
      {
        $set: {
          otp,
          phone,
          createdAt: new Date(),
          expiresAt,
          attempts: 0,
          verified: false,
        },
      },
      { upsert: true }
    );

    logger.info("OTP stored in database", {
      phone: maskPhone(phone),
      expiresIn: "10 minutes",
    });

    // Send OTP based on mode
    if (env.otpMode === "twilio") {
      await sendTwilioSms(phone, otp);
      logger.info("OTP sent via Twilio", { phone: maskPhone(phone) });
    } else if (env.otpMode === "mock") {
      logger.debug("OTP Mock Mode - OTP for development", {
        phone: maskPhone(phone),
        otp, // Log actual OTP only in dev/mock mode
      });
    } else {
      throw new Error(`Unknown OTP mode: ${env.otpMode}`);
    }

    return {
      ok: true,
      message: "OTP sent successfully",
      phone: maskPhone(phone),
      expiresIn: "10 minutes",
      // In mock mode, return OTP for testing
      ...(env.otpMode === "mock" && { otp }),
    };
  } catch (error) {
    logger.error("Failed to send OTP", {
      phone: maskPhone(phone),
      error: error.message,
    });
    throw error;
  }
}

/**
 * Verify OTP for a phone number
 */
export async function verifyOtp(phone, otp) {
  if (!phone || !otp) {
    throw new Error("Phone and OTP are required");
  }

  if (otp.length !== 6) {
    throw new Error("OTP must be 6 digits");
  }

  try {
    const db = await getDb();

    // Retrieve OTP session
    const session = await db.collection("otp_sessions").findOne({ phone });

    if (!session) {
      logger.warn("OTP session not found", { phone: maskPhone(phone) });
      throw new Error("OTP session expired or not found");
    }

    // Check if OTP is still valid
    if (new Date() > session.expiresAt) {
      logger.warn("OTP expired", { phone: maskPhone(phone) });
      throw new Error("OTP has expired. Please request a new one.");
    }

    // Check attempt limit
    if (session.attempts >= 5) {
      logger.warn("OTP max attempts exceeded", { phone: maskPhone(phone) });
      throw new Error("Too many failed attempts. Please request a new OTP.");
    }

    // Verify OTP
    if (session.otp !== otp) {
      await db.collection("otp_sessions").updateOne(
        { phone },
        { $inc: { attempts: 1 } }
      );
      logger.warn("OTP mismatch", {
        phone: maskPhone(phone),
        attemptsLeft: 5 - (session.attempts + 1),
      });
      throw new Error("Invalid OTP. Please try again.");
    }

    // Mark as verified
    await db.collection("otp_sessions").updateOne(
      { phone },
      {
        $set: {
          verified: true,
          verifiedAt: new Date(),
        },
      }
    );

    logger.info("OTP verified successfully", { phone: maskPhone(phone) });

    return {
      ok: true,
      message: "OTP verified successfully",
      phone: maskPhone(phone),
    };
  } catch (error) {
    logger.error("OTP verification failed", {
      phone: maskPhone(phone),
      error: error.message,
    });
    throw error;
  }
}

/**
 * Get OTP session status
 */
export async function getOtpSession(phone) {
  try {
    const db = await getDb();
    const session = await db.collection("otp_sessions").findOne({ phone });

    if (!session) {
      return null;
    }

    return {
      phone: maskPhone(phone),
      verified: session.verified,
      expiresAt: session.expiresAt,
      attemptsLeft: Math.max(0, 5 - session.attempts),
    };
  } catch (error) {
    logger.error("Failed to get OTP session", { error: error.message });
    throw error;
  }
}

/**
 * Send SMS via Twilio
 */
async function sendTwilioSms(phone, otp) {
  if (!twilioClient) {
    throw new Error("Twilio not configured");
  }

  const message = `Your Suraksha OTP is: ${otp}. Valid for 10 minutes. Do not share with anyone.`;

  try {
    const result = await twilioClient.messages.create({
      body: message,
      from: env.twilioPhoneNumber,
      to: phone.startsWith("+") ? phone : `+91${phone}`,
    });

    logger.debug("Twilio SMS sent", {
      messageSid: result.sid,
      status: result.status,
    });

    return result;
  } catch (error) {
    logger.error("Twilio SMS failed", {
      error: error.message,
      phone: maskPhone(phone),
    });
    throw error;
  }
}

/**
 * Mask phone number for logging
 */
function maskPhone(phone) {
  if (!phone) return "unknown";
  const last4 = phone.slice(-4);
  return `XXX-XXX-${last4}`;
}

/**
 * Clean up expired OTP sessions (run periodically)
 */
export async function cleanupExpiredOtps() {
  try {
    const db = await getDb();
    const result = await db.collection("otp_sessions").deleteMany({
      expiresAt: { $lt: new Date() },
    });

    logger.debug("Cleaned up expired OTP sessions", {
      deletedCount: result.deletedCount,
    });

    return result.deletedCount;
  } catch (error) {
    logger.error("Failed to cleanup OTP sessions", { error: error.message });
  }
}
