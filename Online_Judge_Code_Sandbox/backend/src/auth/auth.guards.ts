import {
  CanActivate,
  ExecutionContext,
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '@prisma/client';
import { timingSafeEqual } from 'crypto';
import { verifyJwt } from '../common/crypto.util';
import { ROLES_KEY } from './auth.decorators';
import type { AuthenticatedRequest, AuthUser, JwtPayload } from './auth.types';

function checkAdminApiKey(req: AuthenticatedRequest): AuthUser | null {
  const expected = process.env.ADMIN_API_KEY;
  if (!expected || expected === 'replace-with-a-long-random-secret') {
    return null;
  }
  const supplied = req.headers['x-admin-api-key'];
  if (typeof supplied !== 'string') return null;

  const a = Buffer.from(supplied);
  const b = Buffer.from(expected);
  if (a.length !== b.length || !timingSafeEqual(a, b)) {
    return null;
  }

  const tenantHeader = typeof req.headers['x-tenant-id'] === 'string' ? req.headers['x-tenant-id'].trim() : null;
  return {
    userId: 'system-admin-key',
    email: 'admin-key@local',
    fullName: 'Internal Admin Key',
    tenantId: null,
    tenantSlug: tenantHeader,
    roles: [Role.SA, Role.TA, Role.PS, Role.PR, Role.CT],
    isSuperAdmin: true,
    viaApiKey: true,
  };
}

function extractBearerUser(req: AuthenticatedRequest): AuthUser | null {
  const authHeader = req.headers['authorization'];
  if (typeof authHeader !== 'string' || !authHeader.startsWith('Bearer ')) {
    return null;
  }
  const token = authHeader.slice(7).trim();
  if (!token) return null;

  const payload = verifyJwt<JwtPayload>(token);
  if (!payload || !payload.sub) return null;

  return {
    userId: payload.sub,
    email: payload.email,
    fullName: payload.fullName,
    tenantId: payload.tenantId ?? null,
    tenantSlug: payload.tenantSlug ?? null,
    roles: Array.isArray(payload.roles) ? payload.roles : [],
    isSuperAdmin: Boolean(payload.isSuperAdmin),
  };
}

@Injectable()
export class JwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = extractBearerUser(req) ?? checkAdminApiKey(req);
    if (!user) {
      throw new UnauthorizedException('Authentication required (Bearer token or valid x-admin-api-key)');
    }
    req.user = user;
    return true;
  }
}

@Injectable()
export class OptionalJwtAuthGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = extractBearerUser(req) ?? checkAdminApiKey(req);
    if (user) {
      req.user = user;
    }
    return true;
  }
}

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(private readonly reflector: Reflector) {}

  canActivate(context: ExecutionContext): boolean {
    const requiredRoles = this.reflector.getAllAndOverride<Role[]>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requiredRoles || requiredRoles.length === 0) {
      return true;
    }

    const req = context.switchToHttp().getRequest<AuthenticatedRequest>();
    const user = req.user;
    if (!user) {
      throw new UnauthorizedException('Authentication required');
    }

    if (user.isSuperAdmin || user.roles.includes(Role.SA)) {
      return true;
    }

    const hasRole = requiredRoles.some((role) => user.roles.includes(role));
    if (!hasRole) {
      throw new ForbiddenException(`Requires one of roles: ${requiredRoles.join(', ')}`);
    }
    return true;
  }
}
