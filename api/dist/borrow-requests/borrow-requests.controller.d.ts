import { BorrowStatus } from '@prisma/client';
import type { AuthRequest } from '../auth/auth-request.interface';
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
export declare class BorrowRequestsController {
    private readonly service;
    constructor(service: BorrowRequestsService);
    create(req: AuthRequest, dto: CreateBorrowRequestDto): Promise<({
        book: {
            id: number;
            title: string;
            author: string;
        };
    } & {
        id: number;
        status: import("@prisma/client").$Enums.BorrowStatus;
        dueDate: Date | null;
        returnedAt: Date | null;
        requestedAt: Date;
        approvedAt: Date | null;
        fineAmount: import("@prisma/client/runtime/library").Decimal;
        userId: number;
        bookId: number;
    })[]>;
    findMine(req: AuthRequest): import("@prisma/client").Prisma.PrismaPromise<({
        book: {
            id: number;
            title: string;
            author: string;
        };
    } & {
        id: number;
        status: import("@prisma/client").$Enums.BorrowStatus;
        dueDate: Date | null;
        returnedAt: Date | null;
        requestedAt: Date;
        approvedAt: Date | null;
        fineAmount: import("@prisma/client/runtime/library").Decimal;
        userId: number;
        bookId: number;
    })[]>;
    findAll(status?: BorrowStatus): import("@prisma/client").Prisma.PrismaPromise<({
        user: {
            email: string;
            name: string;
            id: number;
        };
        book: {
            id: number;
            title: string;
            author: string;
        };
    } & {
        id: number;
        status: import("@prisma/client").$Enums.BorrowStatus;
        dueDate: Date | null;
        returnedAt: Date | null;
        requestedAt: Date;
        approvedAt: Date | null;
        fineAmount: import("@prisma/client/runtime/library").Decimal;
        userId: number;
        bookId: number;
    })[]>;
    update(id: number, dto: UpdateBorrowRequestDto): Promise<{
        user: {
            email: string;
            name: string;
            id: number;
        };
        book: {
            id: number;
            title: string;
            author: string;
        };
    } & {
        id: number;
        status: import("@prisma/client").$Enums.BorrowStatus;
        dueDate: Date | null;
        returnedAt: Date | null;
        requestedAt: Date;
        approvedAt: Date | null;
        fineAmount: import("@prisma/client/runtime/library").Decimal;
        userId: number;
        bookId: number;
    }>;
}
