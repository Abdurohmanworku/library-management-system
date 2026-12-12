import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class SpacesService {
  constructor(private readonly prisma: PrismaService) {}

  findAll() {
    return (this.prisma as any).space.findMany({ where: { isActive: true }, orderBy: { name: 'asc' } });
  }

  async findOne(id: number) {
    const space = await (this.prisma as any).space.findUnique({ where: { id } });
    if (!space) throw new NotFoundException(`Space ${id} not found`);
    return space;
  }
}