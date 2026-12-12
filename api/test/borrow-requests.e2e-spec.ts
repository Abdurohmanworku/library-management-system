import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { bearer, createTestApp, hoursFromNow, seedUser, tokenFor } from './helpers/create-test-app';
import { FakePrisma } from './helpers/fake-prisma';

const DAY = 24;

describe('Borrow requests, stock and fines (e2e)', () => {
  let app: INestApplication;
  let prisma: FakePrisma;
  let alice: string;
  let bob: string;
  let librarian: string;

  const borrow = (token: string, bookIds: number[]) =>
    request(app.getHttpServer()).post('/borrow-requests').set(bearer(token)).send({ bookIds });
  const patch = (token: string, id: number, body: object) =>
    request(app.getHttpServer()).patch(`/borrow-requests/${id}`).set(bearer(token)).send(body);
  const copies = (bookId: number) => (prisma.book.rows.find((b) => b.id === bookId) as { availableCopies: number }).availableCopies;

  beforeEach(async () => {
    ({ app, prisma } = await createTestApp());
    prisma.genre.insert({ name: 'Fiction' });
    prisma.book.insert({ title: 'Dune', author: 'Frank Herbert', isbn: '1111111111', genreId: 1, totalCopies: 2, availableCopies: 2 });
    prisma.book.insert({ title: 'Emma', author: 'Jane Austen', isbn: '2222222222', genreId: 1, totalCopies: 1, availableCopies: 1 });

    alice = tokenFor(app, await seedUser(prisma, { email: 'alice@library.test', name: 'Alice', role: 'PATRON' }));
    bob = tokenFor(app, await seedUser(prisma, { email: 'bob@library.test', name: 'Bob', role: 'PATRON' }));
    librarian = tokenFor(app, await seedUser(prisma, { email: 'lee@library.test', name: 'Lee', role: 'LIBRARIAN' }));
  });
  afterEach(() => app.close());

  it('creates one PENDING request per book on the reading list', async () => {
    const res = await borrow(alice, [1, 2]).expect(201);
    expect(res.body).toHaveLength(2);
    expect(res.body.every((r: { status: string }) => r.status === 'PENDING')).toBe(true);
  });

  it('validates the request and blocks duplicates', async () => {
    await borrow(alice, []).expect(400);
    await borrow(alice, [1, 1]).expect(400); // duplicate ids
    await borrow(alice, [99]).expect(404); // unknown book
    await borrow(alice, [1]).expect(201);
    await borrow(alice, [1]).expect(409); // already requested
    await request(app.getHttpServer()).post('/borrow-requests').send({ bookIds: [1] }).expect(401);
  });

  it('only librarians can list and update requests', async () => {
    await borrow(alice, [1]).expect(201);

    await request(app.getHttpServer()).get('/borrow-requests').set(bearer(alice)).expect(403);
    await patch(alice, 1, { status: 'APPROVED' }).expect(403);

    const list = await request(app.getHttpServer()).get('/borrow-requests?status=PENDING').set(bearer(librarian)).expect(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0].user.email).toBe('alice@library.test');
  });

  it('patrons see only their own requests', async () => {
    await borrow(alice, [1]).expect(201);
    await borrow(bob, [2]).expect(201);

    const mine = await request(app.getHttpServer()).get('/borrow-requests/mine').set(bearer(alice)).expect(200);
    expect(mine.body).toHaveLength(1);
    expect(mine.body[0].book.title).toBe('Dune');
  });

  it('approving takes a copy off the shelf and sets a due date; returning puts it back', async () => {
    await borrow(alice, [1]).expect(201);

    const approved = await patch(librarian, 1, { status: 'APPROVED' }).expect(200);
    expect(approved.body.status).toBe('APPROVED');
    expect(approved.body.dueDate).toEqual(expect.any(String));
    expect(copies(1)).toBe(1);

    const returned = await patch(librarian, 1, { status: 'RETURNED' }).expect(200);
    expect(returned.body.status).toBe('RETURNED');
    expect(Number(returned.body.fineAmount)).toBe(0); // returned on time
    expect(copies(1)).toBe(2);
  });

  it('charges a fine for a late return (3 days late x 0.50 = 1.50)', async () => {
    await borrow(alice, [1]).expect(201);
    const dueDate = hoursFromNow(2 * DAY);
    await patch(librarian, 1, { status: 'APPROVED', dueDate }).expect(200);

    const lateReturn = new Date(new Date(dueDate).getTime() + 3 * DAY * 3_600_000).toISOString();
    const res = await patch(librarian, 1, { status: 'RETURNED', returnedAt: lateReturn }).expect(200);

    expect(Number(res.body.fineAmount)).toBe(1.5);
  });

  it('never hands out the last copy twice', async () => {
    await borrow(alice, [2]).expect(201); // Emma has 1 copy
    await borrow(bob, [2]).expect(201);

    await patch(librarian, 1, { status: 'APPROVED' }).expect(200);
    await patch(librarian, 2, { status: 'APPROVED' }).expect(409); // none left
    expect(copies(2)).toBe(0);
  });

  it('enforces the status lifecycle', async () => {
    await borrow(alice, [1]).expect(201);

    await patch(librarian, 1, { status: 'RETURNED' }).expect(400); // not checked out yet
    await patch(librarian, 1, { status: 'REJECTED' }).expect(200);
    await patch(librarian, 1, { status: 'APPROVED' }).expect(400); // rejected is final
    await patch(librarian, 1, { status: 'BANANA' }).expect(400); // not a status
    await patch(librarian, 99, { status: 'APPROVED' }).expect(404);
  });
});