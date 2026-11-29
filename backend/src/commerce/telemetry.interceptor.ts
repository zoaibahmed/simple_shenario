import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection } from "mongoose";
import { tap } from "rxjs/operators";
@Injectable()
export class TelemetryInterceptor implements NestInterceptor {
  constructor(@InjectConnection() private db: Connection) {}
  async onModuleInit() {
    await this.db
      .collection("security_metrics")
      .createIndex(
        { minute: 1, status: 1, route: 1, method: 1 },
        { unique: true },
      );
    await this.db
      .collection("security_metrics")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
    await this.db
      .collection("api_metrics")
      .createIndex({ minute: 1, route: 1, method: 1 }, { unique: true });
    await this.db
      .collection("api_metrics")
      .createIndex({ expiresAt: 1 }, { expireAfterSeconds: 0 });
  }
  intercept(context: ExecutionContext, next: CallHandler) {
    const start = performance.now(),
      req = context.switchToHttp().getRequest(),
      res = context.switchToHttp().getResponse();
    const record = (status: number) => {
      const elapsed = Math.round(performance.now() - start),
        minute = new Date(Math.floor(Date.now() / 60000) * 60000),
        route = String(req.route?.path || "unmatched");
      void this.db
        .collection("api_metrics")
        .updateOne(
          { minute, route, method: req.method },
          {
            $inc: {
              count: 1,
              errors: status >= 500 ? 1 : 0,
              durationMs: elapsed,
            },
            $max: { maxMs: elapsed },
            $setOnInsert: { expiresAt: new Date(+minute + 30 * 86400000) },
          },
          { upsert: true },
        )
        .catch(() => {});
      if (status >= 500)
        console.error(
          JSON.stringify({
            event: "api_error",
            route,
            method: req.method,
            status,
            durationMs: elapsed,
          }),
        );
    };
    return next
      .handle()
      .pipe(
        tap({
          complete: () => record(res.statusCode),
          error: (e: any) => record(e.getStatus?.() || 500),
        }),
      );
  }
}
