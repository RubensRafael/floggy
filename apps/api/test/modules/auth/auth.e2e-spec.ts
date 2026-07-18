import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { AuthResponseDto } from '@repo/shared';
import type { TestDatabaseManager } from '../../test-setup';
import { createTestApp } from '../../test-setup';

describe('Auth (e2e)', () => {
  let app: INestApplication<App>;
  let dbManager: TestDatabaseManager;

  beforeAll(async () => {
    const ctx = await createTestApp();
    app = ctx.app;
    dbManager = ctx.dbManager;
  });

  beforeEach(async () => {
    await dbManager.cleanDatabase();
  });

  afterAll(async () => {
    await app.close();
  });

  it('registers a user and returns a token', async () => {
    const res = await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'alice@example.com', password: 'password123' })
      .expect(201);
    const body = res.body as AuthResponseDto;
    expect(body.accessToken).toEqual(expect.any(String));
    expect(body.user.email).toBe('alice@example.com');
  });

  it('rejects a duplicate email with 409', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'bob@example.com', password: 'password123' })
      .expect(201);
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'bob@example.com', password: 'password123' })
      .expect(409);
  });

  it('rejects an invalid email with 400', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'not-an-email', password: 'password123' })
      .expect(400);
  });

  it('logs in with valid credentials and rejects wrong passwords', async () => {
    await request(app.getHttpServer())
      .post('/auth/register')
      .send({ email: 'carol@example.com', password: 'password123' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'carol@example.com', password: 'password123' })
      .expect(201);

    await request(app.getHttpServer())
      .post('/auth/login')
      .send({ email: 'carol@example.com', password: 'wrong' })
      .expect(401);
  });
});
