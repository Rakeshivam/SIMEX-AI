import { Module } from "@nestjs/common";
import { ProfilesModule } from "../profiles/profiles.module";
import { AuthController } from "./auth.controller";
import { AuthService } from "./auth.service";
import { OtpService } from "./otp.service";
import { SessionTokenService } from "./session-token.service";

@Module({
  imports: [ProfilesModule],
  controllers: [AuthController],
  providers: [AuthService, SessionTokenService, OtpService],
  exports: [AuthService],
})
export class AuthModule {}
