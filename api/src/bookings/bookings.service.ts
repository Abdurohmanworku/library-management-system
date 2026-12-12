import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';

const MAX_BOOKING_MS = 4 * 60 * 60 * 1000;

const SPACE_SELECT = { select: { id: true, name: true, capacity: true } } as const;

@Injectable()
export class BookingsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(userId: number, dto: CreateBookingDto) {
    const start = new Date(dto.startTime);
    const end = new Date(dto.endTime);

    if (end <= start) throw new BadRequestException('endTime must be after startTime');
    if (start <= new Date()) throw new BadRequestException('Bookings must start in the future');
    if (end.getTime() - start.getTime() > MAX_BOOKING_MS) {
      throw new BadRequestException('Bookings are limited to 4 hours');
    }

    const prisma = this.prisma as typeof this.prisma & {
      space: {
        findUnique(args: { where: { id: number } }): Promise<{ name: string; isActive: boolean } | null>;
      };
    };
    const space = await prisma.space.findUnique({ where: { id: dto.spaceId } });
    if (!space || !space.isActive) throw new NotFoundException(`Space ${dto.spaceId} not found`);

    try {
      // Check + insert in one Serializable transaction, so two people booking
      // the same slot at the same moment cannot both succeed.
      return await this.prisma.$transaction(
        async (tx) => {
          const db = tx as any;

          // Two ranges overlap when each one starts before the other ends.
          const conflict = await db.booking.findFirst({
            where: {
              spaceId: dto.spaceId,
              status: 'CONFIRMED',
              startTime: { lt: end },
              endTime: { gt: start },
            },
          });
          if (conflict) {
            throw new ConflictException(
              `${space.name} is already booked from ${conflict.startTime.toISOString()} to ${conflict.endTime.toISOString()}`,
            );
          }

          return db.booking.create({
            data: { spaceId: dto.spaceId, userId, startTime: start, endTime: end, purpose: dto.purpose },
            include: { space: SPACE_SELECT },
          });
        },
        { isolationLevel: Prisma.TransactionIsolationLevel.Serializable },
      );
    } catch (e) {
      // P2034: the database aborted one of two simultaneous conflicting transactions
      if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === 'P2034') {
        throw new ConflictException('That slot was just taken. Please choose another time.');
      }
      throw e;
    }
  }

  findMine(userId: number) {
    return (this.prisma as any).booking.findMany({
      where: { userId },
      orderBy: { startTime: 'desc' },
      include: { space: SPACE_SELECT },
    });
  }

  findAll(filters: { spaceId?: number; status?: 'CONFIRMED' | 'CANCELLED' }) {
    return (this.prisma as any).booking.findMany({
      where: { spaceId: filters.spaceId, status: filters.status },
      orderBy: { startTime: 'desc' },
      take: 200,
      include: {
        space: SPACE_SELECT,
        user: { select: { id: true, name: true, email: true } },
      },
    });
  }

  async cancel(id: number, user: { id: number; role: Role }) {
    const booking = await (this.prisma as any).booking.findUnique({ where: { id } });
    if (!booking) throw new NotFoundException(`Booking ${id} not found`);

    // Owners can cancel their own bookings; librarians can cancel any
    if (booking.userId !== user.id && user.role !== Role.LIBRARIAN) {
      throw new ForbiddenException('You can only cancel your own bookings');
    }
    if (booking.status === 'CANCELLED') {
      throw new BadRequestException('This booking is already cancelled');
    }

    return (this.prisma as any).booking.update({
      where: { id },
      data: { status: 'CANCELLED' },
      include: { space: SPACE_SELECT },
    });
  }
}