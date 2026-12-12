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
        createdAt: Date;
        id: number;
        status: import("@prisma/client").$Enums.BookingStatus;
        userId: number;
        spaceId: number;
        startTime: Date;
        endTime: Date;
        purpose: string | null;
    }>;
    findMine(req: AuthRequest): import("@prisma/client").Prisma.PrismaPromise<({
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
    findAll(spaceId?: number, status?: BookingStatus): import("@prisma/client").Prisma.PrismaPromise<({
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
    cancel(id: number, req: AuthRequest): Promise<{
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
