import { ApiBearerAuth } from '@nestjs/swagger';
import {
  Controller,
  Post,
  Get,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  Req,
  Param,
  Res,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { randomUUID } from "crypto";
import { mkdir, writeFile, readFile } from "fs/promises";
import { resolve } from "path";
import { Response } from "express";
const directory = resolve(process.cwd(), "uploads");
@Controller("uploads")
export class UploadsController {
  @ApiBearerAuth() @UseGuards(JwtAuthGuard)
  @Post()
  @UseInterceptors(
    FileInterceptor("file", { limits: { fileSize: 5242880, files: 1 } }),
  )
  async upload(@Req() req: any, @UploadedFile() file: Express.Multer.File) {
    if (
      !["ADMIN", "SUPER_ADMIN", "STORE_MANAGER", "CONTENT_MANAGER"].includes(
        req.user.role,
      )
    )
      throw new ForbiddenException();
    if (!file) throw new BadRequestException("Select an image");
    const buffer = file.buffer;
    const ext = buffer.subarray(0, 3).equals(Buffer.from([255, 216, 255]))
      ? "jpg"
      : buffer
            .subarray(0, 8)
            .equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
        ? "png"
        : buffer.subarray(0, 4).toString() === "RIFF" &&
            buffer.subarray(8, 12).toString() === "WEBP"
          ? "webp"
          : null;
    if (!ext)
      throw new BadRequestException(
        "Only JPEG, PNG and WebP photographs are accepted",
      );
    await mkdir(directory, { recursive: true });
    const name = randomUUID() + "." + ext;
    await writeFile(resolve(directory, name), buffer, { flag: "wx" });
    return {
      url:
        (process.env.API_PUBLIC_URL || "http://localhost:4000") +
        "/api/v1/uploads/" +
        name,
    };
  }
  @Get(":name") async image(
    @Param("name") name: string,
    @Res() response: Response,
  ) {
    if (!/^[a-f0-9-]{36}\.(jpg|png|webp)$/.test(name))
      throw new NotFoundException();
    try {
      const data = await readFile(resolve(directory, name));
      response.setHeader(
        "Content-Type",
        name.endsWith(".jpg")
          ? "image/jpeg"
          : name.endsWith(".png")
            ? "image/png"
            : "image/webp",
      );
      response.setHeader("Cross-Origin-Resource-Policy", "cross-origin");
      response.setHeader("Cache-Control", "public,max-age=86400");
      response.send(data);
    } catch {
      throw new NotFoundException();
    }
  }
}
