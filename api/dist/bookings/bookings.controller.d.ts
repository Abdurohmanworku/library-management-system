import { BookingStatus } from '@prisma/client';
import type { AuthRequest } from '../auth/auth-request.interface';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
export declare class BookingsController {
    private readonly service;
    constructor(service: BookingsService);
    create(req: AuthRequest, dto: CreateBookingDto): Promise<{
        space: {
            name: string;
            id: number;
            capacity: number;
        };
    } & {
        id: number;
        status: import("@prisma/client").$Enums.BookingStatus;
        userId: number;
        createdAt: Date;
        startTime: Date;
        endTime: Date;
        purpose: string | null;
        spaceId: number;
    }>;
    findMine(req: AuthRequest): import("@prisma/client").Prisma.PrismaPromise<({
        space: {
            name: string;
            id: number;
            capacity: number;
        };
    } & {
        id: number;
        status: import("@prisma/client").$Enums.BookingStatus;
        userId: number;
        createdAt: Date;
        startTime: Date;
        endTime: Date;
        purpose: string | null;
        spaceId: number;
    })[]>;
    findAll(spaceId?: number, status?: BookingStatus): import("@prisma/client").Prisma.PrismaPromise<({
        user: {
            name: string;
            id: number;
            email: string;
        };
        space: {
            name: string;
            id: number;
            capacity: number;
        };
    } & {
        id: number;
        status: import("@prisma/client").$Enums.BookingStatus;
        userId: number;
        createdAt: Date;
        startTime: Date;
        endTime: Date;
        purpose: string | null;
        spaceId: number;
    })[]>;
    cancel(id: number, req: AuthRequest): Promise<{
        space: {
            name: string;
            id: number;
            capacity: number;
        };
    } & {
        id: number;
        status: import("@prisma/client").$Enums.BookingStatus;
        userId: number;
        createdAt: Date;
        startTime: Date;
        endTime: Date;
        purpose: string | null;
        spaceId: number;
    }>;
}
