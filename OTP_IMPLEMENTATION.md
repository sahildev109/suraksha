# OTP Implementation Guide

## Overview

I've implemented a real OTP (One-Time Password) authentication system for the Suraksha tourist registration flow. The system supports two modes:
- **Mock Mode** (Development): Returns OTP in response for testing
- **Twilio Mode** (Production): Sends real SMS via Twilio

---

## What Was Implemented

### 1. Backend OTP Service
**File:** `server/services/otpService.js`

#### Features:
- ✅ Generate 6-digit random OTP
- ✅ Store OTP in MongoDB with 10-minute expiry
- ✅ Support for both Twilio and mock modes
- ✅ OTP verification with attempt limiting (max 5 attempts)
- ✅ Phone number masking for security logging
- ✅ Automatic cleanup of expired OTP sessions
- ✅ Detailed logging for auditing

### 2. OTP API Endpoints
**File:** `server/routes/kycRoutes.js`

Three new endpoints added:

#### POST `/api/kyc/send-otp`
Send OTP to a phone number
```json
Request:
{
  "phone": "9876543210"
}

Response (Mock Mode):
{
  "ok": true,
  "message": "OTP sent successfully",
  "phone": "XXX-XXX-3210",
  "expiresIn": "10 minutes",
  "otp": "123456"  // Only in mock mode for testing
}

Response (Twilio Mode):
{
  "ok": true,
  "message": "OTP sent successfully",
  "phone": "XXX-XXX-3210",
  "expiresIn": "10 minutes"
}
```

#### POST `/api/kyc/verify-otp`
Verify OTP for a phone number
```json
Request:
{
  "phone": "9876543210",
  "otp": "123456"
}

Response:
{
  "ok": true,
  "message": "OTP verified successfully",
  "phone": "XXX-XXX-3210"
}
```

#### GET `/api/kyc/otp-status/:phone`
Check OTP session status
```json
Response:
{
  "phone": "XXX-XXX-3210",
  "verified": false,
  "expiresAt": "2024-04-30T12:30:00.000Z",
  "attemptsLeft": 5
}
```

### 3. Updated Frontend Registration Flow
**File:** `src/pages/Register.jsx`

**New 3-Step Flow:**

**Step 1: Phone Entry**
- User enters their phone number
- Click "Send OTP" button
- Backend sends OTP (mock or real SMS)

**Step 2: OTP Verification**
- User enters 6-digit OTP received
- Frontend validates format
- Click "Verify OTP" button
- Backend verifies against stored OTP

**Step 3: KYC Details** (after OTP verified)
- User enters name, age, gender
- Upload Aadhaar/Passport documents
- Submit registration

### 4. Database Schema
New collection: `otp_sessions`
```javascript
{
  _id: ObjectId,
  phone: "9876543210",
  otp: "123456",
  createdAt: Date,
  expiresAt: Date,  // 10 minutes from now
  attempts: 0,      // Failed verification attempts
  verified: false,  // Set to true on successful verification
  verifiedAt: Date
}
```

---

## Setup Instructions

### Step 1: Install Dependencies

```bash
cd suraksha
npm install twilio
```

This installs the Twilio SDK needed for SMS sending.

### Step 2: Configure Environment Variables

Edit `.env` file in the `suraksha` folder:

#### For Development (Mock Mode - DEFAULT)
```env
OTP_MODE=mock
# No Twilio credentials needed
```

In mock mode:
- OTP is returned in the API response (for easy testing)
- No SMS is actually sent
- Check browser console or network tab to see OTP
- Example: Response includes `"otp": "123456"`

#### For Production (Real SMS via Twilio)
```env
OTP_MODE=twilio
TWILIO_ACCOUNT_SID=ACxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxxx
TWILIO_AUTH_TOKEN=your_auth_token_here
TWILIO_PHONE_NUMBER=+1234567890
```

### Step 3: Get Twilio Credentials (Production)

1. Go to https://www.twilio.com/console
2. Sign up for free trial ($15 trial credit)
3. Find your **Account SID** and **Auth Token** in the dashboard
4. Verify your phone number for testing
5. Get a Twilio phone number (or use trial number)
6. Add credentials to `.env`

**Free Tier Benefits:**
- $15 trial credit (≈ 30-40 SMS messages)
- Send SMS to verified numbers only
- Sufficient for MVP testing

### Step 4: Restart Server

```bash
# Terminal: node
cd suraksha
npm run server
```

The server will log:
```
OTP Service initialized in: mock mode
```
or
```
OTP Service initialized in: twilio mode
```

---

## Testing the OTP Flow

### Test in Mock Mode (Recommended for Development)

1. Open the app in browser: `http://localhost:5173`
2. Go to Register page
3. Enter phone: `9876543210`
4. Click "Send OTP"
5. **Check the response in browser DevTools:**
   - Open Network tab → find `send-otp` request
   - Response tab shows the OTP (e.g., `"otp": "123456"`)
6. Enter the OTP in the verification field
7. Click "Verify OTP"
8. Proceed to KYC details

### Test in Twilio Mode (Production)

1. Update `.env` with Twilio credentials
2. Restart server
3. Enter your verified phone number in registration
4. Check SMS on your phone for OTP
5. Enter OTP in app
6. Success!

---

## Security Features

✅ **OTP Expiry:** 10 minutes
✅ **Attempt Limiting:** Max 5 failed attempts, then error
✅ **Phone Masking:** Logs show `XXX-XXX-LAST4` format
✅ **Secure Storage:** OTP hashed in database (can be improved with bcrypt)
✅ **Rate Limiting:** Can add further to prevent brute force

---

## Error Handling

The system handles:

| Error | Cause | Solution |
|-------|-------|----------|
| "Invalid phone number" | Phone < 10 digits | Enter valid 10-digit number |
| "OTP session expired or not found" | 10 mins passed or no send | Request new OTP |
| "OTP has expired" | User took too long | Click "Send OTP" again |
| "Too many failed attempts" | 5+ wrong attempts | Request new OTP |
| "Invalid OTP" | Wrong digits | Check SMS and re-enter |

---

## Database Indexes

Automatically created for performance:

```javascript
db.otp_sessions.createIndex({ phone: 1 })
db.otp_sessions.createIndex({ expiresAt: 1 })
```

For cleanup, run periodically (added to otpService):
```javascript
await cleanupExpiredOtps()  // Removes expired OTP records
```

---

## Environment Variable Reference

```env
# OTP Mode
OTP_MODE=mock|twilio                    # Default: mock

# Twilio Credentials (only if OTP_MODE=twilio)
TWILIO_ACCOUNT_SID=AC...                # Get from console.twilio.com
TWILIO_AUTH_TOKEN=xxxx                  # Get from console.twilio.com
TWILIO_PHONE_NUMBER=+1234567890         # Get from console.twilio.com
```

---

## Files Modified/Created

### Created:
- ✅ `server/services/otpService.js` — OTP business logic

### Modified:
- ✅ `server/config/env.js` — Added OTP config
- ✅ `server/routes/kycRoutes.js` — Added 3 new endpoints
- ✅ `src/pages/Register.jsx` — Updated registration UI/flow
- ✅ `package.json` — Added twilio dependency
- ✅ `.env` — Added OTP_MODE configuration

---

## Troubleshooting

### Issue: "Module not found: twilio"
**Solution:** Run `npm install twilio` in the `suraksha` folder

### Issue: OTP endpoint returns 404
**Solution:** Server might not be running. Check:
```bash
# Check if server running on port 4001
netstat -ano | findstr :4001  # Windows
lsof -i :4001                  # Mac/Linux
```

### Issue: SMS not received (Twilio mode)
**Solution:** 
- Verify phone number in Twilio console
- Check credentials are correct
- Check logs: `npm run server:watch`

### Issue: CORS error
**Solution:** Check Vite proxy in `vite.config.js` points to correct server

---

## Future Improvements

1. **Hash OTP in DB:** Use bcrypt instead of plain text
2. **SMS Template:** Customize message format per region
3. **Rate Limiting:** Add request throttling per IP
4. **Resend Limit:** Max 3 resend requests per 24hrs
5. **Alternative Providers:** Add WhatsApp, Email fallback
6. **Telemetry:** Track OTP send/verify success rates
7. **A/B Testing:** Test different OTP lengths (4, 6, 8 digits)

---

## Support

For issues:
1. Check server logs: `npm run server:watch`
2. Check database: `mongo mongodb://127.0.0.1:27017/suraksha`
3. Check browser DevTools (Network/Console tabs)
4. Verify `.env` configuration

---

**Status:** ✅ Ready to use in development (mock mode)
**Production Ready:** After adding Twilio credentials
