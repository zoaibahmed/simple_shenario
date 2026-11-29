import { Injectable, BadRequestException } from "@nestjs/common";
import { UsersService } from "../users/users.service";
import * as bcrypt from "bcrypt";
import { OtpService } from "./otp.service";
import { SessionsService } from "./sessions.service";
@Injectable()
export class AuthService {
  private dummy = bcrypt.hash("Non-account verification timing value", 12);
  constructor(
    private usersService: UsersService,
    private otp: OtpService,
    private sessions: SessionsService,
  ) {}
  async register(email: string, password: string, name?: string) {
    if (Buffer.byteLength(password, "utf8") > 72)
      throw new BadRequestException("Password must not exceed 72 UTF-8 bytes");
    email = email.trim().toLowerCase();
    const existing = await this.usersService.findByEmail(email);
    if (existing) {
      const valid = await bcrypt.compare(password, existing.password);
      return this.otp.begin(
        valid ? String((existing as any)._id) : null,
        email,
        "registration",
        String((existing as any)._id),
      );
    }
    let user;
    try {
      user = await this.usersService.create({
        email,
        password: await bcrypt.hash(password, 12),
        name,
        role: "CUSTOMER",
      });
    } catch (e) {
      if ((e as any).code === 11000)
        return this.otp.begin(null, email, "registration");
      throw e;
    }
    return this.otp.begin(String((user as any)._id), email, "registration");
  }
  async validateUser(email: string, password: string) {
    if (Buffer.byteLength(password, "utf8") > 72) return null;
    const user = await this.usersService.findByEmail(
      email.trim().toLowerCase(),
    );
    const valid = await bcrypt.compare(
      password,
      user?.password || (await this.dummy),
    );
    return user && valid ? user : null;
  }
  async login(user: any) {
    if (SessionsService.administratorRoles.includes(user.role)) {
      return {
        access_token: await this.sessions.createAdministrator(String(user._id)),
        expires_in: 86400,
      };
    }
    return this.otp.begin(String(user._id), user.email, "login");
  }
}
