import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { RolesGuard } from './roles.guard';

function contextWith(user?: { role: Role }): ExecutionContext {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({ getRequest: () => ({ user }) }),
  } as unknown as ExecutionContext;
}

function guardRequiring(roles: Role[] | undefined) {
  const reflector = new Reflector();
  jest.spyOn(reflector, 'getAllAndOverride').mockReturnValue(roles);
  return new RolesGuard(reflector);
}

describe('RolesGuard', () => {
  it('allows any authenticated user when no roles are required', () => {
    expect(guardRequiring(undefined).canActivate(contextWith({ role: Role.PATRON }))).toBe(true);
  });

  it('allows a user whose role is required', () => {
    expect(guardRequiring([Role.LIBRARIAN]).canActivate(contextWith({ role: Role.LIBRARIAN }))).toBe(true);
  });

  it('blocks a patron from a librarian-only route', () => {
    expect(() => guardRequiring([Role.LIBRARIAN]).canActivate(contextWith({ role: Role.PATRON }))).toThrow(
      ForbiddenException,
    );
  });

  it('blocks a request with no user attached', () => {
    expect(() => guardRequiring([Role.LIBRARIAN]).canActivate(contextWith(undefined))).toThrow(ForbiddenException);
  });
});