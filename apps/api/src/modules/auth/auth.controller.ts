import { Body, Controller, HttpCode, Inject, Post, Req, UseGuards } from "@nestjs/common";
import { ApiBearerAuth, ApiOperation, ApiTags } from "@nestjs/swagger";
import {
  type ConsentSubmissionInput,
  type LoginRequestInput,
  type LogoutRequestInput,
  type OtpRequestInput,
  type OtpVerifyInput,
  type RefreshTokenRequestInput,
  type RegisterRequestInput,
  consentSubmissionSchema,
  loginRequestSchema,
  logoutRequestSchema,
  otpRequestSchema,
  otpVerifySchema,
  refreshTokenRequestSchema,
  registerRequestSchema,
} from "@simex/validation";
import type { Request } from "express";
import { CurrentAuth, type RequestAuthContext } from "../../common/decorators/auth.decorators";
import { JwtAuthGuard } from "../../common/guards/jwt-auth.guard";
import { ZodValidationPipe } from "../../common/pipes/zod-validation.pipe";
import { RateLimitService } from "../../common/security/rate-limit.service";
import { AuthService } from "./auth.service";

@ApiTags("auth")
@Controller("auth")
export class AuthController {
  constructor(
    @Inject(AuthService) private readonly authService: AuthService,
    @Inject(RateLimitService) private readonly rateLimitService: RateLimitService
  ) {}

  private getClientIp(req: Request): string {
    const xff = req.headers["x-forwarded-for"];
    if (typeof xff === "string" && xff.length > 0) {
      return xff.split(",")[0]?.trim() || req.ip || "unknown";
    }
    return req.ip || "unknown";
  }

  @Post("register")
  @ApiOperation({ summary: "Register email/phone account with initial consents & DPDP age check" })
  async register(
    @Req() req: Request,
    @Body(new ZodValidationPipe(registerRequestSchema)) body: RegisterRequestInput
  ) {
    const ip = this.getClientIp(req);
    await this.rateLimitService.enforce(`auth:reg:${ip}`, 10, 60);
    return this.authService.register(body, ip);
  }

  @Post("login")
  @HttpCode(200)
  @ApiOperation({ summary: "Authenticate via email or E.164 phone + password" })
  async login(
    @Req() req: Request,
    @Body(new ZodValidationPipe(loginRequestSchema)) body: LoginRequestInput
  ) {
    const ip = this.getClientIp(req);
    await this.rateLimitService.enforce(`auth:login:${ip}`, 10, 60);
    return this.authService.login(body);
  }

  @Post("otp/request")
  @HttpCode(200)
  @ApiOperation({ summary: "Request 6-digit OTP for India-first phone or email sign-in" })
  async requestOtp(
    @Req() req: Request,
    @Body(new ZodValidationPipe(otpRequestSchema)) body: OtpRequestInput
  ) {
    const ip = this.getClientIp(req);
    await this.rateLimitService.enforce(`auth:otp-req:${ip}`, 6, 60);
    return this.authService.requestOtp(body);
  }

  @Post("otp/verify")
  @HttpCode(200)
  @ApiOperation({ summary: "Verify OTP and issue access + rotating refresh tokens" })
  async verifyOtp(
    @Req() req: Request,
    @Body(new ZodValidationPipe(otpVerifySchema)) body: OtpVerifyInput
  ) {
    const ip = this.getClientIp(req);
    await this.rateLimitService.enforce(`auth:otp-ver:${ip}`, 10, 60);
    return this.authService.verifyOtp(body, ip);
  }

  @Post("refresh")
  @HttpCode(200)
  @ApiOperation({ summary: "Rotate refresh token (revokes family automatically on token reuse)" })
  refresh(@Body(new ZodValidationPipe(refreshTokenRequestSchema)) body: RefreshTokenRequestInput) {
    return this.authService.refresh(body.refreshToken);
  }

  @Post("logout")
  @HttpCode(200)
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Revoke active refresh session family" })
  logout(
    @CurrentAuth() auth: RequestAuthContext,
    @Body(new ZodValidationPipe(logoutRequestSchema)) body: LogoutRequestInput
  ) {
    return this.authService.logout(auth.userId, body.refreshToken);
  }

  @Post("consents")
  @ApiBearerAuth()
  @UseGuards(JwtAuthGuard)
  @ApiOperation({ summary: "Record DPDP guardian or policy consent decision" })
  submitConsent(
    @Req() req: Request,
    @CurrentAuth() auth: RequestAuthContext,
    @Body(new ZodValidationPipe(consentSubmissionSchema)) body: ConsentSubmissionInput
  ) {
    return this.authService.submitConsent(auth.userId, body, this.getClientIp(req));
  }
}
