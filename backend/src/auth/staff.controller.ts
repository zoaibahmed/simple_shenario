import { ApiBearerAuth } from '@nestjs/swagger';
import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Req,
  UseGuards,
  ForbiddenException,
  BadRequestException,
} from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection, Types } from "mongoose";
import * as bcrypt from "bcrypt";
import { JwtAuthGuard } from "./jwt-auth.guard";
const roles = [
  "SUPER_ADMIN",
  "STORE_MANAGER",
  "ORDER_MANAGER",
  "CUSTOMER_SUPPORT",
  "CONTENT_MANAGER",
  "CUSTOMER",
];
@ApiBearerAuth() @UseGuards(JwtAuthGuard)
@Controller("admin/staff")
export class StaffController {
  constructor(@InjectConnection() private db: Connection) {}
  permit(req: any) {
    if (req.user.role !== "SUPER_ADMIN")
      throw new ForbiddenException("Only the owner can manage staff");
  }
  @Get() async list(@Req() req: any) {
    this.permit(req);
    return {
      items: await this.db
        .collection("users")
        .find({ role: { $ne: "CUSTOMER" } }, { projection: { password: 0 } })
        .limit(100)
        .toArray(),
    };
  }
  @Post() async create(
    @Req() req: any,
    @Body()
    body: { email: string; password: string; name: string; role: string },
  ) {
    this.permit(req);
    if (
      typeof body.email !== "string" ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(body.email) ||
      typeof body.password !== "string" ||
      body.password.length < 16 ||
      body.password.length > 72 || Buffer.byteLength(body.password,'utf8')>72 ||
      !roles.includes(body.role)
    )
      throw new BadRequestException(
        "Valid email, role and password of at least 16 characters required",
      );
    const email = body.email.toLowerCase().trim();
    if (await this.db.collection("users").findOne({ email }))
      throw new BadRequestException("Email is already registered");
    const result = await this.db.collection("users").insertOne({
      email,
      name: String(body.name || "").slice(0, 120),
      password: await bcrypt.hash(body.password, 12),
      role: body.role,
      createdAt: new Date(),
    });
    await this.db.collection("audit_logs").insertOne({
      actor: req.user.sub,
      action: "staff_created",
      recordId: String(result.insertedId),
      createdAt: new Date(),
    });
    return { status: "created" };
  }
  @Patch(":id") async role(
    @Req() req: any,
    @Param("id") id: string,
    @Body() body: { role: string },
  ) {
    this.permit(req);
    if (id === req.user.sub)
      throw new BadRequestException(
        "You cannot change your own owner permissions",
      );
    if (!Types.ObjectId.isValid(id) || !roles.includes(body.role))
      throw new BadRequestException();
    await this.db
      .collection("users")
      .updateOne(
        { _id: new Types.ObjectId(id) },
        { $set: { role: body.role } },
      );
    await this.db.collection("sessions").deleteMany({ userId: id });
    await this.db.collection("audit_logs").insertOne({
      actor: req.user.sub,
      action: "staff_role_changed",
      recordId: id,
      createdAt: new Date(),
    });
    return { status: "updated" };
  }
}
