import 'dotenv/config';
import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { AuthResponseDto } from '@repo/shared';
import { AppModule } from '../src/app.module';
import { PrismaService } from '../src/modules/shared/prisma.service';
import {
  ZodErrorFilter,
  AllExceptionsFilter,
} from '../src/errors/error.filter';

export interface TestUser {
  id: string;
  email: string;
  token: string;
}

export interface TestContext {
  app: INestApplication<App>;
  dbManager: TestDatabaseManager;
  prisma: PrismaService;
}

/**
 * Single source of test fixtures. Creates users through the real register
 * endpoint so every returned token is a genuine JWT — never forge tokens.
 */
export class TestDatabaseManager {
  private userCounter = 0;

  constructor(
    private prisma: PrismaService,
    private app: INestApplication<App>,
  ) {}

  async cleanDatabase(): Promise<void> {
    // Order matters: Note references User. onDelete: Cascade also covers this,
    // but deleting explicitly keeps the intent obvious.
    await this.prisma.note.deleteMany();
    await this.prisma.user.deleteMany();
  }

  async createUser(password = 'password123'): Promise<TestUser> {
    this.userCounter += 1;
    const email = `user${this.userCounter}@example.com`;
    const res = await request(this.app.getHttpServer())
      .post('/auth/register')
      .send({ email, password })
      .expect(201);
    const body = res.body as AuthResponseDto;
    return { id: body.user.id, email, token: body.accessToken };
  }
}

export async function createTestApp(): Promise<TestContext> {
  const moduleRef = await Test.createTestingModule({
    imports: [AppModule],
  }).compile();

  const app = moduleRef.createNestApplication<INestApplication<App>>();
  app.useGlobalFilters(new ZodErrorFilter());
  app.useGlobalFilters(new AllExceptionsFilter());
  await app.init();

  const prisma = app.get(PrismaService);
  const dbManager = new TestDatabaseManager(prisma, app);
  return { app, dbManager, prisma };
}
