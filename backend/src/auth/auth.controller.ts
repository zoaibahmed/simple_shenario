import { OtpService } from "./otp.service";
import {
  Controller,
  Post,
  Body,
  UnauthorizedException,
  Headers,
} from "@nestjs/common";
import { SessionsService } from "./sessions.service";
import { AuthService } from "./auth.service";
import { AuthRegisterDto } from "./dto/auth-register.dto";
import { AuthLoginDto } from "./dto/auth-login.dto";

@Controller("auth")
export class AuthController {
  constructor(
    private readonly authService: AuthService,
    private readonly sessions: SessionsService,
    private readonly otp: OtpService,
  ) {}

  @Post("register")
  async register(@Body() dto: AuthRegisterDto) {
    const { email, password, name } = dto;
    return this.authService.register(email, password, name);
  }

  @Post("login")
  async login(@Body() dto: AuthLoginDto) {
    const { email, password } = dto;
    const user = await this.authService.validateUser(email, password);
    if (!user) {
      throw new UnauthorizedException("Invalid credentials");
    }
    return this.authService.login(user);
  }
  @Post("otp/verify") verify(
    @Body() body: { challengeId: string; code: string },
  ) {
    return this.otp.verify(body.challengeId, body.code);
  }
  @Post("otp/resend") resend(@Body() body: { challengeId: string }) {
    return this.otp.resend(body.challengeId);
  }
  @Post("logout") async logout(@Headers("authorization") header: string) {
    const token = header?.match(/^Bearer (.+)$/)?.[1];
    if (token) await this.sessions.revoke(token);
    return { status: "signed_out" };
  }
}
