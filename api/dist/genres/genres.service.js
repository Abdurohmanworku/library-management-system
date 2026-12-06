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
exports.GenresService = void 0;
const common_1 = require("@nestjs/common");
const client_1 = require("@prisma/client");
const prisma_service_1 = require("../prisma/prisma.service");
let GenresService = class GenresService {
    prisma;
    constructor(prisma) {
        this.prisma = prisma;
    }
    async create(dto) {
        try {
            return await this.prisma.genre.create({ data: dto });
        }
        catch (e) {
            this.handleError(e);
        }
    }
    findAll() {
        return this.prisma.genre.findMany({
            orderBy: { name: 'asc' },
            include: { _count: { select: { books: true } } },
        });
    }
    async findOne(id) {
        const genre = await this.prisma.genre.findUnique({
            where: { id },
            include: { books: true },
        });
        if (!genre)
            throw new common_1.NotFoundException(`Genre ${id} not found`);
        return genre;
    }
    async update(id, dto) {
        await this.findOne(id);
        try {
            return await this.prisma.genre.update({ where: { id }, data: dto });
        }
        catch (e) {
            this.handleError(e);
        }
    }
    async remove(id) {
        await this.findOne(id);
        try {
            return await this.prisma.genre.delete({ where: { id } });
        }
        catch (e) {
            this.handleError(e);
        }
    }
    handleError(e) {
        if (e instanceof client_1.Prisma.PrismaClientKnownRequestError) {
            if (e.code === 'P2002')
                throw new common_1.ConflictException('A genre with this name already exists');
            if (e.code === 'P2003') {
                throw new common_1.ConflictException('Cannot delete a genre that still has books');
            }
        }
        throw e;
    }
};
exports.GenresService = GenresService;
exports.GenresService = GenresService = __decorate([
    (0, common_1.Injectable)(),
    __metadata("design:paramtypes", [prisma_service_1.PrismaService])
], GenresService);
//# sourceMappingURL=genres.service.js.map