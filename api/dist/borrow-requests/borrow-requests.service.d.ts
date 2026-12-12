import { ConfigService } from '@nestjs/config';
import { BorrowStatus } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
export declare class BorrowRequestsService {
    private readonly prisma;
    private readonly loanDays;
    private readonly ratePerDay;
    constructor(prisma: PrismaService, config: ConfigService);
    create(userId: number, dto: CreateBorrowRequestDto): Promise<({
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
    findMine(userId: number): import("@prisma/client").Prisma.PrismaPromise<({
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
    private approve;
    private markReturned;
}
