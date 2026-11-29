import {Controller,Get,Patch,Post,Param,Query,Body,Req,UseGuards,ForbiddenException} from '@nestjs/common';
import {ApiBearerAuth} from '@nestjs/swagger';
import {JwtAuthGuard} from '../auth/jwt-auth.guard';
import {OrderManagementService} from './order-management.service';
@ApiBearerAuth() @UseGuards(JwtAuthGuard) @Controller('admin/order-management')
export class OrderManagementController {
  constructor(private orders:OrderManagementService){}
  private permit(req:any){if(!['ADMIN','SUPER_ADMIN','STORE_MANAGER','ORDER_MANAGER'].includes(req.user.role))throw new ForbiddenException();}
  @Get() list(@Req()req:any,@Query()query:Record<string,string>){this.permit(req);return this.orders.list(query);}
  @Get(':id') detail(@Req()req:any,@Param('id')id:string){this.permit(req);return this.orders.detail(id);}
  @Patch(':id') update(@Req()req:any,@Param('id')id:string,@Body()body:Record<string,unknown>){this.permit(req);return this.orders.update(id,body,req.user.sub);}
  @Post(':id/collection') collect(@Req()req:any,@Param('id')id:string,@Body()body:{reference:unknown}){this.permit(req);return this.orders.collect(id,body.reference,req.user.sub);}
}
