import type { Role } from '@prisma/client';

export interface AuthUser {
  userId: string;
  email: string;
  fullName: string;
  tenantId: string | null;
  tenantSlug: string | null;
  roles: Role[];
  isSuperAdmin: boolean;
  viaApiKey?: boolean;
}

export interface JwtPayload extends Record<string, unknown> {
  sub: string;
  email: string;
  fullName: string;
  tenantId: string | null;
  tenantSlug: string | null;
  roles: Role[];
  isSuperAdmin: boolean;
}

export interface AuthenticatedRequest {
  headers: Record<string, string | string[] | undefined>;
  user?: AuthUser;
}
