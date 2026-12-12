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
exports.BooksService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
let BooksService = class BooksService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(dto) {
        try {
            return await this.prisma.book.create({
                data: { ...dto, availableCopies: dto.totalCopies },
                include: { genre: true },
            });
        }
        catch (e) {
            this.handleError(e);
        }
    }
    async findAll({ genreId, search, page = 1, limit = 10 }) {
        const safePage = Math.max(1, page);
        const safeLimit = Math.min(Math.max(1, limit), 100);
        const where = {};
        if (genreId)
            where.genreId = genreId;
        if (search?.trim()) {
            where.OR = [
                { title: { contains: search.trim(), mode: 'insensitive' } },
                { author: { contains: search.trim(), mode: 'insensitive' } },
            ];
        }
        const [data, total] = await Promise.all([
            this.prisma.book.findMany({
                where,
                include: { genre: true },
                orderBy: { title: 'asc' },
                skip: (safePage - 1) * safeLimit,
                take: safeLimit,
            }),
            this.prisma.book.count({ where }),
        ]);
        return {
            data,
            meta: {
                total,
                page: safePage,
                limit: safeLimit,
                totalPages: Math.ceil(total / safeLimit),
            },
        };
    }
    async findOne(id) {
        const book = await this.prisma.book.findUnique({
            where: { id },
            include: { genre: true },
        });
        if (!book)
            throw new common_1.NotFoundException(`Book ${id} not found`);
        return book;
    }
    async update(id, dto) {
        const existing = await this.findOne(id);
        const data = { ...dto };
        if (dto.totalCopies !== undefined) {
            const diff = dto.totalCopies - existing.totalCopies;
            data.availableCopies = Math.max(0, existing.availableCopies + diff);
        }
        try {
            return await this.prisma.book.update({
                where: { id },
                data,
                include: { genre: true },
            });
        }
        catch (e) {
            this.handleError(e);
        }
    }
    async remove(id) {
        await this.findOne(id);
        try {
            return await this.prisma.book.delete({ where: { id } });
        }
        catch (e) {
            if (e instanceof client_1.Prisma.PrismaClientKnownRequestError && e.code === 'P2003') {
                throw new common_1.ConflictException('Cannot delete a book that has borrow history');
            }
            throw e;
        }
    }
    handleError(e) {
        if (e instanceof client_1.Prisma.PrismaClientKnownRequestError) {
            if (e.code === 'P2002')
                throw new common_1.ConflictException('A book with this ISBN already exists');
            if (e.code === 'P2003')
                throw new common_1.BadRequestException('genreId does not match any genre');
        }
        throw e;
    }
};
exports.BooksService = BooksService;
exports.BooksService = BooksService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], BooksService);
//# sourceMappingURL=books.service.js.map