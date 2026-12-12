import { BookingStatus, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBookingDto } from './dto/create-booking.dto';
export declare class BookingsService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    create(userId: number, dto: CreateBookingDto): Promise<{
        space: {
            name: string;
            id: number;
            capacity: number;
        };
    } & {
        createdAt: Date;
        id: number;
        status: import("@prisma/client").$Enums.BookingStatus;
        userId: number;
        spaceId: number;
        startTime: Date;
        endTime: Date;
        purpose: string | null;
    }>;
    findMine(userId: number): Prisma.PrismaPromise<({
        space: {
            name: string;
            id: number;
            capacity: number;
        };
    } & {
        createdAt: Date;
        id: number;
        status: import("@prisma/client").$Enums.BookingStatus;
        userId: number;
        spaceId: number;
        startTime: Date;
        endTime: Date;
        purpose: string | null;
    })[]>;
    findAll(filters: {
        spaceId?: number;
        status?: BookingStatus;
    }): Prisma.PrismaPromise<({
        user: {
            email: string;
            name: string;
            id: number;
        };
        space: {
            name: string;
            id: number;
            capacity: number;
        };
    } & {
        createdAt: Date;
        id: number;
        status: import("@prisma/client").$Enums.BookingStatus;
        userId: number;
        spaceId: number;
        startTime: Date;
        endTime: Date;
        purpose: string | null;
    })[]>;
    cancel(id: number, user: {
        id: number;
        role: Role;
    }): Promise<{
        space: {
            name: string;
            id: number;
            capacity: number;
        };
    } & {
        createdAt: Date;
        id: number;
        status: import("@prisma/client").$Enums.BookingStatus;
        userId: number;
        spaceId: number;
        startTime: Date;
        endTime: Date;
        purpose: string | null;
    }>;
}
