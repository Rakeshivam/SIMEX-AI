import { createParamDecorator, ExecutionContext, SetMetadata } from "@nestjs/common";
import type { UserRole } from "@simex/types";

export interface RequestAuthContext {
  userId: string;
  role: UserRole;
  tokenId: string;
}

export const ROLES_METADATA_KEY = "simex:roles";
export const Roles = (...roles: UserRole[]) => SetMetadata(ROLES_METADATA_KEY, roles);

export const CurrentAuth = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestAuthContext => {
    const req = ctx.switchToHttp().getRequest<{ auth?: RequestAuthContext }>();
    if (!req.auth) {
      throw new Error("Missing auth context on request. Ensure JwtAuthGuard is applied.");
    }
    return req.auth;
  }
);

export const OptionalAuth = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): RequestAuthContext | undefined => {
    const req = ctx.switchToHttp().getRequest<{ auth?: RequestAuthContext }>();
    return req.auth;
  }
);
