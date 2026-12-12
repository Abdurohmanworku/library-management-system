import { BadRequestException, ConflictException, NotFoundException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
enum BorrowStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RETURNED = 'RETURNED',
}
import { PrismaService } from '../prisma/prisma.service';
import { BorrowRequestsService } from './borrow-requests.service';

function setup() {
  const prisma = {
    book: { findMany: jest.fn(), updateMany: jest.fn(), update: jest.fn() },
    borrowRequest: { findMany: jest.fn(), findUnique: jest.fn(), create: jest.fn(), update: jest.fn() },
    $transaction: jest.fn(),
  };
  // Handles both forms: $transaction([...promises]) and $transaction(async (tx) => ...)
  prisma.$transaction.mockImplementation((arg: unknown) =>
    typeof arg === 'function' ? (arg as (tx: typeof prisma) => unknown)(prisma) : Promise.all(arg as unknown[]),
  );
  const config = { get: jest.fn() } as unknown as ConfigService; // defaults: 14 days, 0.50/day
  const service = new BorrowRequestsService(prisma as unknown as PrismaService, config);
  return { prisma, service };
}

describe('BorrowRequestsService.create', () => {
  it('404s when a requested book does not exist', async () => {
    const { prisma, service } = setup();
    prisma.book.findMany.mockResolvedValue([{ id: 1 }]);
    await expect(service.create(7, { bookIds: [1, 2] })).rejects.toBeInstanceOf(NotFoundException);
  });

  it('409s when the patron already has an open request for the book', async () => {
    const { prisma, service } = setup();
    prisma.book.findMany.mockResolvedValue([{ id: 1 }]);
    prisma.borrowRequest.findMany.mockResolvedValue([{ book: { title: 'Dune' } }]);
    await expect(service.create(7, { bookIds: [1] })).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.borrowRequest.create).not.toHaveBeenCalled();
  });

  it('creates one request per book', async () => {
    const { prisma, service } = setup();
    prisma.book.findMany.mockResolvedValue([{ id: 1 }, { id: 2 }]);
    prisma.borrowRequest.findMany.mockResolvedValue([]);
    prisma.borrowRequest.create.mockImplementation(({ data }: { data: { bookId: number } }) =>
      Promise.resolve({ id: data.bookId * 10, ...data }),
    );

    const result = await service.create(7, { bookIds: [1, 2] });

    expect(result).toHaveLength(2);
    expect(prisma.borrowRequest.create).toHaveBeenCalledTimes(2);
  });
});

describe('BorrowRequestsService.update', () => {
  const pending = { id: 1, bookId: 5, status: BorrowStatus.PENDING, approvedAt: null, dueDate: null };
  const approved = {
    id: 1,
    bookId: 5,
    status: BorrowStatus.APPROVED,
    approvedAt: new Date('2026-01-01T10:00:00Z'),
    dueDate: new Date('2026-01-15T10:00:00Z'),
  };

  it('404s for an unknown request', async () => {
    const { prisma, service } = setup();
    prisma.borrowRequest.findUnique.mockResolvedValue(null);
    await expect(service.update(1, { status: BorrowStatus.APPROVED })).rejects.toBeInstanceOf(NotFoundException);
  });

  it.each<[BorrowStatus, BorrowStatus]>([
    [BorrowStatus.RETURNED, BorrowStatus.APPROVED],
    [BorrowStatus.REJECTED, BorrowStatus.APPROVED],
    [BorrowStatus.PENDING, BorrowStatus.RETURNED],
    [BorrowStatus.APPROVED, BorrowStatus.REJECTED],
  ])('blocks the illegal transition %s -> %s', async (from, to) => {
    const { prisma, service } = setup();
    prisma.borrowRequest.findUnique.mockResolvedValue({ ...pending, status: from });
    await expect(
      service.update(1, { status: to }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('approves: takes a copy off the shelf and sets a due date about 14 days away', async () => {
    const { prisma, service } = setup();
    prisma.borrowRequest.findUnique.mockResolvedValue(pending);
    prisma.book.updateMany.mockResolvedValue({ count: 1 });
    prisma.borrowRequest.update.mockImplementation(({ data }: { data: unknown }) => Promise.resolve(data));

    const before = Date.now();
    const result = (await service.update(1, { status: BorrowStatus.APPROVED })) as unknown as { dueDate: Date };

    expect(prisma.book.updateMany).toHaveBeenCalledWith({
      where: { id: 5, availableCopies: { gt: 0 } },
      data: { availableCopies: { decrement: 1 } },
    });
    const days = (result.dueDate.getTime() - before) / 86_400_000;
    expect(days).toBeGreaterThan(13.99);
    expect(days).toBeLessThan(14.01);
  });

  it('refuses to approve when no copies are available (and does not change the request)', async () => {
    const { prisma, service } = setup();
    prisma.borrowRequest.findUnique.mockResolvedValue(pending);
    prisma.book.updateMany.mockResolvedValue({ count: 0 });

    await expect(service.update(1, { status: BorrowStatus.APPROVED })).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.borrowRequest.update).not.toHaveBeenCalled();
  });

  it('rejects a due date in the past', async () => {
    const { prisma, service } = setup();
    prisma.borrowRequest.findUnique.mockResolvedValue(pending);
    await expect(
      service.update(1, { status: BorrowStatus.APPROVED, dueDate: '2000-01-01T00:00:00Z' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('computes the fine on a late return and puts the copy back', async () => {
    const { prisma, service } = setup();
    prisma.borrowRequest.findUnique.mockResolvedValue(approved);
    prisma.borrowRequest.update.mockImplementation(({ data }: { data: unknown }) => Promise.resolve(data));
    prisma.book.update.mockResolvedValue({});

    // due 15 Jan, returned 18 Jan => 3 days late x 0.50 = 1.50
    await service.update(1, { status: BorrowStatus.RETURNED, returnedAt: '2026-01-18T09:00:00Z' });

    expect(prisma.borrowRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ status: 'RETURNED', fineAmount: 1.5 }),
      }),
    );
    expect(prisma.book.update).toHaveBeenCalledWith({
      where: { id: 5 },
      data: { availableCopies: { increment: 1 } },
    });
  });

  it('charges no fine for an on-time return', async () => {
    const { prisma, service } = setup();
    prisma.borrowRequest.findUnique.mockResolvedValue(approved);
    prisma.borrowRequest.update.mockImplementation(({ data }: { data: unknown }) => Promise.resolve(data));
    prisma.book.update.mockResolvedValue({});

    await service.update(1, { status: BorrowStatus.RETURNED, returnedAt: '2026-01-10T09:00:00Z' });

    expect(prisma.borrowRequest.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ fineAmount: 0 }) }),
    );
  });

  it('rejects a return dated before the loan started', async () => {
    const { prisma, service } = setup();
    prisma.borrowRequest.findUnique.mockResolvedValue(approved);
    await expect(
      service.update(1, { status: BorrowStatus.RETURNED, returnedAt: '2025-12-01T00:00:00Z' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects dueDate/returnedAt supplied with the wrong status', async () => {
    const { prisma, service } = setup();
    prisma.borrowRequest.findUnique.mockResolvedValue(pending);
    await expect(
      service.update(1, { status: BorrowStatus.REJECTED, dueDate: '2099-01-01T00:00:00Z' }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });
});