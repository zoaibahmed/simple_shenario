import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from "@nestjs/common";
import { SessionsService } from "./sessions.service";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection, Types } from "mongoose";
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private sessions: SessionsService,
    @InjectConnection() private db: Connection,
  ) {}
  async canActivate(context: ExecutionContext) {
    const request = context.switchToHttp().getRequest();
    const token = request.headers.authorization?.match(/^Bearer (.+)$/)?.[1];
    if (!token) throw new UnauthorizedException();
    const session = await this.sessions.validate(token);
    const user = await this.db
      .collection("users")
      .findOne(
        { _id: new Types.ObjectId(session.userId) },
        { projection: { password: 0 } },
      );
    if (!user) throw new UnauthorizedException();
    request.user = { sub: session.userId, role: user.role, email: user.email };
    return true;
  }
}
