import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";
import { env } from "@/lib/env";

const ENCRYPTION_ALGORITHM = "aes-256-gcm";
const IV_BYTES = 12;
const KEY_BYTES = 32;

function getEncryptionKey(): Buffer {
  const key = Buffer.from(env.ENCRYPTION_KEY ?? "", "base64");
  if (key.length !== KEY_BYTES) {
    throw new Error(
      "ENCRYPTION_KEY must be base64 for exactly 32 random bytes.",
    );
  }
  return key;
}

export function hasValidEncryptionKey(): boolean {
  const encoded = env.ENCRYPTION_KEY?.trim() ?? "";
  const key = Buffer.from(encoded, "base64");
  return key.length === KEY_BYTES && key.toString("base64") === encoded;
}

export function encryptResumePayload(payload: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv(ENCRYPTION_ALGORITHM, getEncryptionKey(), iv);
  const ciphertext = Buffer.concat([
    cipher.update(payload, "utf8"),
    cipher.final(),
  ]);
  const authTag = cipher.getAuthTag();

  return [
    "v1",
    iv.toString("base64"),
    authTag.toString("base64"),
    ciphertext.toString("base64"),
  ].join(".");
}

export function decryptResumePayload(encryptedPayload: string): string {
  const [version, encodedIv, encodedTag, encodedCiphertext, extra] =
    encryptedPayload.split(".");
  if (
    version !== "v1" ||
    !encodedIv ||
    !encodedTag ||
    !encodedCiphertext ||
    extra
  ) {
    throw new Error("Encrypted resume payload has an invalid format.");
  }

  try {
    const iv = Buffer.from(encodedIv, "base64");
    const authTag = Buffer.from(encodedTag, "base64");
    const ciphertext = Buffer.from(encodedCiphertext, "base64");
    if (iv.length !== IV_BYTES || authTag.length !== 16) {
      throw new Error("Invalid encryption parameters.");
    }

    const decipher = createDecipheriv(
      ENCRYPTION_ALGORITHM,
      getEncryptionKey(),
      iv,
    );
    decipher.setAuthTag(authTag);
    return Buffer.concat([
      decipher.update(ciphertext),
      decipher.final(),
    ]).toString("utf8");
  } catch {
    throw new Error("Encrypted resume payload could not be decrypted.");
  }
}
