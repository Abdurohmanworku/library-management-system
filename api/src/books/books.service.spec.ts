import { ConflictException, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { BooksService } from './books.service';

function setup() {
  const prisma = {
    book: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      findUnique: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  return { prisma, service: new BooksService(prisma as unknown as PrismaService) };
}

const prismaError = (code: string) =>
  new Prisma.PrismaClientKnownRequestError('db error', { code, clientVersion: 'test' });

describe('BooksService.findAll', () => {
  it('uses an empty filter when nothing is supplied', async () => {
    const { prisma, service } = setup();
    await service.findAll({});
    expect(prisma.book.findMany).toHaveBeenCalledWith(expect.objectContaining({ where: {}, skip: 0, take: 10 }));
  });

  it('searches title OR author, case-insensitively, and filters by genre', async () => {
    const { prisma, service } = setup();
    await service.findAll({ genreId: 3, search: '  dune ' });

    expect(prisma.book.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          genreId: 3,
          OR: [
            { title: { contains: 'dune', mode: 'insensitive' } },
            { author: { contains: 'dune', mode: 'insensitive' } },
          ],
        },
      }),
    );
  });

  it('turns page and limit into skip and take, and reports totals', async () => {
    const { prisma, service } = setup();
    prisma.book.count.mockResolvedValue(25);

    const result = await service.findAll({ page: 3, limit: 10 });

    expect(prisma.book.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 20, take: 10 }));
    expect(result.meta).toEqual({ total: 25, page: 3, limit: 10, totalPages: 3 });
  });

  it('caps the page size at 100 and clamps a bad page to 1', async () => {
    const { prisma, service } = setup();
    const result = await service.findAll({ page: -4, limit: 100000 });
    expect(prisma.book.findMany).toHaveBeenCalledWith(expect.objectContaining({ skip: 0, take: 100 }));
    expect(result.meta.page).toBe(1);
    expect(result.meta.limit).toBe(100);
  });
});

describe('BooksService writes', () => {
  it('starts availableCopies equal to totalCopies', async () => {
    const { prisma, service } = setup();
    prisma.book.create.mockResolvedValue({});
    await service.create({ title: 'T', author: 'A', isbn: '1234567890', totalCopies: 4, genreId: 1 });
    expect(prisma.book.create).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ totalCopies: 4, availableCopies: 4 }) }),
    );
  });

  it('keeps availableCopies in step when totalCopies changes (never below 0)', async () => {
    const { prisma, service } = setup();
    prisma.book.findUnique.mockResolvedValue({ id: 1, totalCopies: 5, availableCopies: 2 });
    prisma.book.update.mockResolvedValue({});

    await service.update(1, { totalCopies: 3 }); // 2 fewer copies in total

    expect(prisma.book.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: expect.objectContaining({ totalCopies: 3, availableCopies: 0 }) }),
    );
  });

  it('maps a duplicate ISBN to a 409', async () => {
    const { prisma, service } = setup();
    prisma.book.create.mockRejectedValue(prismaError('P2002'));
    await expect(
      service.create({ title: 'T', author: 'A', isbn: '1234567890', totalCopies: 1, genreId: 1 }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it('refuses to delete a book that has borrow history', async () => {
    const { prisma, service } = setup();
    prisma.book.findUnique.mockResolvedValue({ id: 1 });
    prisma.book.delete.mockRejectedValue(prismaError('P2003'));
    await expect(service.remove(1)).rejects.toBeInstanceOf(ConflictException);
  });

  it('404s when the book does not exist', async () => {
    const { prisma, service } = setup();
    prisma.book.findUnique.mockResolvedValue(null);
    await expect(service.findOne(404)).rejects.toBeInstanceOf(NotFoundException);
  });
});