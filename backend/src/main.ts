import { getConnectionToken } from "@nestjs/mongoose";
import "reflect-metadata";
import { ApiErrorsFilter } from "./api-errors.filter";
import { SwaggerModule, DocumentBuilder } from "@nestjs/swagger";
import { NestFactory } from "@nestjs/core";
import { AppModule } from "./app.module";
import { ValidationPipe } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import helmet from "helmet";
import { rateLimit } from "express-rate-limit";

async function bootstrap() {
  const app = await NestFactory.create(AppModule);
  const configService = app.get(ConfigService);
  app.useGlobalFilters(new ApiErrorsFilter(app.get(getConnectionToken())));

  // Global pipes
  app.useGlobalPipes(
    new ValidationPipe({ whitelist: true, forbidNonWhitelisted: true }),
  );

  // Security middlewares
  app.use(helmet());
  app.enableCors({
    origin: configService.get("FRONTEND_ORIGIN") || "http://localhost:3000",
    credentials: true,
  });
  app.use(
    "/api/v1/auth",
    rateLimit({
      windowMs: 15 * 60 * 1000,
      max: Number(configService.get("AUTH_RATE_LIMIT_MAX") || 30),
      message: {
        message: "Too many sign-in attempts. Please wait before trying again.",
      },
    }),
  );
  app.setGlobalPrefix("api/v1");
  app.use(
    rateLimit({
      windowMs: 60 * 1000,
      max: Number(configService.get("RATE_LIMIT_MAX") || 300),
    }),
  );

  const document = SwaggerModule.createDocument(
    app,
    new DocumentBuilder()
      .setTitle("SHENERIO Commerce API")
      .setVersion("1.0")
      .addBearerAuth()
      .build(),
  );
  SwaggerModule.setup("api/docs", app, document);
  const port = configService.get<number>("PORT") || 4000;
  await app.listen(port);
  console.log(`🚀 Backend listening on http://localhost:${port}`);
}
bootstrap();
