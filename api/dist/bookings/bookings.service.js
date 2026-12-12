"use strict";
var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.BookingsService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
const MAX_BOOKING_MS = 4 * 60 * 60 * 1000;
const SPACE_SELECT = { select: { id: true, name: true, capacity: true } };
let BookingsService = class BookingsService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(userId, dto) {
        const start = new Date(dto.startTime);
        const end = new Date(dto.endTime);
        if (end <= start)
            throw new common_1.BadRequestException('endTime must be after startTime');
        if (start <= new Date())
            throw new common_1.BadRequestException('Bookings must start in the future');
        if (end.getTime() - start.getTime() > MAX_BOOKING_MS) {
            throw new common_1.BadRequestException('Bookings are limited to 4 hours');
        }
        const space = await this.prisma.space.findUnique({ where: { id: dto.spaceId } });
        if (!space || !space.isActive)
            throw new common_1.NotFoundException(`Space ${dto.spaceId} not found`);
        try {
            return await this.prisma.$transaction(async (tx) => {
                const conflict = await tx.booking.findFirst({
                    where: {
                        spaceId: dto.spaceId,
                        status: client_1.BookingStatus.CONFIRMED,
                        startTime: { lt: end },
                        endTime: { gt: start },
                    },
                });
                if (conflict) {
                    throw new common_1.ConflictException(`${space.name} is already booked from ${conflict.startTime.toISOString()} to ${conflict.endTime.toISOString()}`);
                }
                return tx.booking.create({
                    data: { spaceId: dto.spaceId, userId, startTime: start, endTime: end, purpose: dto.purpose },
                    include: { space: SPACE_SELECT },
                });
            }, { isolationLevel: client_1.Prisma.TransactionIsolationLevel.Serializable });
        }
        catch (e) {
            if (e instanceof client_1.Prisma.PrismaClientKnownRequestError && e.code === 'P2034') {
                throw new common_1.ConflictException('That slot was just taken. Please choose another time.');
            }
            throw e;
        }
    }
    findMine(userId) {
        return this.prisma.booking.findMany({
            where: { userId },
            orderBy: { startTime: 'desc' },
            include: { space: SPACE_SELECT },
        });
    }
    findAll(filters) {
        return this.prisma.booking.findMany({
            where: { spaceId: filters.spaceId, status: filters.status },
            orderBy: { startTime: 'desc' },
            take: 200,
            include: {
                space: SPACE_SELECT,
                user: { select: { id: true, name: true, email: true } },
            },
        });
    }
    async cancel(id, user) {
        const booking = await this.prisma.booking.findUnique({ where: { id } });
        if (!booking)
            throw new common_1.NotFoundException(`Booking ${id} not found`);
        if (booking.userId !== user.id && user.role !== client_1.Role.LIBRARIAN) {
            throw new common_1.ForbiddenException('You can only cancel your own bookings');
        }
        if (booking.status === client_1.BookingStatus.CANCELLED) {
            throw new common_1.BadRequestException('This booking is already cancelled');
        }
        return this.prisma.booking.update({
            where: { id },
            data: { status: client_1.BookingStatus.CANCELLED },
            include: { space: SPACE_SELECT },
        });
    }
};
exports.BookingsService = BookingsService;
exports.BookingsService = BookingsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], BookingsService);
//# sourceMappingURL=bookings.service.js.map