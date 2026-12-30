import {
  BadRequestException,
  Inject,
  Injectable,
  ServiceUnavailableException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { OtpPurpose, OtpRequestResponse } from "@simex/types";
import { randomBytes } from "node:crypto";
import {
  generateNumericOtp,
  hashIdentifier,
  hashOtpCode,
  verifyOtpHash,
} from "../../common/security/crypto.util";
import { RedisService } from "../../infrastructure/redis.service";

const OTP_TTL_SECONDS = 300;
const OTP_MAX_ATTEMPTS = 5;

interface StoredOtpRecord {
  salt: string;
  codeHash: string;
  attempts: number;
}

@Injectable()
export class OtpService {
  constructor(
    @Inject(ConfigService) private readonly configService: ConfigService,
    @Inject(RedisService) private readonly redisService: RedisService
  ) {}

  private buildKey(purpose: OtpPurpose, identifier: string): string {
    return `simex:otp:${purpose}:${hashIdentifier(identifier)}`;
  }

  private async getRedis() {
    try {
      const client = this.redisService.getClient();
      if (client.status === "wait") {
        await client.connect();
      }
      return client;
    } catch {
      throw new ServiceUnavailableException({
        code: "OTP_STORE_UNAVAILABLE",
        message: "Verification service is temporarily unavailable.",
      });
    }
  }

  async issueOtp(identifier: string, purpose: OtpPurpose): Promise<OtpRequestResponse> {
    const code = generateNumericOtp();
    const salt = randomBytes(12).toString("hex");
    const payload: StoredOtpRecord = {
      salt,
      codeHash: hashOtpCode(code, salt),
      attempts: 0,
    };

    const redis = await this.getRedis();
    await redis.set(this.buildKey(purpose, identifier), JSON.stringify(payload), "EX", OTP_TTL_SECONDS);

    const channel = identifier.startsWith("+") ? "SMS" : "EMAIL";
    const nodeEnv = this.configService.get<string>("NODE_ENV") ?? "development";

    return {
      accepted: true,
      purpose,
      channel,
      expiresInSeconds: OTP_TTL_SECONDS,
      ...(nodeEnv !== "production" ? { devOtpPreview: code } : {}),
    };
  }

  async verifyOtp(identifier: string, purpose: OtpPurpose, code: string): Promise<void> {
    const redis = await this.getRedis();
    const key = this.buildKey(purpose, identifier);
    const raw = await redis.get(key);

    if (!raw) {
      throw new BadRequestException({
        code: "OTP_EXPIRED_OR_MISSING",
        message: "OTP has expired or was not requested.",
      });
    }

    let record: StoredOtpRecord;
    try {
      record = JSON.parse(raw) as StoredOtpRecord;
    } catch {
      await redis.del(key);
      throw new BadRequestException({
        code: "OTP_INVALID",
        message: "Verification state was corrupted. Request a new OTP.",
      });
    }

    if (record.attempts >= OTP_MAX_ATTEMPTS) {
      await redis.del(key);
      throw new BadRequestException({
        code: "OTP_MAX_ATTEMPTS",
        message: "Maximum OTP attempts exceeded. Please request a new code.",
      });
    }

    const valid = verifyOtpHash(code, record.salt, record.codeHash);
    if (!valid) {
      const nextAttempts = record.attempts + 1;
      if (nextAttempts >= OTP_MAX_ATTEMPTS) {
        await redis.del(key);
      } else {
        const ttl = await redis.ttl(key);
        const keepTtl = ttl > 0 ? ttl : OTP_TTL_SECONDS;
        await redis.set(key, JSON.stringify({ ...record, attempts: nextAttempts }), "EX", keepTtl);
      }
      throw new BadRequestException({
        code: "OTP_MISMATCH",
        message: "Invalid OTP code.",
      });
    }

    await redis.del(key);
  }
}
