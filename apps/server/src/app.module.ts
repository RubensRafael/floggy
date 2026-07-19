import { Module } from '@nestjs/common';
import { ServeStaticModule } from '@nestjs/serve-static';
import { join } from 'path';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { RedisModule } from './modules/redis/redis.module';
import { AuthModule } from './modules/auth/auth.module';
import { ApplicationsModule } from './modules/applications/applications.module';
import { FlagsModule } from './modules/flags/flags.module';

@Module({
  imports: [
    RedisModule,
    AuthModule,
    ApplicationsModule,
    FlagsModule,
    ServeStaticModule.forRoot({
      rootPath: join(__dirname, '..', 'public'),
      // path-to-regexp v8 (used by Express 5 / Nest 11) requires a named
      // wildcard — the plan's original "/api*" pattern throws at request time.
      // The slash before the wildcard matters: "/api*rest" also matches
      // "/apidocs", "/apikeys", etc. — "/api/*rest" only matches under /api/.
      exclude: ['/api/*rest'],
    }),
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
