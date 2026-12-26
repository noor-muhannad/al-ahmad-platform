import "reflect-metadata";
import { Module, RequestMethod } from "@nestjs/common";
import { APP_FILTER, APP_GUARD, NestFactory } from "@nestjs/core";
import { FastifyAdapter, NestFastifyApplication } from "@nestjs/platform-fastify";
import { AdminController } from "./admin.controller";
import { Alerts } from "./alerts.service";
import { AppController } from "./app.controller";
import { Audit } from "./audit.service";
import { AuthGuard, Sessions } from "./auth";
import { AuthController } from "./auth.controller";
import { Cache } from "./cache.service";
import { config } from "./config";
import { Db } from "./db.service";
import { ErrorFilter } from "./errors";
import { Live } from "./live.service";
import { migrate } from "./migrate";
import { PushController, PushService } from "./push.service";
import { Retention } from "./retention.service";
import { StateService } from "./state.service";
import { serveWeb } from "./web";
import { WristbandController } from "./wristband.controller";

@Module({
  controllers: [AppController, AuthController, AdminController, PushController, WristbandController],
  providers: [Db, Cache, Audit, Sessions, StateService, PushService, Live, Alerts, Retention, { provide: APP_GUARD, useClass: AuthGuard }, { provide: APP_FILTER, useClass: ErrorFilter }]
})
class AppModule {}

async function main() {
  await migrate();
  // maxParamLength: a name of 100 characters takes up to 900 in an address.
  // Exactly one proxy (Nginx) stands in front and sets X-Forwarded-For.
  const app = await NestFactory.create<NestFastifyApplication>(AppModule, new FastifyAdapter({ trustProxy: (_address: string, hop: number) => hop === 0, bodyLimit: 64 * 1024, routerOptions: { maxParamLength: 2000 } }), { logger: ["error", "warn", "log"] });
  app.setGlobalPrefix("api", { exclude: [{ path: "b/:code", method: RequestMethod.GET }] });
  // The website is served from the same address. Only the installed phone apps need to be listed.
  app.enableCors({ origin: config.allowedOrigins, methods: ["GET", "POST", "PUT", "DELETE"], allowedHeaders: ["Content-Type", "Authorization"] });
  app.getHttpAdapter().getInstance().addHook("onSend", async (_request, reply) => {
    reply.header("X-Content-Type-Options", "nosniff");
    if (!reply.getHeader("cache-control")) reply.header("Cache-Control", "no-store");
  });
  app.enableShutdownHooks();
  if (config.webDir) await serveWeb(app.getHttpAdapter().getInstance() as any, config.webDir);
  app.get(Live).attach(app.getHttpServer());
  await app.listen(config.port, "0.0.0.0");
}

main().catch((error) => { console.error(error); process.exit(1); });
