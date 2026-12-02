import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@Injectable()
export class CheckoutAccessGuard implements CanActivate {
  constructor(private readonly authenticated: JwtAuthGuard) {}
  canActivate(context: ExecutionContext) {
    return context.switchToHttp().getRequest().headers.authorization ? this.authenticated.canActivate(context) : true;
  }
}
