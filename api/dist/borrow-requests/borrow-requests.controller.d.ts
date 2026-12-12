declare enum BorrowStatus {
    PENDING = "PENDING",
    APPROVED = "APPROVED",
    REJECTED = "REJECTED",
    RETURNED = "RETURNED"
}
interface AuthRequest {
    user: {
        id: number;
    };
}
import { BorrowRequestsService } from './borrow-requests.service';
import { CreateBorrowRequestDto } from './dto/create-borrow-request.dto';
import { UpdateBorrowRequestDto } from './dto/update-borrow-request.dto';
export declare class BorrowRequestsController {
    private readonly service;
    constructor(service: BorrowRequestsService);
    create(req: AuthRequest, dto: CreateBorrowRequestDto): Promise<any[]>;
    findMine(req: AuthRequest): any;
    findAll(status?: BorrowStatus): any;
    update(id: number, dto: UpdateBorrowRequestDto): Promise<any>;
}
export {};
