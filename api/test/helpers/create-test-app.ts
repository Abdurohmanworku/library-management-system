import { INestApplication, ValidationPipe } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Test } from '@nestjs/testing';
import * as bcrypt from 'bcrypt';
import { AppModule } from '../../src/app.module';
import { PrismaService } from '../../src/prisma/prisma.service';
import { FakePrisma } from './fake-prisma';

process.env.JWT_SECRET ??= 'test-secret-not-for-production';

export interface TestContext {
  app: INestApplication;
  prisma: FakePrisma;
}

// Boots the real AppModule, but swaps the database for the in-memory fake.
export async function createTestApp(): Promise<TestContext> {
  const prisma = new FakePrisma();
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] })
    .overrideProvider(PrismaService)
    .useValue(prisma)
    .compile();

  const app = moduleRef.createNestApplication();
  app.useGlobalPipes(new ValidationPipe({ whitelist: true })); // same as main.ts
  await app.init();
  return { app, prisma };
}

export async function seedUser(
  prisma: FakePrisma,
  data: { email: string; name: string; role: 'PATRON' | 'LIBRARIAN'; password?: string },
) {
  const password = await bcrypt.hash(data.password ?? 'Password123!', 4);
  return prisma.user.insert({ ...data, password }) as { id: number; email: string; role: string };
}

// Signs a real JWT, so tests don't spend the login rate limit on getting tokens.
export function tokenFor(app: INestApplication, user: { id: number; email: string; role: string }): string {
  return app.get(JwtService, { strict: false }).sign({ sub: user.id, email: user.email, role: user.role });
}

export const bearer = (token: string) => ({ Authorization: `Bearer ${token}` });

export const hoursFromNow = (h: number) => new Date(Date.now() + h * 3_600_000).toISOString();