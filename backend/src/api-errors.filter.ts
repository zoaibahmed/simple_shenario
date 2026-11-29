import { Connection } from "mongoose";
import {
  ArgumentsHost,
  Catch,
  ExceptionFilter,
  HttpException,
} from "@nestjs/common";
@Catch()
export class ApiErrorsFilter implements ExceptionFilter {
  constructor(private readonly db: Connection) {}
  catch(error: any, host: ArgumentsHost) {
    const response = host.switchToHttp().getResponse();
    if (
      error instanceof HttpException &&
      [401, 403].includes(error.getStatus())
    ) {
      const request = host.switchToHttp().getRequest(),
        minute = new Date(Math.floor(Date.now() / 60000) * 60000);
      void this.db
        .collection("security_metrics")
        .updateOne(
          {
            minute,
            status: error.getStatus(),
            route: String(request.route?.path || "unmatched"),
            method: request.method,
          },
          {
            $inc: { count: 1 },
            $setOnInsert: { expiresAt: new Date(+minute + 30 * 86400000) },
          },
          { upsert: true },
        )
        .catch(() => {});
    }
    if (error instanceof HttpException)
      return response
        .status(error.getStatus())
        .json(
          typeof error.getResponse() === "string"
            ? { message: error.getResponse() }
            : error.getResponse(),
        );
    if (error?.code === 11000)
      return response.status(409).json({
        message:
          "This record already exists. Use a unique email, SKU or product URL.",
      });
    if (error?.name === "ValidationError" || error?.name === "CastError")
      return response.status(400).json({
        message:
          "Some details are invalid. Check the field formats and values.",
      });
    return response
      .status(500)
      .json({ message: "The operation could not be completed. Please retry." });
  }
}
