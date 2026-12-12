import { Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
export declare class BookingsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    create(userId: number, dto: CreateBookingDto): Promise<any>;
    findMine(userId: number): any;
    findAll(filters: {
        spaceId?: number;
        status?: 'CONFIRMED' | 'CANCELLED';
    }): any;
    cancel(id: number, user: {
        id: number;
        role: Role;
    }): Promise<any>;
}
