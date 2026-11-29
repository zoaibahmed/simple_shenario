import { ApiBearerAuth } from "@nestjs/swagger";
import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  Patch,
  Post,
  Query,
  Req,
  UseGuards,
  ForbiddenException,
} from "@nestjs/common";
import { JwtAuthGuard } from "../auth/jwt-auth.guard";
import { CommerceService } from "./commerce.service";
@Controller()
export class CommerceController {
  constructor(private service: CommerceService) {}
  @Get("products") list(@Query("q") q: string, @Query("page") page: string) {
    return this.service.list("products", q, Number(page), {
      status: "published",
    });
  }
  @Get("products/:id") product(@Param("id") id: string) {
    return this.service.product(id);
  }
}
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller("admin")
export class AdminController {
  constructor(private service: CommerceService) {}
  private permit(request: { user: { role: string } }) {
    if (!["ADMIN", "SUPER_ADMIN", "STORE_MANAGER"].includes(request.user.role))
      throw new ForbiddenException();
  }
  @Get("overview") overview(@Req() request: any) {
    if (
      ![
        "ADMIN",
        "SUPER_ADMIN",
        "STORE_MANAGER",
        "ORDER_MANAGER",
        "CONTENT_MANAGER",
        "CUSTOMER_SUPPORT",
      ].includes(request.user.role)
    )
      throw new ForbiddenException();
    return this.service.overview();
  }
  @Get("products") products(
    @Req() request: any,
    @Query("q") q: string,
    @Query("page") page: string,
    @Query("sort") sort: string,
  ) {
    this.permit(request);
    return this.service.list("products", q, Number(page), {}, sort);
  }
  @Get("inventory-history/:id") async history(
    @Req() request: any,
    @Param("id") id: string,
  ) {
    this.permit(request);
    return this.service.history(id);
  }
  @Post("products") create(
    @Req() request: any,
    @Body() body: Record<string, unknown>,
  ) {
    this.permit(request);
    return this.service.saveProduct(body, undefined, request.user.sub);
  }
  @Patch("products/:id") update(
    @Req() request: any,
    @Param("id") id: string,
    @Body() body: Record<string, unknown>,
  ) {
    this.permit(request);
    return this.service.saveProduct(body, id, request.user.sub);
  }
  @Delete('products/:id') remove(@Req() request: any, @Param('id') id: string) {
    this.permit(request);
    return this.service.deleteProduct(id, request.user.sub);
  }
  @Post("products/:id/stock") stock(
    @Req() request: any,
    @Param("id") id: string,
    @Body() body: { delta: number; reason?: string },
  ) {
    this.permit(request);
    return this.service.adjust(id, body.delta, request.user.sub, body.reason);
  }
}
