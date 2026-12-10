import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { Role, TenantStatus } from '@prisma/client';
import {
  generateOpaqueToken,
  hashPassword,
  sha256Hex,
  signJwt,
  verifyPassword,
} from '../common/crypto.util';
import { PrismaService } from '../prisma.service';
import type { LoginDto, RegisterDto, SwitchTenantDto } from './auth.dto';
import type { AuthUser, JwtPayload } from './auth.types';

const ACCESS_TOKEN_TTL_SECONDS = Number(process.env.JWT_ACCESS_TTL_SECONDS || 900); // 15 min
const REFRESH_TOKEN_TTL_DAYS = Number(process.env.JWT_REFRESH_TTL_DAYS || 7);

@Injectable()
export class AuthService {
  constructor(private readonly db: PrismaService) {}

  async resolveTenant(slug: string) {
    const normalized = slug.trim().toLowerCase();
    if (!normalized) {
      throw new BadRequestException('Tenant slug is required');
    }

    const tenant = await this.db.tenant.findUnique({
      where: { slug: normalized },
      select: {
        id: true,
        slug: true,
        name: true,
        shortName: true,
        logoUrl: true,
        brandColor: true,
        plan: true,
        status: true,
      },
    });

    if (!tenant) {
      throw new NotFoundException(`Tenant "${normalized}" not found`);
    }
    if (tenant.status !== TenantStatus.ACTIVE) {
      throw new ForbiddenException(`Tenant "${normalized}" is suspended`);
    }
    return tenant;
  }

  async listActiveTenants() {
    return this.db.tenant.findMany({
      where: { status: TenantStatus.ACTIVE },
      select: {
        id: true,
        slug: true,
        name: true,
        shortName: true,
        logoUrl: true,
        brandColor: true,
        plan: true,
      },
      orderBy: { name: 'asc' },
    });
  }

  async register(dto: RegisterDto, headerTenantSlug?: string) {
    const email = dto.email.trim().toLowerCase();
    const existing = await this.db.user.findUnique({ where: { email } });
    if (existing) {
      throw new ConflictException('Email is already registered');
    }

    const slug = (dto.tenantSlug || headerTenantSlug || '').trim().toLowerCase();
    let tenant = slug
      ? await this.resolveTenant(slug)
      : await this.db.tenant.findFirst({
          where: { status: TenantStatus.ACTIVE },
          orderBy: { createdAt: 'asc' },
          select: { id: true, slug: true, name: true, shortName: true, logoUrl: true, brandColor: true, plan: true, status: true },
        });

    if (!tenant) {
      tenant = await this.db.tenant.create({
        data: {
          slug: slug || 'default',
          name: 'Default Organization',
          shortName: 'Default',
        },
        select: { id: true, slug: true, name: true, shortName: true, logoUrl: true, brandColor: true, plan: true, status: true },
      });
    }

    const passwordHash = hashPassword(dto.password);
    const created = await this.db.$transaction(async (tx) => {
      const user = await tx.user.create({
        data: {
          username: email,
          email,
          passwordHash,
          fullName: dto.fullName.trim(),
          department: dto.department?.trim() ?? '',
        },
      });
      const membership = await tx.tenantMember.create({
        data: {
          tenantId: tenant.id,
          userId: user.id,
          roles: [Role.CT],
        },
      });
      return { user, membership };
    });

    const tokens = await this.issueTokens({
      userId: created.user.id,
      email: created.user.email,
      fullName: created.user.fullName,
      isSuperAdmin: created.user.isSuperAdmin,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      roles: created.membership.roles,
    });

    return {
      userId: created.user.id,
      user: {
        id: created.user.id,
        email: created.user.email,
        fullName: created.user.fullName,
        department: created.user.department,
        roles: created.membership.roles,
        isSuperAdmin: created.user.isSuperAdmin,
      },
      tenant,
      memberships: [{
        tenantId: tenant.id,
        tenantSlug: tenant.slug,
        tenantName: tenant.name,
        tenantShortName: tenant.shortName,
        brandColor: tenant.brandColor,
        plan: tenant.plan,
        roles: created.membership.roles,
      }],
      ...tokens,
    };
  }

  async login(dto: LoginDto, headerTenantSlug?: string) {
    const email = dto.email.trim().toLowerCase();
    const user = await this.db.user.findUnique({
      where: { email },
      include: {
        memberships: {
          include: {
            tenant: {
              select: {
                id: true,
                slug: true,
                name: true,
                shortName: true,
                logoUrl: true,
                brandColor: true,
                plan: true,
                status: true,
              },
            },
          },
        },
      },
    });

    if (!user || !user.isActive || !verifyPassword(dto.password, user.passwordHash)) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const activeMemberships = user.memberships.filter((m) => m.tenant.status === TenantStatus.ACTIVE);
    const requestedSlug = (dto.tenantSlug || headerTenantSlug || '').trim().toLowerCase();

    let activeTenant: {
      id: string;
      slug: string;
      name: string;
      shortName: string;
      logoUrl: string | null;
      brandColor: string;
      plan: string;
    } | null = null;
    let activeRoles: Role[] = user.isSuperAdmin ? [Role.SA] : [];

    if (requestedSlug) {
      const matched = activeMemberships.find((m) => m.tenant.slug === requestedSlug);
      if (matched) {
        activeTenant = matched.tenant;
        activeRoles = user.isSuperAdmin
          ? Array.from(new Set([...matched.roles, Role.SA]))
          : matched.roles;
      } else if (user.isSuperAdmin) {
        const tenant = await this.resolveTenant(requestedSlug);
        activeTenant = tenant;
        activeRoles = [Role.SA, Role.TA, Role.PS, Role.PR, Role.CT];
      } else {
        throw new ForbiddenException(`Tài khoản của bạn chưa thuộc tổ chức "${requestedSlug}". Hãy chọn đúng tổ chức hoặc liên hệ quản trị viên để được cấp quyền.`);
      }
    } else if (activeMemberships.length > 0) {
      const first = activeMemberships[0];
      activeTenant = first.tenant;
      activeRoles = user.isSuperAdmin
        ? Array.from(new Set([...first.roles, Role.SA]))
        : first.roles;
    } else if (!user.isSuperAdmin) {
      throw new ForbiddenException('User has no active tenant membership');
    }

    const tokens = await this.issueTokens({
      userId: user.id,
      email: user.email,
      fullName: user.fullName,
      isSuperAdmin: user.isSuperAdmin,
      tenantId: activeTenant?.id ?? null,
      tenantSlug: activeTenant?.slug ?? null,
      roles: activeRoles,
    });

    return {
      ...tokens,
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        department: user.department,
        roles: activeRoles,
        isSuperAdmin: user.isSuperAdmin,
      },
      tenant: activeTenant,
      memberships: activeMemberships.map((m) => ({
        tenantId: m.tenant.id,
        tenantSlug: m.tenant.slug,
        tenantName: m.tenant.name,
        tenantShortName: m.tenant.shortName,
        brandColor: m.tenant.brandColor,
        plan: m.tenant.plan,
        roles: m.roles,
      })),
    };
  }

  async refresh(rawRefreshToken: string) {
    const tokenHash = sha256Hex(rawRefreshToken);
    const stored = await this.db.refreshToken.findUnique({
      where: { tokenHash },
      include: {
        user: {
          include: {
            memberships: {
              include: { tenant: true },
            },
          },
        },
        tenant: true,
      },
    });

    if (!stored || !stored.user.isActive || stored.revokedAt || stored.expiresAt <= new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    await this.db.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    let tenantId: string | null = stored.tenantId;
    let tenantSlug: string | null = stored.tenant?.slug ?? null;
    let roles: Role[] = stored.user.isSuperAdmin ? [Role.SA] : [];

    if (tenantId) {
      const membership = stored.user.memberships.find(
        (m) => m.tenantId === tenantId && m.tenant.status === TenantStatus.ACTIVE,
      );
      if (membership) {
        roles = stored.user.isSuperAdmin
          ? Array.from(new Set([...membership.roles, Role.SA]))
          : membership.roles;
      } else if (!stored.user.isSuperAdmin) {
        throw new ForbiddenException('Tenant membership is no longer active');
      }
    }

    return this.issueTokens({
      userId: stored.user.id,
      email: stored.user.email,
      fullName: stored.user.fullName,
      isSuperAdmin: stored.user.isSuperAdmin,
      tenantId,
      tenantSlug,
      roles,
    });
  }

  async switchTenant(currentUser: AuthUser, dto: SwitchTenantDto) {
    if (currentUser.viaApiKey) {
      throw new BadRequestException('Cannot switch tenant with static API key');
    }

    const tenant = await this.resolveTenant(dto.tenantSlug);
    const membership = await this.db.tenantMember.findUnique({
      where: {
        tenantId_userId: {
          tenantId: tenant.id,
          userId: currentUser.userId,
        },
      },
    });

    if (!membership && !currentUser.isSuperAdmin) {
      throw new ForbiddenException(`Bạn chưa là thành viên của tổ chức "${tenant.slug}". Hãy liên hệ quản trị viên để được cấp quyền.`);
    }

    const roles = currentUser.isSuperAdmin
      ? Array.from(new Set([...(membership?.roles ?? [Role.TA, Role.PS, Role.PR, Role.CT]), Role.SA]))
      : membership!.roles;

    const tokens = await this.issueTokens({
      userId: currentUser.userId,
      email: currentUser.email,
      fullName: currentUser.fullName,
      isSuperAdmin: currentUser.isSuperAdmin,
      tenantId: tenant.id,
      tenantSlug: tenant.slug,
      roles,
    });

    return {
      ...tokens,
      tenant,
      roles,
    };
  }

  async logout(currentUser: AuthUser | undefined, rawRefreshToken?: string) {
    if (rawRefreshToken) {
      const tokenHash = sha256Hex(rawRefreshToken);
      await this.db.refreshToken.updateMany({
        where: { tokenHash, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    } else if (currentUser && !currentUser.viaApiKey) {
      await this.db.refreshToken.updateMany({
        where: { userId: currentUser.userId, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }
    return { loggedOut: true };
  }

  async me(currentUser: AuthUser) {
    if (currentUser.viaApiKey) {
      return { user: currentUser, memberships: [] };
    }

    const user = await this.db.user.findUnique({
      where: { id: currentUser.userId },
      select: {
        id: true,
        email: true,
        fullName: true,
        department: true,
        isSuperAdmin: true,
        memberships: {
          include: {
            tenant: {
              select: {
                id: true,
                slug: true,
                name: true,
                shortName: true,
                brandColor: true,
                plan: true,
                status: true,
              },
            },
          },
        },
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
        department: user.department,
        isSuperAdmin: user.isSuperAdmin,
        activeTenantId: currentUser.tenantId,
        activeTenantSlug: currentUser.tenantSlug,
        roles: currentUser.roles,
      },
      memberships: user.memberships
        .filter((m) => m.tenant.status === TenantStatus.ACTIVE)
        .map((m) => ({
          tenantId: m.tenant.id,
          tenantSlug: m.tenant.slug,
          tenantName: m.tenant.name,
          tenantShortName: m.tenant.shortName,
          brandColor: m.tenant.brandColor,
          plan: m.tenant.plan,
          roles: m.roles,
        })),
    };
  }

  private async issueTokens(params: {
    userId: string;
    email: string;
    fullName: string;
    isSuperAdmin: boolean;
    tenantId: string | null;
    tenantSlug: string | null;
    roles: Role[];
  }) {
    const payload: JwtPayload = {
      sub: params.userId,
      email: params.email,
      fullName: params.fullName,
      tenantId: params.tenantId,
      tenantSlug: params.tenantSlug,
      roles: params.roles,
      isSuperAdmin: params.isSuperAdmin,
    };

    const accessToken = signJwt(payload, { expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS });
    const refreshToken = generateOpaqueToken(48);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60 * 1000);

    await this.db.refreshToken.create({
      data: {
        userId: params.userId,
        tenantId: params.tenantId,
        tokenHash: sha256Hex(refreshToken),
        expiresAt,
      },
    });

    return {
      accessToken,
      refreshToken,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    };
  }
}
