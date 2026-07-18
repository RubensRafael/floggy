import {
  Global,
  Inject,
  Logger,
  Module,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import { createClient, type RedisClientType } from 'redis';
import { appEnv } from '../../config/env';
import { REDIS_CLIENT } from './redis.constants';
import { RedisService } from './redis.service';

const logger = new Logger('Redis');

@Global()
@Module({
  providers: [
    {
      provide: REDIS_CLIENT,
      useFactory: () => {
        const client = createClient({ url: appEnv.REDIS_URL });
        // Swallow connection errors so a Redis blip never crashes the process —
        // callers fail open when commands reject.
        client.on('error', (error: unknown) => {
          logger.warn(
            `Redis error: ${error instanceof Error ? error.message : String(error)}`,
          );
        });
        return client;
      },
    },
    RedisService,
  ],
  exports: [RedisService],
})
export class RedisModule implements OnModuleInit, OnModuleDestroy {
  constructor(@Inject(REDIS_CLIENT) private readonly client: RedisClientType) {}

  async onModuleInit(): Promise<void> {
    // Non-fatal: the app boots even if Redis is down; the client auto-reconnects.
    await this.client
      .connect()
      .catch((error: unknown) =>
        logger.warn(
          `Redis unavailable at startup: ${error instanceof Error ? error.message : String(error)}`,
        ),
      );
  }

  async onModuleDestroy(): Promise<void> {
    if (this.client.isOpen) await this.client.quit();
  }
}
