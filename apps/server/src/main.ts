import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { appEnv } from './config/env';
import { ZodErrorFilter, AllExceptionsFilter } from './errors/error.filter';

async function bootstrap() {
  if (appEnv.isDevelopment) {
    console.log(`API running at http://localhost:${appEnv.PORT}`);
  }
  const app = await NestFactory.create(AppModule);
  // Trust X-Forwarded-Proto from a reverse proxy, so req.secure reflects the
  // original client connection (HTTP vs HTTPS) even when Nest itself only
  // ever sees plain HTTP from the proxy.
  // eslint-disable-next-line @typescript-eslint/no-unsafe-call, @typescript-eslint/no-unsafe-member-access
  app.getHttpAdapter().getInstance().set('trust proxy', 1);
  if (appEnv.corsOrigins.length > 0) {
    app.enableCors({ origin: appEnv.corsOrigins, credentials: true });
  }
  app.useGlobalFilters(new ZodErrorFilter());
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.listen(appEnv.PORT);
}
// eslint-disable-next-line @typescript-eslint/no-floating-promises
bootstrap();
