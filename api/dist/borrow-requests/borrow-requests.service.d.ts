import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
declare enum BorrowStatus {
    PENDING = "PENDING",
    APPROVED = "APPROVED",
    REJECTED = "REJECTED",
    RETURNED = "RETURNED"
}
export declare class BorrowRequestsService {
    private readonly prisma;
    private readonly loanDays;
    private readonly ratePerDay;
    constructor(prisma: PrismaService, config: ConfigService);
    create(userId: number, dto: CreateBorrowRequestDto): Promise<any[]>;
    findMine(userId: number): any;
    findAll(status?: BorrowStatus): any;
    update(id: number, dto: UpdateBorrowRequestDto): Promise<any>;
    private approve;
    private markReturned;
}
export {};
