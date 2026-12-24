import "server-only";

import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

const ALGORITHM = "aes-256-gcm";
const IV_LENGTH = 12;
const KEY_LENGTH = 32;

const ENCRYPTED_PAYLOAD_VERSION = "aes-256-gcm-v1";

type EncryptedPayload = {
  __encrypted: typeof ENCRYPTED_PAYLOAD_VERSION;
  iv: string;
  authTag: string;
  ciphertext: string;
};

/**
 * Loads and validates the 32-byte notification encryption key.
 */
function getEncryptionKey(): Buffer {
  const configuredKey = process.env.NOTIFICATION_PAYLOAD_ENCRYPTION_KEY;

  if (!configuredKey) {
    throw new Error("NOTIFICATION_PAYLOAD_ENCRYPTION_KEY is not configured.");
  }

  const key = Buffer.from(configuredKey, "base64");

  if (key.length !== KEY_LENGTH || key.toString("base64") !== configuredKey) {
    throw new Error(
      "NOTIFICATION_PAYLOAD_ENCRYPTION_KEY must be a valid base64-encoded 32-byte key.",
    );
  }

  return key;
}

/**
 * Encrypts an email payload before it is stored in the notification outbox.
 */
export function encryptNotificationPayload(
  payload: Record<string, unknown>,
): EncryptedPayload {
  const key = getEncryptionKey();
  const iv = randomBytes(IV_LENGTH);

  const cipher = createCipheriv(ALGORITHM, key, iv);

  const encrypted = Buffer.concat([
    cipher.update(JSON.stringify(payload), "utf8"),
    cipher.final(),
  ]);

  return {
    __encrypted: ENCRYPTED_PAYLOAD_VERSION,
    iv: iv.toString("base64"),
    authTag: cipher.getAuthTag().toString("base64"),
    ciphertext: encrypted.toString("base64"),
  };
}

/**
 * Decrypts an encrypted notification payload.
 *
 * Ordinary existing payloads are returned unchanged.
 * Invalid encrypted payloads throw instead of falling back to plaintext.
 */
export function decryptNotificationPayload(payload: unknown): unknown {
  if (
    typeof payload !== "object" ||
    payload === null ||
    Array.isArray(payload)
  ) {
    return payload;
  }

  const value = payload as Record<string, unknown>;

  if (value.__encrypted !== ENCRYPTED_PAYLOAD_VERSION) {
    return payload;
  }

  if (
    typeof value.iv !== "string" ||
    typeof value.authTag !== "string" ||
    typeof value.ciphertext !== "string"
  ) {
    throw new Error("Encrypted notification payload is malformed.");
  }

  const key = getEncryptionKey();

  const iv = Buffer.from(value.iv, "base64");
  const authTag = Buffer.from(value.authTag, "base64");
  const ciphertext = Buffer.from(value.ciphertext, "base64");

  if (iv.length !== IV_LENGTH || authTag.length !== 16) {
    throw new Error("Encrypted notification payload has invalid parameters.");
  }

  const decipher = createDecipheriv(ALGORITHM, key, iv);

  decipher.setAuthTag(authTag);

  const decrypted = Buffer.concat([
    decipher.update(ciphertext),
    decipher.final(),
  ]);

  return JSON.parse(decrypted.toString("utf8")) as unknown;
}
