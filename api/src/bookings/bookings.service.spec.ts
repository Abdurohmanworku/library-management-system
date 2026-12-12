import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BookingsService } from './bookings.service';

const HOUR = 60 * 60 * 1000;
const inHours = (h: number) => new Date(Date.now() + h * HOUR).toISOString();

function setup() {
  const prisma = {
    space: { findUnique: jest.fn() },
    booking: { findFirst: jest.fn(), create: jest.fn(), findUnique: jest.fn(), update: jest.fn() },
    $transaction: jest.fn(),
  };
  // Run the transaction callback against the same mock
  prisma.$transaction.mockImplementation((fn: (tx: typeof prisma) => unknown) => fn(prisma));
  const service = new BookingsService(prisma as unknown as PrismaService);
  return { prisma, service };
}

describe('BookingsService.create', () => {
  const space = { id: 1, name: 'Study Room A', isActive: true };

  it('rejects a booking that overlaps an existing confirmed booking (409)', async () => {
    const { prisma, service } = setup();
    prisma.space.findUnique.mockResolvedValue(space);
    prisma.booking.findFirst.mockResolvedValue({
      startTime: new Date(inHours(25)),
      endTime: new Date(inHours(27)),
    });

    await expect(
      service.create(7, { spaceId: 1, startTime: inHours(26), endTime: inHours(28) }),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.booking.create).not.toHaveBeenCalled();
  });

  it('asks the database for bookings that overlap the requested range', async () => {
    const { prisma, service } = setup();
    prisma.space.findUnique.mockResolvedValue(space);
    prisma.booking.findFirst.mockResolvedValue(null);
    prisma.booking.create.mockResolvedValue({ id: 1 });

    const start = inHours(24);
    const end = inHours(26);
    await service.create(7, { spaceId: 1, startTime: start, endTime: end });

    // overlap rule: existing.start < new.end AND existing.end > new.start
    expect(prisma.booking.findFirst).toHaveBeenCalledWith({
      where: {
        spaceId: 1,
        status: 'CONFIRMED',
        startTime: { lt: new Date(end) },
        endTime: { gt: new Date(start) },
      },
    });
  });

  it('creates the booking when the slot is free', async () => {
    const { prisma, service } = setup();
    prisma.space.findUnique.mockResolvedValue(space);
    prisma.booking.findFirst.mockResolvedValue(null);
    prisma.booking.create.mockResolvedValue({ id: 99 });

    const result = await service.create(7, { spaceId: 1, startTime: inHours(24), endTime: inHours(25) });

    expect(result).toEqual({ id: 99 });
    expect(prisma.booking.create).toHaveBeenCalledTimes(1);
  });

  it('turns a database serialization failure (P2034) into a 409', async () => {
    const { prisma, service } = setup();
    prisma.space.findUnique.mockResolvedValue(space);
    prisma.$transaction.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('write conflict', { code: 'P2034', clientVersion: 'test' }),
    );

    await expect(
      service.create(7, { spaceId: 1, startTime: inHours(24), endTime: inHours(25) }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('rejects end <= start', async () => {
    const { service } = setup();
    await expect(
      service.create(7, { spaceId: 1, startTime: inHours(26), endTime: inHours(25) }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects bookings that start in the past', async () => {
    const { service } = setup();
    await expect(
      service.create(7, { spaceId: 1, startTime: inHours(-2), endTime: inHours(1) }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects bookings longer than 4 hours', async () => {
    const { service } = setup();
    await expect(
      service.create(7, { spaceId: 1, startTime: inHours(24), endTime: inHours(29) }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('rejects unknown or inactive spaces', async () => {
    const { prisma, service } = setup();
    prisma.space.findUnique.mockResolvedValue({ ...space, isActive: false });
    await expect(
      service.create(7, { spaceId: 1, startTime: inHours(24), endTime: inHours(25) }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});

describe('BookingsService.cancel', () => {
  const booking = { id: 5, userId: 7, status: 'CONFIRMED' };

  it('lets the owner cancel', async () => {
    const { prisma, service } = setup();
    prisma.booking.findUnique.mockResolvedValue(booking);
    prisma.booking.update.mockResolvedValue({ ...booking, status: 'CANCELLED' });

    await service.cancel(5, { id: 7, role: Role.PATRON });

    expect(prisma.booking.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { status: 'CANCELLED' } }),
    );
  });

  it('forbids another patron from cancelling it', async () => {
    const { prisma, service } = setup();
    prisma.booking.findUnique.mockResolvedValue(booking);
    await expect(service.cancel(5, { id: 8, role: Role.PATRON })).rejects.toBeInstanceOf(ForbiddenException);
    expect(prisma.booking.update).not.toHaveBeenCalled();
  });

  it('lets a librarian cancel anyone\'s booking', async () => {
    const { prisma, service } = setup();
    prisma.booking.findUnique.mockResolvedValue(booking);
    prisma.booking.update.mockResolvedValue({});
    await expect(service.cancel(5, { id: 1, role: Role.LIBRARIAN })).resolves.toBeDefined();
  });

  it('rejects cancelling twice', async () => {
    const { prisma, service } = setup();
    prisma.booking.findUnique.mockResolvedValue({ ...booking, status: 'CANCELLED' });
    await expect(service.cancel(5, { id: 7, role: Role.PATRON })).rejects.toBeInstanceOf(BadRequestException);
  });

  it('404s for a missing booking', async () => {
    const { prisma, service } = setup();
    prisma.booking.findUnique.mockResolvedValue(null);
    await expect(service.cancel(5, { id: 7, role: Role.PATRON })).rejects.toBeInstanceOf(NotFoundException);
  });
});