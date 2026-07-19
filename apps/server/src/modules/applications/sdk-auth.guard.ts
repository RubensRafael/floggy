import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { SimpleErr } from '../../errors/err';
import { ApplicationsService } from './applications.service';

@Injectable()
export class SdkAuthGuard implements CanActivate {
  constructor(private readonly applicationsService: ApplicationsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();
    const applicationId = request.headers['x-application-id'];
    const authHeader = request.headers.authorization;
    const secretKey = authHeader?.startsWith('Bearer ')
      ? authHeader.slice('Bearer '.length)
      : undefined;

    if (typeof applicationId !== 'string' || !secretKey) {
      throw SimpleErr('Missing credentials', HttpStatus.UNAUTHORIZED);
    }
    const valid = await this.applicationsService.validateSecret(
      applicationId,
      secretKey,
    );
    if (!valid) {
      throw SimpleErr('Invalid credentials', HttpStatus.UNAUTHORIZED);
    }
    return true;
  }
}
