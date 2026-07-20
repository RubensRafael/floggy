import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
  Post,
  Req,
  Res,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { z } from 'zod';
import { AuthService } from './auth.service';
import { SESSION_COOKIE_NAME, SESSION_TTL_MS } from './auth.constants';

const LoginSchema = z.object({ password: z.string().min(1) });

@Controller('api/v1/auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('login')
  @HttpCode(HttpStatus.OK)
  login(
    @Body() body: unknown,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ): { ok: true } {
    const { password } = LoginSchema.parse(body);
    const token = this.authService.login(password);
    res.cookie(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: 'lax',
      // Reflects the real client connection (via trust proxy + X-Forwarded-Proto
      // once behind a reverse proxy) instead of hardcoding it to NODE_ENV, since
      // a `secure` cookie is silently dropped by the browser over plain HTTP.
      secure: req.secure,
      maxAge: SESSION_TTL_MS,
    });
    return { ok: true };
  }

  @Post('logout')
  @HttpCode(HttpStatus.OK)
  logout(@Res({ passthrough: true }) res: Response): { ok: true } {
    res.clearCookie(SESSION_COOKIE_NAME);
    return { ok: true };
  }
}
