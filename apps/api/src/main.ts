import 'dotenv/config';
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';
import { appEnv } from './config/env';
import { ZodErrorFilter, AllExceptionsFilter } from './errors/error.filter';

async function bootstrap() {
  if (appEnv.NODE_ENV === 'development') {
    console.log(`API running at http://localhost:${appEnv.PORT}`);
  }
  const app = await NestFactory.create(AppModule);
  app.enableCors({
    origin: appEnv.WEB_ORIGIN.split(',').map((origin) => origin.trim()),
    credentials: true,
  });
  app.useGlobalFilters(new ZodErrorFilter());
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.listen(appEnv.PORT);
}
// eslint-disable-next-line @typescript-eslint/no-floating-promises
bootstrap();
