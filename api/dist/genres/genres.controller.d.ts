import { CreateGenreDto } from './dto/create-genre.dto';
import { UpdateGenreDto } from './dto/update-genre.dto';
import { GenresService } from './genres.service';
export declare class GenresController {
    private readonly genresService;
    constructor(genresService: GenresService);
    create(dto: CreateGenreDto): Promise<{
        name: string;
        id: number;
        description: string | null;
    }>;
    findAll(): import("@prisma/client").Prisma.PrismaPromise<({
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
}
