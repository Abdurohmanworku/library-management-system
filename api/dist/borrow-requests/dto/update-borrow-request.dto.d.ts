import { BorrowStatus } from '@prisma/client';
export declare class UpdateBorrowRequestDto {
    status: BorrowStatus;
    dueDate?: string;
    returnedAt?: string;
}
