import {
  CanActivate,
  ExecutionContext,
  HttpStatus,
  Injectable,
} from '@nestjs/common';
import type { Request } from 'express';
import { SimpleErr } from '../../errors/err';
import { AuthService } from './auth.service';
import { SESSION_COOKIE_NAME } from './auth.constants';

@Injectable()
export class DashboardAuthGuard implements CanActivate {
  constructor(private readonly authService: AuthService) {}

  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<Request>();
    const token = this.readCookie(request.headers.cookie, SESSION_COOKIE_NAME);
    if (!this.authService.verifyToken(token)) {
      throw SimpleErr('Unauthorized', HttpStatus.UNAUTHORIZED);
    }
    return true;
  }

  private readCookie(
    header: string | undefined,
    name: string,
  ): string | undefined {
    if (!header) return undefined;
    const match = header
      .split(';')
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${name}=`));
    return match?.slice(name.length + 1);
  }
}
