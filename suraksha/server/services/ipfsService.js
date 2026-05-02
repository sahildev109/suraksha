import axios from "axios";
import FormData from "form-data";
import crypto from "crypto";
import { promises as fs } from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

function isConnectionRefused(error) {
  return error?.code === "ECONNREFUSED" || error?.cause?.code === "ECONNREFUSED";
}

async function uploadToMockIpfs(buffer, fileName) {
  const hash = crypto.createHash("sha256").update(buffer).digest("hex");
  const mockCid = `mock-${hash.slice(0, 46)}`;
  const folder = path.join(__dirname, "..", "storage", "mock-ipfs");
  const ext = path.extname(fileName || "");
  const safeName = `${mockCid}${ext}`;

  await fs.mkdir(folder, { recursive: true });
  await fs.writeFile(path.join(folder, safeName), buffer);

  logger.warn("Using mock IPFS storage", {
    fileName,
    mockCid,
    path: path.join(folder, safeName),
  });

  return mockCid;
}

async function uploadToLocalIpfs(buffer, fileName) {
  logger.debug("Trying local IPFS upload", {
    fileName,
    localIpfsApiUrl: env.localIpfsApiUrl,
  });

  const form = new FormData();
  form.append("file", buffer, fileName);

  const response = await axios.post(`${env.localIpfsApiUrl}/api/v0/add?pin=true`, form, {
    headers: form.getHeaders(),
    maxBodyLength: Infinity,
  });

  if (!response?.data?.Hash) {
    throw new Error("Local IPFS upload succeeded but CID was missing.");
  }

  logger.debug("Local IPFS upload success", {
    fileName,
    cid: response.data.Hash,
  });

  return response.data.Hash;
}

async function uploadToPinata(buffer, fileName) {
  if (!env.pinataJwt) {
    throw new Error("PINATA_JWT is required for pinata mode.");
  }

  const form = new FormData();
  form.append("file", buffer, fileName);

  logger.debug("Trying Pinata IPFS upload", {
    fileName,
    hasPinataJwt: Boolean(env.pinataJwt),
  });

  const response = await axios.post("https://api.pinata.cloud/pinning/pinFileToIPFS", form, {
    headers: {
      Authorization: `Bearer ${env.pinataJwt}`,
      ...form.getHeaders(),
    },
    maxBodyLength: Infinity,
  });

  if (!response?.data?.IpfsHash) {
    throw new Error("Pinata upload succeeded but CID was missing.");
  }

  logger.debug("Pinata IPFS upload success", {
    fileName,
    cid: response.data.IpfsHash,
  });

  return response.data.IpfsHash;
}

export async function uploadBufferToIpfs({ buffer, fileName }) {
  if (!buffer || !fileName) {
    throw new Error("Both file buffer and fileName are required.");
  }

  logger.info("IPFS upload started", {
    fileName,
    ipfsMode: env.ipfsMode,
    allowIpfsMockFallback: env.allowIpfsMockFallback,
  });

  if (env.ipfsMode === "pinata") {
    return uploadToPinata(buffer, fileName);
  }

  if (env.ipfsMode === "mock") {
    return uploadToMockIpfs(buffer, fileName);
  }

  if (env.ipfsMode === "auto") {
    try {
      return await uploadToLocalIpfs(buffer, fileName);
    } catch (error) {
      logger.warn("Local IPFS failed in auto mode", {
        fileName,
        code: error?.code,
        causeCode: error?.cause?.code,
        message: error?.message,
      });

      if (!isConnectionRefused(error)) {
        throw error;
      }

      if (env.pinataJwt) {
        logger.info("Falling back to Pinata", { fileName });
        return uploadToPinata(buffer, fileName);
      }

      logger.info("Falling back to mock IPFS", { fileName });
      return uploadToMockIpfs(buffer, fileName);
    }
  }

  if (env.ipfsMode === "local") {
    try {
      return await uploadToLocalIpfs(buffer, fileName);
    } catch (error) {
      logger.warn("Local IPFS failed in local mode", {
        fileName,
        code: error?.code,
        causeCode: error?.cause?.code,
        message: error?.message,
        allowIpfsMockFallback: env.allowIpfsMockFallback,
      });

      if (!isConnectionRefused(error) || !env.allowIpfsMockFallback) {
        throw error;
      }

      logger.info("Falling back to mock IPFS from local mode", { fileName });
      return uploadToMockIpfs(buffer, fileName);
    }
  }

  return uploadToLocalIpfs(buffer, fileName);
}
