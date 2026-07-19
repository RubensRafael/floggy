import { Inject, Injectable } from '@nestjs/common';
import type { RedisClientType } from 'redis';
import { REDIS_CLIENT } from './redis.constants';

/**
 * Thin, generic wrapper over the node-redis client. Keys are plain strings and
 * value types are chosen per call site — no app-specific key union baked in.
 * Use `set`/`get` for strings, `setObject`/`getObject<T>` for JSON values,
 * and `hSet`/`hGetAll` for hash keys (e.g. one hash per applicationId).
 */
@Injectable()
export class RedisService {
  constructor(@Inject(REDIS_CLIENT) private readonly client: RedisClientType) {}

  set(key: string, value: string, ttlSeconds?: number): Promise<unknown> {
    return this.client.set(
      key,
      value,
      ttlSeconds ? { EX: ttlSeconds } : undefined,
    );
  }

  get(key: string): Promise<string | null> {
    return this.client.get(key);
  }

  setObject<T>(key: string, value: T, ttlSeconds?: number): Promise<unknown> {
    return this.client.set(
      key,
      JSON.stringify(value),
      ttlSeconds ? { EX: ttlSeconds } : undefined,
    );
  }

  async getObject<T>(key: string): Promise<T | null> {
    const data = await this.client.get(key);
    return data ? (JSON.parse(data) as T) : null;
  }

  incr(key: string): Promise<number> {
    return this.client.incr(key);
  }

  expire(key: string, ttlSeconds: number): Promise<unknown> {
    return this.client.expire(key, ttlSeconds);
  }

  del(key: string): Promise<unknown> {
    return this.client.del(key);
  }

  async exists(key: string): Promise<boolean> {
    return Boolean(await this.client.exists(key));
  }

  hSet(key: string, field: string, value: string): Promise<number> {
    return this.client.hSet(key, field, value);
  }

  hGetAll(key: string): Promise<Record<string, string>> {
    return this.client.hGetAll(key);
  }

  hGet(key: string, field: string): Promise<string | null> {
    return this.client.hGet(key, field);
  }

  hKeys(key: string): Promise<string[]> {
    return this.client.hKeys(key);
  }

  hLen(key: string): Promise<number> {
    return this.client.hLen(key);
  }
}
