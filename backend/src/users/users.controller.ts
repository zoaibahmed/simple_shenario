import { ApiBearerAuth } from '@nestjs/swagger';
import {
  Controller,
  Get,
  Request,
  UseGuards,
  Patch,
  Body,
  BadRequestException,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection, Types } from "mongoose";
import { UsersService } from "./users.service";

@Controller("users")
export class UsersController {
  constructor(
    private readonly usersService: UsersService,
    @InjectConnection() private db: Connection,
  ) {}

  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Get("me")
  async getProfile(@Request() req: { user: { sub: string } }) {
    // req.user is set by JwtStrategy
    return this.usersService.findById(req.user.sub);
  }
  @ApiBearerAuth() @UseGuards(JwtAuthGuard) @Patch("me") async update(
    @Request() req: { user: { sub: string } },
    @Body()
    body: {
      name?: string;
      addresses?: {
        name: string;
        line1: string;
        city: string;
        postcode: string;
        country: string;
      }[];
    },
  ) {
    if (Object.keys(body).some((key) => !["name", "addresses"].includes(key)))
      throw new BadRequestException("Unsupported profile field");
    if (
      body.name !== undefined &&
      (typeof body.name !== "string" || body.name.length > 120)
    )
      throw new BadRequestException("Invalid name");
    if (body.addresses !== undefined) {
      if (!Array.isArray(body.addresses) || body.addresses.length > 10)
        throw new BadRequestException("Up to ten addresses allowed");
      for (const a of body.addresses) {
        if (
          Object.keys(a).some(
            (key) =>
              !["name", "line1", "city", "postcode", "country"].includes(key),
          ) ||
          Object.values(a).some(
            (value) => typeof value !== "string" || value.length > 200,
          ) ||
          !a.line1 ||
          !a.country
        )
          throw new BadRequestException("Invalid address");
      }
    }
    await this.db
      .collection("users")
      .updateOne({ _id: new Types.ObjectId(req.user.sub) }, { $set: body });
    return this.usersService.findById(req.user.sub);
  }
}
