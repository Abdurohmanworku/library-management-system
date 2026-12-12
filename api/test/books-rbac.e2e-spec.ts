import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { bearer, createTestApp, seedUser, tokenFor } from './helpers/create-test-app.js';
import { FakePrisma } from './helpers/fake-prisma.js';

describe('Books: catalog queries and role protection (e2e)', () => {
  let app: INestApplication;
  let prisma: FakePrisma;
  let patron: string;
  let librarian: string;

  const newBook = { title: 'Hyperion', author: 'Dan Simmons', isbn: '9780553283686', totalCopies: 3, genreId: 1 };

  beforeEach(async () => {
    ({ app, prisma } = await createTestApp());
    prisma.genre.insert({ name: 'Science Fiction' });
    prisma.genre.insert({ name: 'Mystery' });
    prisma.book.insert({ title: 'Dune', author: 'Frank Herbert', isbn: '1111111111', genreId: 1 });
    prisma.book.insert({ title: 'Foundation', author: 'Isaac Asimov', isbn: '2222222222', genreId: 1 });
    prisma.book.insert({ title: 'Gone Girl', author: 'Gillian Flynn', isbn: '3333333333', genreId: 2 });

    patron = tokenFor(app, await seedUser(prisma, { email: 'p@library.test', name: 'Pat', role: 'PATRON' }));
    librarian = tokenFor(app, await seedUser(prisma, { email: 'l@library.test', name: 'Lee', role: 'LIBRARIAN' }));
  });
  afterEach(() => app.close());

  describe('GET /books', () => {
    it('lists books with pagination metadata', async () => {
      const res = await request(app.getHttpServer()).get('/books').expect(200);
      expect(res.body.data).toHaveLength(3);
      expect(res.body.meta).toEqual({ total: 3, page: 1, limit: 10, totalPages: 1 });
    });

    it('searches by title or author, ignoring case', async () => {
      const byTitle = await request(app.getHttpServer()).get('/books?search=DUNE').expect(200);
      expect(byTitle.body.data.map((b: { title: string }) => b.title)).toEqual(['Dune']);

      const byAuthor = await request(app.getHttpServer()).get('/books?search=asimov').expect(200);
      expect(byAuthor.body.data.map((b: { title: string }) => b.title)).toEqual(['Foundation']);
    });

    it('filters by genre and combines filters', async () => {
      const genre = await request(app.getHttpServer()).get('/books?genreId=1').expect(200);
      expect(genre.body.meta.total).toBe(2);

      const both = await request(app.getHttpServer()).get('/books?genreId=2&search=dune').expect(200);
      expect(both.body.data).toHaveLength(0);
    });

    it('paginates and caps the page size', async () => {
      const page2 = await request(app.getHttpServer()).get('/books?page=2&limit=2').expect(200);
      expect(page2.body.data).toHaveLength(1);
      expect(page2.body.meta).toMatchObject({ total: 3, page: 2, limit: 2, totalPages: 2 });

      const huge = await request(app.getHttpServer()).get('/books?limit=100000').expect(200);
      expect(huge.body.meta.limit).toBe(100);
    });

    it('rejects a non-numeric genreId with 400', () =>
      request(app.getHttpServer()).get('/books?genreId=abc').expect(400));
  });

  describe('write routes are librarian-only', () => {
    it('POST /books: 401 without a token, 403 for a patron, 201 for a librarian', async () => {
      await request(app.getHttpServer()).post('/books').send(newBook).expect(401);
      await request(app.getHttpServer()).post('/books').set(bearer(patron)).send(newBook).expect(403);

      const res = await request(app.getHttpServer()).post('/books').set(bearer(librarian)).send(newBook).expect(201);
      expect(res.body).toMatchObject({ title: 'Hyperion', totalCopies: 3, availableCopies: 3 });
    });

    it('validates the body (400) and rejects duplicate ISBNs (409)', async () => {
      const post = (body: object) => request(app.getHttpServer()).post('/books').set(bearer(librarian)).send(body);

      await post({ ...newBook, totalCopies: 0 }).expect(400);
      await post({ ...newBook, title: '' }).expect(400);
      await post({ ...newBook, genreId: 'one' }).expect(400);
      await post({ ...newBook, isbn: '1111111111' }).expect(409);
    });

    it('PATCH and DELETE: 403 for a patron, allowed for a librarian', async () => {
      await request(app.getHttpServer()).patch('/books/1').set(bearer(patron)).send({ title: 'X' }).expect(403);
      await request(app.getHttpServer()).delete('/books/1').set(bearer(patron)).expect(403);

      await request(app.getHttpServer()).patch('/books/1').set(bearer(librarian)).send({ title: 'Dune Messiah' }).expect(200);
      await request(app.getHttpServer()).delete('/books/1').set(bearer(librarian)).expect(200);
      await request(app.getHttpServer()).get('/books/1').expect(404);
    });
  });
});