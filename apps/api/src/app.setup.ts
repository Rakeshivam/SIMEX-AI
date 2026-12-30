import { INestApplication } from "@nestjs/common";
import { DocumentBuilder, SwaggerModule } from "@nestjs/swagger";
import { ApiExceptionFilter } from "./common/filters/api-exception.filter";

export function configureApp(app: INestApplication, options?: { enableSwagger?: boolean }): void {
  const basePath = (process.env.API_BASE_PATH || "/v1").replace(/^\/+|\/+$/g, "") || "v1";
  app.setGlobalPrefix(basePath);

  const origins = (process.env.CORS_ALLOWED_ORIGINS || "http://localhost:3000,http://localhost:3001")
    .split(",")
    .map((o) => o.trim())
    .filter(Boolean);

  app.enableCors({
    origin: origins,
    credentials: true,
    methods: ["GET", "HEAD", "PUT", "PATCH", "POST", "DELETE", "OPTIONS"],
    allowedHeaders: [
      "Content-Type",
      "Authorization",
      "X-Learning-Context-Id",
      "Idempotency-Key",
      "x-request-id",
    ],
  });

  app.useGlobalFilters(new ApiExceptionFilter());

  const enableSwagger = options?.enableSwagger ?? process.env.ENABLE_SWAGGER !== "false";
  if (enableSwagger) {
    const config = new DocumentBuilder()
      .setTitle("SIMEX AI API")
      .setDescription("Unified AI-powered 3D, markerless AR & deterministic virtual labs backend (/v1).")
      .setVersion("0.1.0")
      .addBearerAuth()
      .build();

    const document = SwaggerModule.createDocument(app, config);
    SwaggerModule.setup(`${basePath}/docs`, app, document);
  }
}
