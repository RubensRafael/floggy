import { Injectable } from '@nestjs/common';
import type { FlagRule } from '@repo/shared';
import { RedisService } from '../redis/redis.service';

@Injectable()
export class FlagsService {
  constructor(private readonly redis: RedisService) {}

  async getFlags(applicationId: string): Promise<Record<string, FlagRule>> {
    const raw = await this.redis.hGetAll(this.key(applicationId));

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
      this.key(applicationId),
      flagName,
      JSON.stringify(rule),
    );
  }

  private key(applicationId: string): string {
    return `${applicationId}:flags`;
  }
}
