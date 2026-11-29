import { Controller, Get, ServiceUnavailableException } from "@nestjs/common";
import { InjectConnection } from "@nestjs/mongoose";
import { Connection } from "mongoose";
@Controller("health")
export class HealthController {
  constructor(@InjectConnection() private db: Connection) {}
  @Get() async health() {
    if (this.db.readyState !== 1)
      throw new ServiceUnavailableException("Database unavailable");
    await this.db.db.admin().ping();
    return { status: "ok", database: "connected", isolatedTest: process.env.QA_DATASET === 'true' };
  }
}
