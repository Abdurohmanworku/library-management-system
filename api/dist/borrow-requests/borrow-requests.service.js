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
exports.BorrowRequestsService = void 0;
const common_1 = require("@nestjs/common");
const config_1 = require("@nestjs/config");
const prisma_service_1 = require("../prisma/prisma.service");
const fine_calculator_1 = require("./fine-calculator");
var BorrowStatus;
(function (BorrowStatus) {
    BorrowStatus["PENDING"] = "PENDING";
    BorrowStatus["APPROVED"] = "APPROVED";
    BorrowStatus["REJECTED"] = "REJECTED";
    BorrowStatus["RETURNED"] = "RETURNED";
})(BorrowStatus || (BorrowStatus = {}));
const ALLOWED_TRANSITIONS = {
    [BorrowStatus.PENDING]: [BorrowStatus.APPROVED, BorrowStatus.REJECTED],
    [BorrowStatus.APPROVED]: [BorrowStatus.RETURNED],
    [BorrowStatus.REJECTED]: [],
    [BorrowStatus.RETURNED]: [],
};
const DAY_MS = 24 * 60 * 60 * 1000;
const ADMIN_INCLUDE = {
    user: { select: { id: true, name: true, email: true } },
    book: { select: { id: true, title: true, author: true } },
};
function numberFromEnv(value, fallback) {
    const n = Number(value);
    return value !== undefined && Number.isFinite(n) && n >= 0 ? n : fallback;
}
let BorrowRequestsService = class BorrowRequestsService {
    prisma;
    loanDays;
    ratePerDay;
    constructor(prisma, config) {
        this.prisma = prisma;
        this.loanDays = numberFromEnv(config.get('LOAN_PERIOD_DAYS'), 14);
        this.ratePerDay = numberFromEnv(config.get('FINE_RATE_PER_DAY'), 0.5);
    }
    async create(userId, dto) {
        const bookIds = [...new Set(dto.bookIds)];
        const books = await this.prisma.book.findMany({
            where: { id: { in: bookIds } },
            select: { id: true },
        });
        const missing = bookIds.filter((id) => !books.some((b) => b.id === id));
        if (missing.length > 0) {
            throw new common_1.NotFoundException(`Books not found: ${missing.join(', ')}`);
        }
        const open = await this.prisma.borrowRequest.findMany({
            where: {
                userId,
                bookId: { in: bookIds },
                status: { in: [BorrowStatus.PENDING, BorrowStatus.APPROVED] },
            },
            include: { book: { select: { title: true } } },
        });
        if (open.length > 0) {
            const titles = open.map((r) => r.book.title).join(', ');
            throw new common_1.ConflictException(`You already have an open request for: ${titles}`);
        }
        return this.prisma.$transaction(bookIds.map((bookId) => this.prisma.borrowRequest.create({
            data: { userId, bookId },
            include: { book: { select: { id: true, title: true, author: true } } },
        })));
    }
    findMine(userId) {
        return this.prisma.borrowRequest.findMany({
            where: { userId },
            orderBy: { requestedAt: 'desc' },
            include: { book: { select: { id: true, title: true, author: true } } },
        });
    }
    findAll(status) {
        return this.prisma.borrowRequest.findMany({
            where: status ? { status } : {},
            orderBy: { requestedAt: 'desc' },
            take: 200,
            include: ADMIN_INCLUDE,
        });
    }
    async update(id, dto) {
        const request = await this.prisma.borrowRequest.findUnique({ where: { id } });
        if (!request)
            throw new common_1.NotFoundException(`Borrow request ${id} not found`);
        const currentStatus = request.status;
        if (!ALLOWED_TRANSITIONS[currentStatus]?.includes(dto.status)) {
            throw new common_1.BadRequestException(`Cannot change a ${request.status} request to ${dto.status}`);
        }
        if (dto.dueDate && dto.status !== BorrowStatus.APPROVED) {
            throw new common_1.BadRequestException('dueDate can only be set when approving a request');
        }
        if (dto.returnedAt && dto.status !== BorrowStatus.RETURNED) {
            throw new common_1.BadRequestException('returnedAt can only be set when marking a request returned');
        }
        switch (dto.status) {
            case BorrowStatus.APPROVED:
                return this.approve(request.id, request.bookId, dto);
            case BorrowStatus.RETURNED:
                return this.markReturned(request, dto);
            default:
                return this.prisma.borrowRequest.update({
                    where: { id },
                    data: { status: dto.status },
                    include: ADMIN_INCLUDE,
                });
        }
    }
    async approve(id, bookId, dto) {
        const now = new Date();
        const dueDate = dto.dueDate ? new Date(dto.dueDate) : new Date(now.getTime() + this.loanDays * DAY_MS);
        if (dueDate <= now)
            throw new common_1.BadRequestException('dueDate must be in the future');
        return this.prisma.$transaction(async (tx) => {
            const taken = await tx.book.updateMany({
                where: { id: bookId, availableCopies: { gt: 0 } },
                data: { availableCopies: { decrement: 1 } },
            });
            if (taken.count === 0)
                throw new common_1.ConflictException('No copies of this book are available');
            return tx.borrowRequest.update({
                where: { id },
                data: { status: BorrowStatus.APPROVED, approvedAt: now, dueDate },
                include: ADMIN_INCLUDE,
            });
        });
    }
    async markReturned(request, dto) {
        const returnedAt = dto.returnedAt ? new Date(dto.returnedAt) : new Date();
        if (!request.dueDate || !request.approvedAt) {
            throw new common_1.BadRequestException('This request has no due date, so it cannot be returned');
        }
        if (returnedAt < request.approvedAt) {
            throw new common_1.BadRequestException('returnedAt cannot be before the request was approved');
        }
        const fineAmount = (0, fine_calculator_1.calculateFine)(request.dueDate, returnedAt, this.ratePerDay);
        return this.prisma.$transaction(async (tx) => {
            await tx.book.update({
                where: { id: request.bookId },
                data: { availableCopies: { increment: 1 } },
            });
            return tx.borrowRequest.update({
                where: { id: request.id },
                data: { status: BorrowStatus.RETURNED, returnedAt, fineAmount },
                include: ADMIN_INCLUDE,
            });
        });
    }
};
exports.BorrowRequestsService = BorrowRequestsService;
exports.BorrowRequestsService = BorrowRequestsService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService,
        config_1.ConfigService])
], BorrowRequestsService);
//# sourceMappingURL=borrow-requests.service.js.map