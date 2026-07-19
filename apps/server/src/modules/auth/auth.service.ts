import { createHmac, timingSafeEqual } from 'crypto';
import { HttpStatus, Injectable } from '@nestjs/common';
import { appEnv } from '../../config/env';
import { SimpleErr } from '../../errors/err';
import { SESSION_TTL_MS } from './auth.constants';

@Injectable()
export class AuthService {
  login(password: string): string {
    if (!this.safeEqual(password, appEnv.DASHBOARD_PASSWORD)) {
      throw SimpleErr('Invalid password', HttpStatus.UNAUTHORIZED);
    }
    return this.issueToken();
  }

  verifyToken(token: string | undefined): boolean {
    if (!token) return false;
    const [expiresAt, signature] = token.split('.');
    if (!expiresAt || !signature) return false;
    if (!this.safeEqual(signature, this.sign(expiresAt))) return false;
    return Number(expiresAt) > Date.now();
  }

  private issueToken(): string {
    const expiresAt = String(Date.now() + SESSION_TTL_MS);
    return `${expiresAt}.${this.sign(expiresAt)}`;
  }

  private sign(payload: string): string {
    return createHmac('sha256', appEnv.SESSION_SECRET)
      .update(payload)
      .digest('hex');
  }

  // Constant-time compare so password/token checks don't leak timing info.
  private safeEqual(a: string, b: string): boolean {
    const bufA = Buffer.from(a);
    const bufB = Buffer.from(b);
    return bufA.length === bufB.length && timingSafeEqual(bufA, bufB);
  }
}
