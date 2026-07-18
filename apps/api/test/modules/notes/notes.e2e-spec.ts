import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';
import type { NoteResponseDto } from '@repo/shared';
import type { TestDatabaseManager } from '../../test-setup';
import { createTestApp, type TestUser } from '../../test-setup';

describe('Notes (e2e)', () => {
  let app: INestApplication<App>;
  let dbManager: TestDatabaseManager;
  let user: TestUser;

  const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

  beforeAll(async () => {
    const ctx = await createTestApp();
    app = ctx.app;
    dbManager = ctx.dbManager;
  });

  beforeEach(async () => {
    await dbManager.cleanDatabase();
    user = await dbManager.createUser();
  });

  afterAll(async () => {
    await app.close();
  });

  it('rejects unauthenticated requests with 401', async () => {
    await request(app.getHttpServer()).get('/notes').expect(401);
  });

  it('creates, lists, updates and deletes a note', async () => {
    const created = await request(app.getHttpServer())
      .post('/notes')
      .set(auth(user.token))
      .send({ title: 'My note', body: 'hello' })
      .expect(201);
    const note = created.body as NoteResponseDto;
    expect(note.title).toBe('My note');
    expect(note.userId).toBe(user.id);

    const listed = await request(app.getHttpServer())
      .get('/notes')
      .set(auth(user.token))
      .expect(200);
    expect(listed.body as NoteResponseDto[]).toHaveLength(1);

    const updated = await request(app.getHttpServer())
      .patch(`/notes/${note.id}`)
      .set(auth(user.token))
      .send({ title: 'Renamed' })
      .expect(200);
    expect((updated.body as NoteResponseDto).title).toBe('Renamed');

    await request(app.getHttpServer())
      .delete(`/notes/${note.id}`)
      .set(auth(user.token))
      .expect(200);

    const empty = await request(app.getHttpServer())
      .get('/notes')
      .set(auth(user.token))
      .expect(200);
    expect(empty.body as NoteResponseDto[]).toHaveLength(0);
  });

  it('rejects an empty title with 400', async () => {
    await request(app.getHttpServer())
      .post('/notes')
      .set(auth(user.token))
      .send({ title: '' })
      .expect(400);
  });

  it("does not expose another user's note (404)", async () => {
    const created = await request(app.getHttpServer())
      .post('/notes')
      .set(auth(user.token))
      .send({ title: 'Private' })
      .expect(201);
    const note = created.body as NoteResponseDto;

    const other = await dbManager.createUser();
    await request(app.getHttpServer())
      .get(`/notes/${note.id}`)
      .set(auth(other.token))
      .expect(404);
  });
});
