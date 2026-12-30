import { createHash, randomBytes, randomInt, scryptSync, timingSafeEqual } from "node:crypto";

const SCRYPT_KEYLEN = 64;

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, SCRYPT_KEYLEN).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") {
    return false;
  }
  const [, salt, expectedHex] = parts;
  if (!salt || !expectedHex) return false;
  const expectedBuf = Buffer.from(expectedHex, "hex");
  const actualBuf = scryptSync(password, salt, expectedBuf.length);
  if (expectedBuf.length !== actualBuf.length) return false;
  return timingSafeEqual(expectedBuf, actualBuf);
}

export function generateNumericOtp(): string {
  return randomInt(100000, 1000000).toString();
}

export function hashOtpCode(code: string, salt: string): string {
  return createHash("sha256").update(`${salt}:${code}`).digest("hex");
}

export function verifyOtpHash(code: string, salt: string, expectedHex: string): boolean {
  const actualBuf = Buffer.from(hashOtpCode(code, salt), "hex");
  const expectedBuf = Buffer.from(expectedHex, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return timingSafeEqual(actualBuf, expectedBuf);
}

export function hashIdentifier(identifier: string): string {
  return createHash("sha256").update(identifier.trim().toLowerCase()).digest("hex");
}

export function hashClientIp(ip: string | undefined): string | undefined {
  if (!ip || ip.trim().length === 0) return undefined;
  return createHash("sha256").update(ip.trim()).digest("hex");
}

export function parseTtlSeconds(ttl: string, fallbackSeconds = 900): number {
  const m = /^(\d+)([smhd])$/i.exec(ttl.trim());
  if (!m) return fallbackSeconds;
  const val = Number(m[1]);
  const unit = m[2]?.toLowerCase();
  if (unit === "s") return val;
  if (unit === "m") return val * 60;
  if (unit === "h") return val * 3600;
  if (unit === "d") return val * 86400;
  return fallbackSeconds;
}
