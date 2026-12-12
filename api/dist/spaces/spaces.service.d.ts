import { PrismaService } from '../prisma/prisma.service';
export declare class SpacesService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(): import("@prisma/client").Prisma.PrismaPromise<{
        name: string;
        id: number;
        description: string | null;
        capacity: number;
        isActive: boolean;
    }[]>;
    findOne(id: number): Promise<{
        name: string;
        id: number;
        description: string | null;
        capacity: number;
        isActive: boolean;
    }>;
}
