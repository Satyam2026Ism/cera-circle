import crypto from "crypto";

const ENCRYPTION_VERSION = "v1";

function getEncryptionKeyBuffer(): Buffer {
  const raw =
    process.env.INTEGRATION_ENCRYPTION_KEY?.trim() ||
    process.env.BETTER_AUTH_SECRET?.trim();

  if (!raw) {
    throw new Error(
      "INTEGRATION_ENCRYPTION_KEY is not configured on the server."
    );
  }

  // Support 64-char hex directly, or base64 32-byte key, or SHA-256 fallback derivation of secret
  if (/^[0-9a-fA-F]{64}$/.test(raw)) {
    return Buffer.from(raw, "hex");
  }
  const b64 = Buffer.from(raw, "base64");
  if (b64.length === 32) {
    return b64;
  }
  return crypto.createHash("sha256").update(raw).digest();
}

export function isEncryptionConfigured(): boolean {
  return Boolean(process.env.INTEGRATION_ENCRYPTION_KEY?.trim());
}

/**
 * Encrypts sensitive OAuth token payloads with AES-256-GCM before DB persistence.
 * Never return the resulting string or decrypted tokens to client APIs or AI prompts.
 */
export function encryptTokensJson(payload: Record<string, unknown>): string {
  const key = getEncryptionKeyBuffer();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv("aes-256-gcm", key, iv);
  const plaintext = JSON.stringify(payload);
  const encrypted = Buffer.concat([
    cipher.update(plaintext, "utf8"),
    cipher.final(),
  ]);
  const tag = cipher.getAuthTag();
  return [
    ENCRYPTION_VERSION,
    iv.toString("base64"),
    tag.toString("base64"),
    encrypted.toString("base64"),
  ].join(":");
}

export function decryptTokensJson<T extends Record<string, unknown>>(
  stored: string
): T {
  if (!stored || !stored.trim()) {
    return {} as T;
  }
  const parts = stored.split(":");
  if (parts.length !== 4 || parts[0] !== ENCRYPTION_VERSION) {
    throw new Error("Unsupported or corrupted integration token envelope");
  }
  const [, ivB64, tagB64, cipherB64] = parts;
  const key = getEncryptionKeyBuffer();
  const decipher = crypto.createDecipheriv(
    "aes-256-gcm",
    key,
    Buffer.from(ivB64, "base64")
  );
  decipher.setAuthTag(Buffer.from(tagB64, "base64"));
  const decrypted = Buffer.concat([
    decipher.update(Buffer.from(cipherB64, "base64")),
    decipher.final(),
  ]);
  return JSON.parse(decrypted.toString("utf8")) as T;
}

export function signOAuthState(payload: Record<string, unknown>): string {
  const key = getEncryptionKeyBuffer();
  const encoded = Buffer.from(JSON.stringify(payload), "utf8").toString(
    "base64url"
  );
  const sig = crypto
    .createHmac("sha256", key)
    .update(encoded)
    .digest("base64url");
  return `${encoded}.${sig}`;
}

export function verifyOAuthState<T extends Record<string, unknown>>(
  token: string
): T | null {
  const [encoded, sig] = token.split(".");
  if (!encoded || !sig) return null;
  const key = getEncryptionKeyBuffer();
  const expectedSig = crypto
    .createHmac("sha256", key)
    .update(encoded)
    .digest("base64url");
  const sigBuf = Buffer.from(sig);
  const expectedBuf = Buffer.from(expectedSig);
  if (
    sigBuf.length !== expectedBuf.length ||
    !crypto.timingSafeEqual(sigBuf, expectedBuf)
  ) {
    return null;
  }
  try {
    return JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8")
    ) as T;
  } catch {
    return null;
  }
}
