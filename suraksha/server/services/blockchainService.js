import { ethers } from "ethers";
import { env } from "../config/env.js";
import { logger } from "../utils/logger.js";

const registryAbi = [
  "function anchorDocument(bytes32 docHash,string cid,string docType,string subjectRef) external",
];

let contract;

function getContract() {
  if (contract) {
    logger.debug("Reusing blockchain contract instance");
    return contract;
  }

  const ready = env.rpcUrl && env.chainPrivateKey && env.registryContractAddress;
  if (!ready) {
    logger.warn("Blockchain config incomplete; anchoring disabled", {
      hasRpcUrl: Boolean(env.rpcUrl),
      hasChainPrivateKey: Boolean(env.chainPrivateKey),
      hasRegistryContractAddress: Boolean(env.registryContractAddress),
    });
    return null;
  }

  const provider = new ethers.JsonRpcProvider(env.rpcUrl);
  const signer = new ethers.Wallet(env.chainPrivateKey, provider);
  contract = new ethers.Contract(env.registryContractAddress, registryAbi, signer);

  logger.info("Blockchain contract initialized", {
    registryContractAddress: env.registryContractAddress,
  });

  return contract;
}

export function toDocHashHex(value) {
  return ethers.keccak256(ethers.toUtf8Bytes(value));
}

export async function anchorDocumentHash({ docHashHex, cid, docType, subjectRef }) {
  logger.info("Anchor request started", {
    docType,
    cid,
    subjectRef,
    docHashHex,
  });

  const registry = getContract();

  if (!registry) {
    return {
      anchored: false,
      reason: "Blockchain config not set. Saved CID and hash in MongoDB only.",
    };
  }

  const tx = await registry.anchorDocument(docHashHex, cid, docType, subjectRef);
  logger.info("Anchor tx submitted", {
    docType,
    txHash: tx.hash,
  });

  const receipt = await tx.wait();

  logger.info("Anchor tx confirmed", {
    docType,
    txHash: tx.hash,
    blockNumber: receipt?.blockNumber || null,
  });

  return {
    anchored: true,
    txHash: tx.hash,
    blockNumber: receipt?.blockNumber || null,
  };
}
