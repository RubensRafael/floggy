import { Injectable } from '@nestjs/common';
import type { FlagRule } from '@repo/shared';
import { flagsRedisKey } from '../../common/redis-keys';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class FlagsService {
  constructor(private readonly redis: RedisService) {}

  async getFlags(applicationId: string): Promise<Record<string, FlagRule>> {
    const raw = await this.redis.hGetAll(flagsRedisKey(applicationId));

    return Object.fromEntries(
      Object.entries(raw).map(([flagName, value]) => [
        flagName,
        JSON.parse(value) as FlagRule,
      ]),
    );
  }

  async setFlag(
    applicationId: string,
    flagName: string,
    rule: FlagRule,
  ): Promise<void> {
    await this.redis.hSet(
      flagsRedisKey(applicationId),
      flagName,
      JSON.stringify(rule),
    );
  }
}
