export declare enum BorrowStatus {
    PENDING = "PENDING",
    APPROVED = "APPROVED",
    REJECTED = "REJECTED",
    RETURNED = "RETURNED"
}
export declare class UpdateBorrowRequestDto {
    status: BorrowStatus;
    dueDate?: string;
    returnedAt?: string;
}
