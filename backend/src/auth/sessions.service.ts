import { Injectable, UnauthorizedException } from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection, ClientSession, Types } from "mongoose";
import { randomBytes, createHash } from "crypto";
@Injectable()
export class SessionsService {
  constructor(@InjectConnection() private db: Connection) {}
  static readonly administratorRoles = ["ADMIN", "SUPER_ADMIN"];
  async createVerified(userId: string, session?: ClientSession) {
    return this.create(userId, "email_otp", session);
  }
  async createAdministrator(userId: string) {
    const user = await this.db.collection("users").findOne({
      _id: new Types.ObjectId(userId),
      role: { $in: SessionsService.administratorRoles },
    });
    if (!user) throw new UnauthorizedException();
    return this.create(userId, "administrator_password");
  }
  private async create(userId: string, method: "email_otp" | "administrator_password", session?: ClientSession) {
    const token = randomBytes(32).toString("hex");
    await this.db.collection("sessions").insertOne(
      {
        token: this.hash(token),
        userId,
        otpVerified: method === "email_otp",
        authenticationMethod: method,
        expiresAt: new Date(Date.now() + 86400000),
        createdAt: new Date(),
      },
      { session },
    );
    return token;
  }
  hash(value: string) {
    return createHash("sha256").update(value).digest("hex");
  }
  async validate(token: string) {
    const session = await this.db
      .collection("sessions")
      .findOne({ token: this.hash(token), expiresAt: { $gt: new Date() } });
    let valid = session?.otpVerified === true;
    if (session?.authenticationMethod === "administrator_password") {
      valid = !!(await this.db.collection("users").findOne({
        _id: new Types.ObjectId(session.userId),
        role: { $in: SessionsService.administratorRoles },
      }));
    }
    if (!session || !valid)
      throw new UnauthorizedException(
        "Your session has expired. Please sign in again.",
      );
    return session;
  }
  async revoke(token: string) {
    const session = await this.db
      .collection("sessions")
      .findOneAndDelete({ token: this.hash(token) });
    if (session.value?.userId)
      await this.db
        .collection("staff_presence")
        .deleteOne({ staffId: session.value.userId });
  }
}
