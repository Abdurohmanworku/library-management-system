import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { bearer, createTestApp, hoursFromNow, seedUser, tokenFor } from './helpers/create-test-app';
import { FakePrisma } from './helpers/fake-prisma';

describe('Space bookings (e2e)', () => {
  let app: INestApplication;
  let prisma: FakePrisma;
  let alice: string;
  let bob: string;
  let librarian: string;

  const book = (token: string, body: object) =>
    request(app.getHttpServer()).post('/bookings').set(bearer(token)).send(body);

  beforeEach(async () => {
    ({ app, prisma } = await createTestApp());
    prisma.space.insert({ name: 'Study Room A', capacity: 4 });
    prisma.space.insert({ name: 'Study Room B', capacity: 4 });

    alice = tokenFor(app, await seedUser(prisma, { email: 'alice@library.test', name: 'Alice', role: 'PATRON' }));
    bob = tokenFor(app, await seedUser(prisma, { email: 'bob@library.test', name: 'Bob', role: 'PATRON' }));
    librarian = tokenFor(app, await seedUser(prisma, { email: 'lee@library.test', name: 'Lee', role: 'LIBRARIAN' }));
  });
  afterEach(() => app.close());

  it('requires a login', async () => {
    await request(app.getHttpServer()).post('/bookings').send({}).expect(401);
    await request(app.getHttpServer()).get('/bookings/mine').expect(401);
  });

  it('books a free slot', async () => {
    const res = await book(alice, { spaceId: 1, startTime: hoursFromNow(24), endTime: hoursFromNow(26) }).expect(201);
    expect(res.body.space.name).toBe('Study Room A');
    expect(res.body.status).toBe('CONFIRMED');
  });

  it('rejects any overlap with 409: partial, contained, and containing', async () => {
    await book(alice, { spaceId: 1, startTime: hoursFromNow(24), endTime: hoursFromNow(26) }).expect(201);

    // starts inside the existing booking and runs past its end
    await book(bob, { spaceId: 1, startTime: hoursFromNow(25), endTime: hoursFromNow(27) }).expect(409);
    // entirely inside it
    await book(bob, { spaceId: 1, startTime: hoursFromNow(24.5), endTime: hoursFromNow(25.5) }).expect(409);
    // swallows it completely (4h is the maximum allowed length)
    await book(bob, { spaceId: 1, startTime: hoursFromNow(23), endTime: hoursFromNow(27) }).expect(409);
    // starts before it and ends inside it
    await book(bob, { spaceId: 1, startTime: hoursFromNow(23), endTime: hoursFromNow(25) }).expect(409);
  });

  it('allows back-to-back bookings and other spaces', async () => {
    await book(alice, { spaceId: 1, startTime: hoursFromNow(24), endTime: hoursFromNow(26) }).expect(201);
    // starts exactly when the first one ends
    await book(bob, { spaceId: 1, startTime: hoursFromNow(26), endTime: hoursFromNow(27) }).expect(201);
    // same time, different room
    await book(bob, { spaceId: 2, startTime: hoursFromNow(24), endTime: hoursFromNow(26) }).expect(201);
  });

  it('validates input', async () => {
    await book(alice, { spaceId: 1, startTime: hoursFromNow(26), endTime: hoursFromNow(24) }).expect(400); // end before start
    await book(alice, { spaceId: 1, startTime: hoursFromNow(-3), endTime: hoursFromNow(-1) }).expect(400); // past
    await book(alice, { spaceId: 1, startTime: hoursFromNow(24), endTime: hoursFromNow(30) }).expect(400); // > 4h
    await book(alice, { spaceId: 'one', startTime: 'soon', endTime: 'later' }).expect(400); // wrong types
    await book(alice, { spaceId: 99, startTime: hoursFromNow(24), endTime: hoursFromNow(25) }).expect(404); // no such space
  });

  it('frees the slot again after a cancellation', async () => {
    const slot = { spaceId: 1, startTime: hoursFromNow(24), endTime: hoursFromNow(26) };
    const created = await book(alice, slot).expect(201);
    await book(bob, slot).expect(409);

    await request(app.getHttpServer()).patch(`/bookings/${created.body.id}/cancel`).set(bearer(alice)).expect(200);
    await book(bob, slot).expect(201);
  });

  it('only the owner or a librarian can cancel', async () => {
    const created = await book(alice, { spaceId: 1, startTime: hoursFromNow(24), endTime: hoursFromNow(25) }).expect(201);
    const cancel = (token: string) =>
      request(app.getHttpServer()).patch(`/bookings/${created.body.id}/cancel`).set(bearer(token));

    await cancel(bob).expect(403);
    await cancel(librarian).expect(200);
    await cancel(alice).expect(400); // already cancelled
  });

  it('patrons see only their own bookings; the admin list is librarian-only', async () => {
    await book(alice, { spaceId: 1, startTime: hoursFromNow(24), endTime: hoursFromNow(25) }).expect(201);
    await book(bob, { spaceId: 2, startTime: hoursFromNow(24), endTime: hoursFromNow(25) }).expect(201);

    const mine = await request(app.getHttpServer()).get('/bookings/mine').set(bearer(alice)).expect(200);
    expect(mine.body).toHaveLength(1);

    await request(app.getHttpServer()).get('/bookings').set(bearer(alice)).expect(403);
    const all = await request(app.getHttpServer()).get('/bookings').set(bearer(librarian)).expect(200);
    expect(all.body).toHaveLength(2);
  });
});