import { ConflictException, UnauthorizedException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { AuthService } from './auth.service';

function setup() {
  const prisma = { user: { create: jest.fn(), findUnique: jest.fn() } };
  const jwt = { signAsync: jest.fn().mockResolvedValue('signed.jwt.token') };
  const service = new AuthService(prisma as unknown as PrismaService, jwt as unknown as JwtService);
  return { prisma, jwt, service };
}

describe('AuthService.register', () => {
  it('never stores the plain-text password: it saves a bcrypt hash', async () => {
    const { prisma, service } = setup();
    prisma.user.create.mockResolvedValue({ id: 1 });

    await service.register({ email: 'a@b.test', name: 'Ann', password: 'Secret123!' });

    const { data } = prisma.user.create.mock.calls[0][0] as { data: { password: string; role?: string } };
    expect(data.password).not.toBe('Secret123!');
    expect(await bcrypt.compare('Secret123!', data.password)).toBe(true);
  });

  it('does not let the caller choose a role', async () => {
    const { prisma, service } = setup();
    prisma.user.create.mockResolvedValue({ id: 1 });

    await service.register({ email: 'a@b.test', name: 'Ann', password: 'Secret123!', role: 'LIBRARIAN' } as never);

    const { data } = prisma.user.create.mock.calls[0][0] as { data: Record<string, unknown> };
    expect(data).not.toHaveProperty('role');
  });

  it('turns a duplicate email (P2002) into a 409', async () => {
    const { prisma, service } = setup();
    prisma.user.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('unique', { code: 'P2002', clientVersion: 'test' }),
    );
    await expect(
      service.register({ email: 'a@b.test', name: 'Ann', password: 'Secret123!' }),
    ).rejects.toBeInstanceOf(ConflictException);
  });
});

describe('AuthService.login', () => {
  it('returns a token (without the password hash) for correct credentials', async () => {
    const { prisma, jwt, service } = setup();
    const hash = await bcrypt.hash('Secret123!', 4);
    prisma.user.findUnique.mockResolvedValue({
      id: 3, email: 'a@b.test', name: 'Ann', role: 'LIBRARIAN', password: hash,
    });

    const result = await service.login({ email: 'a@b.test', password: 'Secret123!' });

    expect(result.access_token).toBe('signed.jwt.token');
    expect(jwt.signAsync).toHaveBeenCalledWith({ sub: 3, email: 'a@b.test', role: 'LIBRARIAN' });
    expect(JSON.stringify(result)).not.toContain(hash);
  });

  it('rejects a wrong password', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValue({ id: 3, password: await bcrypt.hash('right', 4) });
    await expect(service.login({ email: 'a@b.test', password: 'wrong' })).rejects.toBeInstanceOf(
      UnauthorizedException,
    );
  });

  it('gives the same error for an unknown email (no user enumeration)', async () => {
    const { prisma, service } = setup();
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.login({ email: 'nobody@b.test', password: 'x' })).rejects.toThrow(
      'Invalid email or password',
    );
  });
});