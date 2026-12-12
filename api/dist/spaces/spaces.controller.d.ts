import { SpacesService } from './spaces.service';
export declare class SpacesController {
    private readonly spacesService;
    constructor(spacesService: SpacesService);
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
