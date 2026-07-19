import { randomBytes, timingSafeEqual } from 'crypto';
import { Injectable } from '@nestjs/common';
import {
  ApplicationResponseDto,
  ApplicationSummaryResponseDto,
} from '@repo/shared';
import { RedisService } from '../redis/redis.service';

const APPLICATIONS_KEY = 'applications:secrets';

@Injectable()
export class ApplicationsService {
  constructor(private readonly redis: RedisService) {}

  // Upsert: calling this again for an existing applicationId rotates its secret.
  async createApplication(
    applicationId: string,
  ): Promise<ApplicationResponseDto> {
    const secretKey = randomBytes(32).toString('hex');
    await this.redis.hSet(APPLICATIONS_KEY, applicationId, secretKey);
    return new ApplicationResponseDto({ applicationId, secretKey });
  }

  async listApplications(): Promise<ApplicationSummaryResponseDto[]> {
    const applicationIds = await this.redis.hKeys(APPLICATIONS_KEY);
    return Promise.all(
      applicationIds.map(async (applicationId) => {
        const flagCount = await this.redis.hLen(this.flagsKey(applicationId));
        return new ApplicationSummaryResponseDto({ applicationId, flagCount });
      }),
    );
  }

  private flagsKey(applicationId: string): string {
    return `${applicationId}:flags`;
  }

  async validateSecret(
    applicationId: string,
    secretKey: string,
  ): Promise<boolean> {
    const stored = await this.redis.hGet(APPLICATIONS_KEY, applicationId);
    if (!stored) return false;
    const a = Buffer.from(secretKey);
    const b = Buffer.from(stored);
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
