import { Body, Controller, Post } from '@nestjs/common';
import { PasswordRecoveryService } from './password-recovery.service';
@Controller('auth')
export class RecoveryController {
  constructor(private recovery: PasswordRecoveryService) {}
  @Post('password-reset/request') request(@Body() body: { email?: unknown } | null) { return this.recovery.request(body?.email); }
  @Post('password-reset/confirm') confirm(@Body() body: { token?: unknown; password?: unknown } | null) { return this.recovery.confirm(body?.token, body?.password); }
}
