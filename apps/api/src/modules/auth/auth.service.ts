import {
  ConflictException,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import type {
  AuthSessionResponse,
  ConsentRecordSummary,
  OtpRequestResponse,
} from "@simex/types";
import type {
  ConsentSubmissionInput,
  LoginRequestInput,
  OtpRequestInput,
  OtpVerifyInput,
  RegisterRequestInput,
} from "@simex/validation";
import { hashClientIp, hashPassword, verifyPassword } from "../../common/security/crypto.util";
import { PrismaService } from "../../infrastructure/prisma.service";
import { ProfilesService } from "../profiles/profiles.service";
import { OtpService } from "./otp.service";
import { SessionTokenService } from "./session-token.service";

function parseIdentifier(identifier: string): { email?: string; phoneE164?: string } {
  const trimmed = identifier.trim();
  if (trimmed.startsWith("+")) {
    return { phoneE164: trimmed };
  }
  return { email: trimmed.toLowerCase() };
}

@Injectable()
export class AuthService {
  constructor(
    @Inject(PrismaService) private readonly prisma: PrismaService,
    @Inject(ProfilesService) private readonly profilesService: ProfilesService,
    @Inject(SessionTokenService) private readonly sessionTokenService: SessionTokenService,
    @Inject(OtpService) private readonly otpService: OtpService
  ) {}

  private async buildSession(userId: string): Promise<AuthSessionResponse> {
    const profile = await this.profilesService.getProfileSummaryByUserId(userId);
    const tokens = await this.sessionTokenService.issueTokenPair(userId, profile.role);

    return {
      user: {
        id: profile.userId,
        email: profile.email,
        phoneE164: profile.phoneE164,
        role: profile.role,
        status: "ACTIVE",
        isMinor: profile.isMinor,
        requiresGuardianConsent: profile.requiresGuardianConsent,
      },
      profile,
      tokens,
    };
  }

  async register(input: RegisterRequestInput, clientIp?: string): Promise<AuthSessionResponse> {
    if (input.email) {
      const existingEmail = await this.prisma.user.findUnique({ where: { email: input.email } });
      if (existingEmail) {
        throw new ConflictException({
          code: "EMAIL_ALREADY_REGISTERED",
          message: "An account with this email already exists.",
        });
      }
    }

    if (input.phoneE164) {
      const existingPhone = await this.prisma.user.findUnique({ where: { phoneE164: input.phoneE164 } });
      if (existingPhone) {
        throw new ConflictException({
          code: "PHONE_ALREADY_REGISTERED",
          message: "An account with this phone number already exists.",
        });
      }
    }

    const ipHash = hashClientIp(clientIp);
    const passwordHash = hashPassword(input.password);

    const createdUser = await this.prisma.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          email: input.email ?? null,
          phoneE164: input.phoneE164 ?? null,
          passwordHash,
          dateOfBirthYear: input.dateOfBirthYear ?? null,
        },
      });

      await tx.learnerProfile.create({
        data: {
          userId: user.id,
          displayName: input.displayName,
          preferredLanguage: input.preferredLanguage,
        },
      });

      const consentsToInsert: Array<{
        userId: string;
        consentType: "TERMS" | "PRIVACY" | "MINOR_GUARDIAN";
        version: string;
        granted: boolean;
        guardianContact?: string;
        ipHash?: string;
      }> = [
        { userId: user.id, consentType: "TERMS", version: input.acceptTermsVersion, granted: true, ipHash },
        { userId: user.id, consentType: "PRIVACY", version: input.acceptPrivacyVersion, granted: true, ipHash },
      ];

      if (input.guardianContact) {
        consentsToInsert.push({
          userId: user.id,
          consentType: "MINOR_GUARDIAN",
          version: input.acceptPrivacyVersion,
          granted: true,
          guardianContact: input.guardianContact,
          ipHash,
        });
      }

      await tx.userConsent.createMany({ data: consentsToInsert });
      return user;
    });

    return this.buildSession(createdUser.id);
  }

  async login(input: LoginRequestInput): Promise<AuthSessionResponse> {
    const lookup = parseIdentifier(input.identifier);
    const user = await this.prisma.user.findFirst({
      where: lookup.email ? { email: lookup.email } : { phoneE164: lookup.phoneE164 },
    });

    if (!user || !user.passwordHash || user.deletedAt) {
      throw new UnauthorizedException({
        code: "INVALID_CREDENTIALS",
        message: "Invalid login credentials.",
      });
    }

    if (user.status !== "ACTIVE") {
      throw new UnauthorizedException({
        code: "ACCOUNT_SUSPENDED",
        message: "This account is not active.",
      });
    }

    if (!verifyPassword(input.password, user.passwordHash)) {
      throw new UnauthorizedException({
        code: "INVALID_CREDENTIALS",
        message: "Invalid login credentials.",
      });
    }

    return this.buildSession(user.id);
  }

  requestOtp(input: OtpRequestInput): Promise<OtpRequestResponse> {
    return this.otpService.issueOtp(input.identifier, input.purpose);
  }

  async verifyOtp(input: OtpVerifyInput, clientIp?: string): Promise<AuthSessionResponse> {
    await this.otpService.verifyOtp(input.identifier, input.purpose, input.code);

    const lookup = parseIdentifier(input.identifier);
    let user = await this.prisma.user.findFirst({
      where: lookup.email ? { email: lookup.email } : { phoneE164: lookup.phoneE164 },
    });

    if (!user) {
      const ipHash = hashClientIp(clientIp);
      user = await this.prisma.$transaction(async (tx) => {
        const created = await tx.user.create({
          data: {
            email: lookup.email ?? null,
            phoneE164: lookup.phoneE164 ?? null,
            dateOfBirthYear: input.dateOfBirthYear ?? null,
          },
        });
        await tx.learnerProfile.create({
          data: {
            userId: created.id,
            displayName: input.displayName ?? (lookup.email?.split("@")[0] || "SIMEX Learner"),
            preferredLanguage: input.preferredLanguage ?? "en",
          },
        });
        await tx.userConsent.createMany({
          data: [
            { userId: created.id, consentType: "TERMS", version: "2026.1", granted: true, ipHash },
            { userId: created.id, consentType: "PRIVACY", version: "2026.1", granted: true, ipHash },
          ],
        });
        return created;
      });
    } else if (user.deletedAt || user.status !== "ACTIVE") {
      throw new UnauthorizedException({
        code: "ACCOUNT_SUSPENDED",
        message: "This account is not active.",
      });
    }

    return this.buildSession(user.id);
  }

  refresh(refreshToken: string) {
    return this.sessionTokenService.rotateRefreshToken(refreshToken);
  }

  async logout(userId: string, refreshToken?: string): Promise<{ loggedOut: true }> {
    await this.sessionTokenService.revokeRefreshToken(refreshToken, userId);
    return { loggedOut: true };
  }

  async submitConsent(
    userId: string,
    input: ConsentSubmissionInput,
    clientIp?: string
  ): Promise<ConsentRecordSummary> {
    const row = await this.prisma.userConsent.create({
      data: {
        userId,
        consentType: input.consentType,
        version: input.version,
        granted: input.granted,
        guardianContact: input.guardianContact ?? null,
        revokedAt: input.granted ? null : new Date(),
        ipHash: hashClientIp(clientIp),
      },
    });

    return {
      consentType: row.consentType,
      version: row.version,
      granted: row.granted && row.revokedAt === null,
      grantedAt: row.grantedAt.toISOString(),
      revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    };
  }
}
