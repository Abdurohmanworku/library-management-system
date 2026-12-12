import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
import { calculateFine } from './fine-calculator';

// Which status changes are legal. Anything else is rejected.
enum BorrowStatus {
  PENDING = 'PENDING',
  APPROVED = 'APPROVED',
  REJECTED = 'REJECTED',
  RETURNED = 'RETURNED',
}

const ALLOWED_TRANSITIONS: Record<BorrowStatus, BorrowStatus[]> = {
  [BorrowStatus.PENDING]: [BorrowStatus.APPROVED, BorrowStatus.REJECTED],
  [BorrowStatus.APPROVED]: [BorrowStatus.RETURNED],
  [BorrowStatus.REJECTED]: [],
  [BorrowStatus.RETURNED]: [],
};

const DAY_MS = 24 * 60 * 60 * 1000;

// What librarians see: who asked for which book
const ADMIN_INCLUDE = {
  user: { select: { id: true, name: true, email: true } },
  book: { select: { id: true, title: true, author: true } },
} as const;

function numberFromEnv(value: string | undefined, fallback: number): number {
  const n = Number(value);
  return value !== undefined && Number.isFinite(n) && n >= 0 ? n : fallback;
}

@Injectable()
export class BorrowRequestsService {
  private readonly loanDays: number;
  private readonly ratePerDay: number;

  constructor(
    private readonly prisma: PrismaService,
    config: ConfigService,
  ) {
    this.loanDays = numberFromEnv(config.get<string>('LOAN_PERIOD_DAYS'), 14);
    this.ratePerDay = numberFromEnv(config.get<string>('FINE_RATE_PER_DAY'), 0.5);
  }

  async create(userId: number, dto: CreateBorrowRequestDto) {
    const bookIds = [...new Set(dto.bookIds)];

    const books = await this.prisma.book.findMany({
      where: { id: { in: bookIds } },
      select: { id: true },
    });
    const missing = bookIds.filter((id) => !books.some((b) => b.id === id));
    if (missing.length > 0) {
      throw new NotFoundException(`Books not found: ${missing.join(', ')}`);
    }

    // A patron can't have two open requests for the same book
    const open = await (this.prisma as any).borrowRequest.findMany({
      where: {
        userId,
        bookId: { in: bookIds },
        status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED] },
      },
      include: { book: { select: { title: true } } },
    });
    if (open.length > 0) {
      const titles = open.map((r: { book: { title: string } }) => r.book.title).join(', ');
      throw new ConflictException(`You already have an open request for: ${titles}`);
    }

    // All-or-nothing: either every book is requested or none
    return this.prisma.$transaction(
      bookIds.map((bookId) =>
        (this.prisma as any).borrowRequest.create({
          data: { userId, bookId },
          include: { book: { select: { id: true, title: true, author: true } } },
        }),
      ),
    );
  }

  findMine(userId: number) {
    return (this.prisma as any).borrowRequest.findMany({
      where: { userId },
      orderBy: { requestedAt: 'desc' },
      include: { book: { select: { id: true, title: true, author: true } } },
    });
  }

  findAll(status?: BorrowStatus) {
    return (this.prisma as any).borrowRequest.findMany({
      where: status ? { status } : {},
      orderBy: { requestedAt: 'desc' },
      take: 200,
      include: ADMIN_INCLUDE,
    });
  }

  async update(id: number, dto: UpdateBorrowRequestDto) {
    const request = await (this.prisma as any).borrowRequest.findUnique({ where: { id } });
    if (!request) throw new NotFoundException(`Borrow request ${id} not found`);

    const currentStatus = request.status as BorrowStatus;
    if (!ALLOWED_TRANSITIONS[currentStatus]?.includes(dto.status)) {
      throw new BadRequestException(`Cannot change a ${request.status} request to ${dto.status}`);
    }
    if (dto.dueDate && dto.status !== BorrowStatus.APPROVED) {
      throw new BadRequestException('dueDate can only be set when approving a request');
    }
    if (dto.returnedAt && dto.status !== BorrowStatus.RETURNED) {
      throw new BadRequestException('returnedAt can only be set when marking a request returned');
    }

    switch (dto.status) {
      case BorrowStatus.APPROVED:
        return this.approve(request.id, request.bookId, dto);
      case BorrowStatus.RETURNED:
        return this.markReturned(request, dto);
      default:
        return (this.prisma as any).borrowRequest.update({
          where: { id },
          data: { status: dto.status },
          include: ADMIN_INCLUDE,
        });
    }
  }

  private async approve(id: number, bookId: number, dto: UpdateBorrowRequestDto) {
    const now = new Date();
    const dueDate = dto.dueDate ? new Date(dto.dueDate) : new Date(now.getTime() + this.loanDays * DAY_MS);
    if (dueDate <= now) throw new BadRequestException('dueDate must be in the future');

    return this.prisma.$transaction(async (tx) => {
      // Conditional decrement: only succeeds while a copy is available,
      // so two librarians can't hand out the last copy twice.
      const taken = await tx.book.updateMany({
        where: { id: bookId, availableCopies: { gt: 0 } },
        data: { availableCopies: { decrement: 1 } },
      });
      if (taken.count === 0) throw new ConflictException('No copies of this book are available');

      return (tx as any).borrowRequest.update({
        where: { id },
        data: { status: BorrowStatus.APPROVED, approvedAt: now, dueDate },
        include: ADMIN_INCLUDE,
      });
    });
  }

  private async markReturned(
    request: { id: number; bookId: number; approvedAt: Date | null; dueDate: Date | null },
    dto: UpdateBorrowRequestDto,
  ) {
    const returnedAt = dto.returnedAt ? new Date(dto.returnedAt) : new Date();
    if (!request.dueDate || !request.approvedAt) {
      throw new BadRequestException('This request has no due date, so it cannot be returned');
    }
    if (returnedAt < request.approvedAt) {
      throw new BadRequestException('returnedAt cannot be before the request was approved');
    }

    const fineAmount = calculateFine(request.dueDate, returnedAt, this.ratePerDay);

    return this.prisma.$transaction(async (tx) => {
      await tx.book.update({
        where: { id: request.bookId },
        data: { availableCopies: { increment: 1 } },
      });
      return (tx as any).borrowRequest.update({
        where: { id: request.id },
        data: { status: BorrowStatus.RETURNED, returnedAt, fineAmount },
        include: ADMIN_INCLUDE,
      });
    });
  }
}