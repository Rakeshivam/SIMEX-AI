import {
  Inject,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import type { AuthTokenPair, UserRole } from "@simex/types";
import * as jwt from "jsonwebtoken";
import { randomUUID } from "node:crypto";
import { parseTtlSeconds } from "../../common/security/crypto.util";
import { PrismaService } from "../../infrastructure/prisma.service";
import { RedisService } from "../../infrastructure/redis.service";

interface RefreshJwtClaims {
  sub: string;
  fid: string;
  jti: string;
  typ: "refresh";
}

@Injectable()
export class SessionTokenService {
  constructor(
    @Inject(ConfigService) private readonly configService: ConfigService,
    @Inject(RedisService) private readonly redisService: RedisService,
    @Inject(PrismaService) private readonly prisma: PrismaService
  ) {}

  private getSecrets() {
    const accessSecret =
      this.configService.get<string>("JWT_ACCESS_SECRET") ??
      "dev_only_replace_with_min_32_char_access_secret_key";
    const refreshSecret =
      this.configService.get<string>("JWT_REFRESH_SECRET") ??
      "dev_only_replace_with_min_32_char_refresh_secret_key";
    const accessTtl = this.configService.get<string>("JWT_ACCESS_TTL") ?? "15m";
    const refreshTtl = this.configService.get<string>("JWT_REFRESH_TTL") ?? "30d";
    return {
      accessSecret,
      refreshSecret,
      accessSeconds: parseTtlSeconds(accessTtl, 900),
      refreshSeconds: parseTtlSeconds(refreshTtl, 30 * 86400),
    };
  }

  private async ensureRedis() {
    try {
      const client = this.redisService.getClient();
      if (client.status === "wait") {
        await client.connect();
      }
      return client;
    } catch {
      throw new ServiceUnavailableException({
        code: "SESSION_STORE_UNAVAILABLE",
        message: "Session store is currently unavailable. Please retry.",
      });
    }
  }

  async issueTokenPair(userId: string, role: UserRole, existingFamilyId?: string): Promise<AuthTokenPair> {
    const { accessSecret, refreshSecret, accessSeconds, refreshSeconds } = this.getSecrets();
    const fid = existingFamilyId ?? randomUUID();
    const accessJti = randomUUID();
    const refreshJti = randomUUID();

    const redis = await this.ensureRedis();
    try {
      await redis.set(`simex:rt:${fid}`, refreshJti, "EX", refreshSeconds);
    } catch {
      throw new ServiceUnavailableException({
        code: "SESSION_STORE_UNAVAILABLE",
        message: "Could not persist session state. Please retry.",
      });
    }

    const accessToken = jwt.sign(
      { sub: userId, role, jti: accessJti, typ: "access" },
      accessSecret,
      { expiresIn: accessSeconds }
    );

    const refreshToken = jwt.sign(
      { sub: userId, fid, jti: refreshJti, typ: "refresh" },
      refreshSecret,
      { expiresIn: refreshSeconds }
    );

    return {
      tokenType: "Bearer",
      accessToken,
      refreshToken,
      expiresInSeconds: accessSeconds,
    };
  }

  async rotateRefreshToken(refreshToken: string): Promise<AuthTokenPair> {
    const { refreshSecret } = this.getSecrets();

    let decoded: RefreshJwtClaims;
    try {
      decoded = jwt.verify(refreshToken, refreshSecret) as RefreshJwtClaims;
    } catch {
      throw new UnauthorizedException({
        code: "INVALID_REFRESH_TOKEN",
        message: "Refresh token is expired or invalid.",
      });
    }

    if (!decoded || decoded.typ !== "refresh" || !decoded.sub || !decoded.fid || !decoded.jti) {
      throw new UnauthorizedException({
        code: "INVALID_REFRESH_TOKEN",
        message: "Malformed refresh token.",
      });
    }

    const redis = await this.ensureRedis();
    const key = `simex:rt:${decoded.fid}`;
    const activeJti = await redis.get(key);

    if (!activeJti) {
      throw new UnauthorizedException({
        code: "SESSION_REVOKED",
        message: "Session has expired or been logged out.",
      });
    }

    if (activeJti !== decoded.jti) {
      // Reuse of a rotated-out refresh token indicates theft; revoke entire token family.
      await redis.del(key);
      throw new UnauthorizedException({
        code: "TOKEN_REUSE_DETECTED",
        message: "Refresh token reuse detected. Session family has been revoked.",
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, role: true, status: true, deletedAt: true },
    });

    if (!user || user.deletedAt || user.status !== "ACTIVE") {
      await redis.del(key);
      throw new UnauthorizedException({
        code: "ACCOUNT_INACTIVE",
        message: "User account is inactive.",
      });
    }

    return this.issueTokenPair(user.id, user.role, decoded.fid);
  }

  async revokeRefreshToken(refreshToken: string | undefined, expectedUserId: string): Promise<void> {
    if (!refreshToken) return;
    const { refreshSecret } = this.getSecrets();
    try {
      const decoded = jwt.verify(refreshToken, refreshSecret) as RefreshJwtClaims;
      if (decoded?.typ === "refresh" && decoded.fid && decoded.sub === expectedUserId) {
        const redis = await this.ensureRedis();
        await redis.del(`simex:rt:${decoded.fid}`);
      }
    } catch {
      // Logout remains idempotent even if refresh token already expired
    }
  }
}
