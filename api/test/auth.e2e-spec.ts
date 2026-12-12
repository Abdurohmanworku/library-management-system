import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { bearer, createTestApp, seedUser, tokenFor } from './helpers/create-test-app';
import { FakePrisma } from './helpers/fake-prisma';

describe('Auth (e2e)', () => {
  let app: INestApplication;
  let prisma: FakePrisma;

  beforeEach(async () => {
    ({ app, prisma } = await createTestApp());
  });
  afterEach(() => app.close());

  describe('POST /auth/register', () => {
    const body = { email: 'new@library.test', name: 'New User', password: 'Password123!' };

    it('creates a PATRON and never returns the password', async () => {
      const res = await request(app.getHttpServer()).post('/auth/register').send(body).expect(201);

      expect(res.body.email).toBe(body.email);
      expect(res.body.role).toBe('PATRON');
      expect(res.body).not.toHaveProperty('password');
      // ...and what was stored is a hash, not the password
      expect((prisma.user.rows[0] as { password: string }).password).not.toBe(body.password);
    });

    it('ignores an attempt to register as a LIBRARIAN', async () => {
      const res = await request(app.getHttpServer())
        .post('/auth/register')
        .send({ ...body, role: 'LIBRARIAN' })
        .expect(201);
      expect(res.body.role).toBe('PATRON');
    });

    it('rejects a duplicate email with 409', async () => {
      await request(app.getHttpServer()).post('/auth/register').send(body).expect(201);
      await request(app.getHttpServer()).post('/auth/register').send(body).expect(409);
    });

    it('validates the body (400)', async () => {
      await request(app.getHttpServer()).post('/auth/register').send({ ...body, password: 'short' }).expect(400);
      await request(app.getHttpServer()).post('/auth/register').send({ ...body, email: 'not-an-email' }).expect(400);
      await request(app.getHttpServer()).post('/auth/register').send({}).expect(400);
    });
  });

  describe('POST /auth/login', () => {
    it('returns a JWT for valid credentials', async () => {
      await seedUser(prisma, { email: 'p@library.test', name: 'Pat', role: 'PATRON' });

      const res = await request(app.getHttpServer())
        .post('/auth/login')
        .send({ email: 'p@library.test', password: 'Password123!' })
        .expect(200);

      expect(res.body.access_token).toEqual(expect.any(String));
      expect(res.body.user).toMatchObject({ email: 'p@library.test', role: 'PATRON' });
      expect(JSON.stringify(res.body)).not.toContain('$2'); // no bcrypt hash leaked
    });

    it('gives the same 401 for a wrong password and an unknown email', async () => {
      await seedUser(prisma, { email: 'p@library.test', name: 'Pat', role: 'PATRON' });

      const wrongPassword = await request(app.getHttpServer())
        .post('/auth/login').send({ email: 'p@library.test', password: 'nope-nope' }).expect(401);
      const unknownEmail = await request(app.getHttpServer())
        .post('/auth/login').send({ email: 'ghost@library.test', password: 'Password123!' }).expect(401);

      expect(wrongPassword.body.message).toBe(unknownEmail.body.message);
    });

    it('rate-limits repeated attempts (429 on the 6th within a minute)', async () => {
      const attempt = () =>
        request(app.getHttpServer()).post('/auth/login').send({ email: 'x@library.test', password: 'wrong-pass' });

      for (let i = 0; i < 5; i++) await attempt().expect(401);
      await attempt().expect(429);
    });
  });

  describe('JWT protection', () => {
    it('GET /users/profile needs a valid token', async () => {
      const user = await seedUser(prisma, { email: 'p@library.test', name: 'Pat', role: 'PATRON' });

      await request(app.getHttpServer()).get('/users/profile').expect(401);
      await request(app.getHttpServer()).get('/users/profile').set(bearer('garbage.token.value')).expect(401);

      const res = await request(app.getHttpServer())
        .get('/users/profile').set(bearer(tokenFor(app, user))).expect(200);
      expect(res.body.email).toBe('p@library.test');
      expect(res.body).not.toHaveProperty('password');
    });
  });
}); 