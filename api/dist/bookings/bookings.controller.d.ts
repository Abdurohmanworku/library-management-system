declare const BookingStatus: {
    readonly CONFIRMED: "CONFIRMED";
    readonly CANCELLED: "CANCELLED";
};
type BookingStatus = (typeof BookingStatus)[keyof typeof BookingStatus];
import type { AuthRequest } from '../auth/auth-request.interface';
import { BookingsService } from './bookings.service';
import { CreateBookingDto } from './dto/create-booking.dto';
export declare class BookingsController {
    private readonly service;
    constructor(service: BookingsService);
    create(req: AuthRequest, dto: CreateBookingDto): Promise<any>;
    findMine(req: AuthRequest): any;
    findAll(spaceId?: number, status?: BookingStatus): any;
    cancel(id: number, req: AuthRequest): Promise<any>;
}
export {};
