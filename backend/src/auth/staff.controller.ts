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
import { OwnerConfirmation } from "./owner-confirmation.service";
const roles = [
  "ADMIN",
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
  constructor(@InjectConnection() private db: Connection, private readonly confirmation: OwnerConfirmation) {}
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
    body: { email: string; password: string; name: string; role: string; ownerPassword?: string },
  ) {
    this.permit(req);
    await this.confirmation.confirm(req.user, body?.ownerPassword);
    if (
      typeof body.name !== "string" || !body.name.trim() || body.name.trim().length > 120 ||
      typeof body.email !== "string" || body.email.length > 254 ||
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
      name: body.name.trim(),
      password: await bcrypt.hash(body.password, 12),
      role: body.role,
      createdAt: new Date(),
    });
    await this.db.collection("audit_logs").insertOne({
      actor: req.user.sub,
      action: "staff_created",
      kind: "staff",
      recordId: String(result.insertedId),
      createdAt: new Date(),
    });
    return { status: "created" };
  }
  @Patch(":id") async role(
    @Req() req: any,
    @Param("id") id: string,
    @Body() body: { role: string; ownerPassword?: string },
  ) {
    this.permit(req);
    if (id === req.user.sub)
      throw new BadRequestException(
        "You cannot change your own owner permissions",
      );
    if (!Types.ObjectId.isValid(id) || !roles.includes(body.role))
      throw new BadRequestException();
    await this.confirmation.confirm(req.user, body.ownerPassword);
    const session = await this.db.startSession();
    try {
      await session.withTransaction(async () => {
        const users = this.db.collection('users');
        const current = await users.findOne({ _id: new Types.ObjectId(id) }, { session });
        if (!current) throw new BadRequestException('Staff member not found.');
        await users.updateOne({ _id: current._id }, { $set: { role: body.role } }, { session });
        await this.db.collection('sessions').deleteMany({ userId: id }, { session });
        await this.db.collection('staff_presence').deleteMany({ staffId: id }, { session });
        await this.db.collection('audit_logs').insertOne({
          actor: req.user.sub, action: 'staff_role_changed', kind: 'staff',
          recordId: id, previous: current.role, next: body.role, createdAt: new Date(),
        }, { session });
      });
    } finally { await session.endSession(); }
    return { status: "updated" };
  }
}
