import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Inject,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { Reflector } from "@nestjs/core";
import type { UserRole } from "@simex/types";
import type { Request } from "express";
import * as jwt from "jsonwebtoken";
import { PrismaService } from "../../infrastructure/prisma.service";
import { RequestAuthContext, ROLES_METADATA_KEY } from "../decorators/auth.decorators";

interface AccessJwtClaims {
  sub: string;
  role: UserRole;
  jti: string;
  typ: "access";
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    @Inject(ConfigService) private readonly configService: ConfigService,
    @Inject(PrismaService) private readonly prisma: PrismaService
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request & { auth?: RequestAuthContext }>();
    const header = req.headers.authorization;
    if (!header || !header.startsWith("Bearer ")) {
      throw new UnauthorizedException({
        code: "UNAUTHORIZED",
        message: "Missing or invalid Bearer token.",
      });
    }

    const token = header.slice("Bearer ".length).trim();
    const secret =
      this.configService.get<string>("JWT_ACCESS_SECRET") ??
      "dev_only_replace_with_min_32_char_access_secret_key";

    let decoded: AccessJwtClaims;
    try {
      decoded = jwt.verify(token, secret) as AccessJwtClaims;
    } catch {
      throw new UnauthorizedException({
        code: "INVALID_ACCESS_TOKEN",
        message: "Access token is expired or invalid.",
      });
    }

    if (!decoded || decoded.typ !== "access" || typeof decoded.sub !== "string") {
      throw new UnauthorizedException({
        code: "INVALID_ACCESS_TOKEN",
        message: "Invalid access token claims.",
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: decoded.sub },
      select: { id: true, role: true, status: true, deletedAt: true },
    });

    if (!user || user.deletedAt || user.status !== "ACTIVE") {
      throw new UnauthorizedException({
        code: "ACCOUNT_INACTIVE",
        message: "User account is inactive or unavailable.",
      });
    }

    req.auth = {
      userId: user.id,
      role: user.role,
      tokenId: decoded.jti,
    };
    return true;
  }
}

@Injectable()
export class OptionalJwtAuthGuard extends JwtAuthGuard {
  override async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<Request>();
    if (!req.headers.authorization) {
      return true;
    }
    return super.canActivate(context);
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(@Inject(Reflector) private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const required = this.reflector.getAllAndOverride<UserRole[] | undefined>(ROLES_METADATA_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!required || required.length === 0) return true;

    const req = context.switchToHttp().getRequest<{ auth?: RequestAuthContext }>();
    if (!req.auth || !required.includes(req.auth.role)) {
      throw new ForbiddenException({
        code: "INSUFFICIENT_ROLE",
        message: "You do not have permission to access this resource.",
      });
    }
    return true;
  }
}
