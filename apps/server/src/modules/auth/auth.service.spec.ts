import { HttpStatus } from '@nestjs/common';
import { Err } from '../../errors/err';
import { SESSION_TTL_MS } from './auth.constants';
import { AuthService } from './auth.service';

const PASSWORD = 'correct-horse-battery-staple';

jest.mock('../../config/env', () => ({
  appEnv: {
    DASHBOARD_PASSWORD: 'correct-horse-battery-staple',
    SESSION_SECRET: 'unit-test-session-secret-0123456789',
  },
}));

function loginStatus(service: AuthService, password: string): number {
  try {
    service.login(password);
  } catch (error) {
    if (error instanceof Err) return error.status;
    throw error;
  }
  throw new Error('login did not throw');
}

describe('AuthService', () => {
  let service: AuthService;

  beforeEach(() => {
    service = new AuthService();
  });

  afterEach(() => {
    jest.useRealTimers();
  });

  describe('login', () => {
    it('returns a token shaped <expiresAt>.<hex signature>', () => {
      expect(service.login(PASSWORD)).toMatch(/^\d+\.[0-9a-f]{64}$/);
    });

    it('rejects a wrong password with 401', () => {
      expect(loginStatus(service, 'wrong-password')).toBe(
        HttpStatus.UNAUTHORIZED,
      );
    });

    it('rejects passwords of a different length with 401 instead of throwing', () => {
      expect(loginStatus(service, '')).toBe(HttpStatus.UNAUTHORIZED);
      expect(loginStatus(service, 'x')).toBe(HttpStatus.UNAUTHORIZED);
      expect(loginStatus(service, PASSWORD + 'extra')).toBe(
        HttpStatus.UNAUTHORIZED,
      );
      expect(loginStatus(service, 'a'.repeat(10_000))).toBe(
        HttpStatus.UNAUTHORIZED,
      );
    });

    it('rejects a password that matches only as a prefix', () => {
      expect(loginStatus(service, PASSWORD.slice(0, -1))).toBe(
        HttpStatus.UNAUTHORIZED,
      );
    });
  });

  describe('verifyToken', () => {
    it('accepts a token that was just issued', () => {
      expect(service.verifyToken(service.login(PASSWORD))).toBe(true);
    });

    it('accepts a token until the session TTL elapses and rejects it afterwards', () => {
      jest.useFakeTimers({ now: new Date('2026-01-01T00:00:00Z') });
      const token = service.login(PASSWORD);

      jest.setSystemTime(Date.now() + SESSION_TTL_MS - 1000);
      expect(service.verifyToken(token)).toBe(true);

      jest.setSystemTime(Date.now() + 2000);
      expect(service.verifyToken(token)).toBe(false);
    });

    it('rejects a token whose signature was altered', () => {
      const token = service.login(PASSWORD);
      const last = token.slice(-1);
      const tampered = token.slice(0, -1) + (last === '0' ? '1' : '0');

      expect(service.verifyToken(tampered)).toBe(false);
    });

    it('rejects a token whose expiry was extended without re-signing', () => {
      const [expiresAt, signature] = service.login(PASSWORD).split('.');
      const extended = `${Number(expiresAt) + SESSION_TTL_MS}.${signature}`;

      expect(service.verifyToken(extended)).toBe(false);
    });

    it('rejects a token signed with a different secret', () => {
      const token = service.login(PASSWORD);
      const [expiresAt] = token.split('.');
      const foreign = `${expiresAt}.${'0'.repeat(64)}`;

      expect(service.verifyToken(foreign)).toBe(false);
    });

    it.each([
      ['undefined', undefined],
      ['an empty string', ''],
      ['a string without a separator', 'abc'],
      ['a token without a signature', '1234567890.'],
      ['a token without an expiry', '.deadbeef'],
      ['a non-numeric expiry', 'soon.deadbeef'],
      ['a signature of the wrong length', '1234567890.abc'],
    ])('rejects %s', (_label, token) => {
      expect(service.verifyToken(token)).toBe(false);
    });
  });
});
