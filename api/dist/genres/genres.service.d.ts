import { Prisma } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service';
import { CreateGenreDto } from './dto/create-genre.dto';
import { UpdateGenreDto } from './dto/update-genre.dto';
export declare class GenresService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    create(dto: CreateGenreDto): Promise<{
        name: string;
        id: number;
        description: string | null;
    }>;
    findAll(): Prisma.PrismaPromise<({
        _count: {
            books: number;
        };
    } & {
        name: string;
        id: number;
        description: string | null;
    })[]>;
    findOne(id: number): Promise<{
        books: {
            createdAt: Date;
            updatedAt: Date;
            id: number;
            description: string | null;
            title: string;
            author: string;
            isbn: string;
            totalCopies: number;
            genreId: number;
            publishedYear: number | null;
            availableCopies: number;
        }[];
    } & {
        name: string;
        id: number;
        description: string | null;
    }>;
    update(id: number, dto: UpdateGenreDto): Promise<{
        name: string;
        id: number;
        description: string | null;
    }>;
    remove(id: number): Promise<{
        name: string;
        id: number;
        description: string | null;
    }>;
    private handleError;
}
