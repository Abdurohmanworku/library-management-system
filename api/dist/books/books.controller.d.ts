import { BooksService } from './books.service';
import { CreateBookDto } from './dto/create-book.dto';
import { UpdateBookDto } from './dto/update-book.dto';
export declare class BooksController {
    private readonly booksService;
    constructor(booksService: BooksService);
    findAll(genreId?: number, search?: string, page?: number, limit?: number): Promise<{
        data: ({
            genre: {
                name: string;
                id: number;
                description: string | null;
            };
        } & {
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
        })[];
        meta: {
            total: number;
            page: number;
            limit: number;
            totalPages: number;
        };
    }>;
    findOne(id: number): Promise<{
        genre: {
            name: string;
            id: number;
            description: string | null;
        };
    } & {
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
    }>;
    create(dto: CreateBookDto): Promise<{
        genre: {
            name: string;
            id: number;
            description: string | null;
        };
    } & {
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
    }>;
    update(id: number, dto: UpdateBookDto): Promise<{
        genre: {
            name: string;
            id: number;
            description: string | null;
        };
    } & {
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
    }>;
    remove(id: number): Promise<{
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
    }>;
}
