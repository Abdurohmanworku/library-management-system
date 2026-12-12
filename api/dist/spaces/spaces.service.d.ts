import { PrismaService } from '../prisma/prisma.service';
export declare class SpacesService {
    private readonly prisma;
    constructor(prisma: PrismaService);
    findAll(): any;
    findOne(id: number): Promise<any>;
}
