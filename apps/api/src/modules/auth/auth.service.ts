import { ForbiddenException, Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { Prisma } from '@prisma/client';
import { MeResponse, ROLE_PERMISSIONS, RoleKey } from '@societyos/shared';
import * as argon2 from 'argon2';
import { createHash, randomBytes } from 'crypto';
import { SocietyMembershipClaim } from '../../common/types/request-with-user';
import { PrismaService } from '../../prisma/prisma.service';
import { AccessTokenPayload } from './auth.types';

const userInclude = { roles: { include: { role: true, society: true } } } as const;
type UserWithRoles = Prisma.UserGetPayload<{ include: typeof userInclude }>;

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  private buildMemberships(user: UserWithRoles): SocietyMembershipClaim[] {
    const bySociety = new Map<string, { roleKey: string; permissions: Set<string> }>();
    for (const ur of user.roles) {
      if (!ur.societyId) continue;
      const perms = ROLE_PERMISSIONS[ur.role.key as RoleKey] ?? [];
      const existing = bySociety.get(ur.societyId);
      if (existing) {
        perms.forEach((p) => existing.permissions.add(p));
      } else {
        bySociety.set(ur.societyId, { roleKey: ur.role.key, permissions: new Set(perms) });
      }
    }
    return Array.from(bySociety.entries()).map(([societyId, v]) => ({
      societyId,
      roleKey: v.roleKey,
      permissions: Array.from(v.permissions),
    }));
  }

  private pickActiveSocietyId(memberships: SocietyMembershipClaim[], previous?: string | null): string | null {
    if (previous && memberships.some((m) => m.societyId === previous)) return previous;
    if (memberships.length === 1) return memberships[0].societyId;
    return null;
  }

  private signAccessToken(
    user: UserWithRoles,
    preferredSocietyId: string | null,
  ): { token: string; expiresIn: number } {
    const memberships = this.buildMemberships(user);
    const payload: AccessTokenPayload = {
      sub: user.id,
      isPlatformAdmin: user.isPlatformAdmin,
      activeSocietyId: this.pickActiveSocietyId(memberships, preferredSocietyId),
      memberships,
    };
    const ttlMinutes = this.config.get<number>('ACCESS_TOKEN_TTL_MINUTES') ?? 15;
    // A unique jti keeps every issued token distinct, even two signed in the same second.
    const token = this.jwt.sign(payload, { expiresIn: `${ttlMinutes}m`, jwtid: randomBytes(12).toString('hex') });
    return { token, expiresIn: ttlMinutes * 60 };
  }

  private async issueRefreshToken(userId: string, userAgent?: string, ip?: string): Promise<string> {
    const raw = randomBytes(48).toString('hex');
    const tokenHash = createHash('sha256').update(raw).digest('hex');
    const ttlDays = this.config.get<number>('REFRESH_TOKEN_TTL_DAYS') ?? 7;
    const expiresAt = new Date(Date.now() + ttlDays * 24 * 60 * 60 * 1000);
    await this.prisma.refreshToken.create({
      data: { userId, tokenHash, expiresAt, userAgent, ip },
    });
    return raw;
  }

  async login(email: string, password: string, meta: { userAgent?: string; ip?: string }) {
    const user = await this.prisma.user.findUnique({ where: { email }, include: userInclude });
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Invalid email or password');
    }
    const valid = await argon2.verify(user.passwordHash, password);
    if (!valid) {
      throw new UnauthorizedException('Invalid email or password');
    }

    const { token, expiresIn } = this.signAccessToken(user, null);
    const refreshToken = await this.issueRefreshToken(user.id, meta.userAgent, meta.ip);
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });

    return {
      accessToken: token,
      refreshToken,
      expiresIn,
      user: this.toMeResponse(user, this.pickActiveSocietyId(this.buildMemberships(user))),
    };
  }

  async refresh(rawToken: string, meta: { userAgent?: string; ip?: string }) {
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    const existing = await this.prisma.refreshToken.findUnique({ where: { tokenHash } });
    if (!existing || existing.revokedAt || existing.expiresAt < new Date()) {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }
    const user = await this.prisma.user.findUnique({ where: { id: existing.userId }, include: userInclude });
    if (!user || user.status !== 'ACTIVE') {
      throw new UnauthorizedException('Invalid or expired refresh token');
    }

    // Rotate: revoke the used token and issue a fresh pair. Permissions are re-derived
    // from the DB (not the old token) so role changes since last login take effect.
    await this.prisma.refreshToken.update({ where: { id: existing.id }, data: { revokedAt: new Date() } });
    const { token, expiresIn } = this.signAccessToken(user, null);
    const refreshToken = await this.issueRefreshToken(user.id, meta.userAgent, meta.ip);
    return { accessToken: token, refreshToken, expiresIn };
  }

  async logout(rawToken: string): Promise<void> {
    const tokenHash = createHash('sha256').update(rawToken).digest('hex');
    await this.prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async logoutAll(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async switchSociety(userId: string, societyId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: userInclude });
    if (!user) throw new UnauthorizedException();
    const memberships = this.buildMemberships(user);
    if (!user.isPlatformAdmin && !memberships.some((m) => m.societyId === societyId)) {
      throw new ForbiddenException('You do not have access to this society');
    }
    const { token, expiresIn } = this.signAccessToken(user, societyId);
    return { accessToken: token, expiresIn };
  }

  async me(userId: string): Promise<MeResponse> {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, include: userInclude });
    if (!user) throw new UnauthorizedException();
    return this.toMeResponse(user, this.pickActiveSocietyId(this.buildMemberships(user)));
  }

  private toMeResponse(user: UserWithRoles, activeSocietyId: string | null): MeResponse {
    const memberships = this.buildMemberships(user);
    const withNames = user.roles
      .filter((r) => r.societyId)
      .map((r) => ({
        societyId: r.societyId as string,
        societyName: r.society?.name ?? '',
        roleKey: r.role.key,
        roleName: r.role.name,
      }));
    const active = memberships.find((m) => m.societyId === activeSocietyId);
    const allPermissions = [...new Set(Object.values(ROLE_PERMISSIONS).flat())];

    return {
      id: user.id,
      email: user.email,
      fullName: user.fullName,
      isPlatformAdmin: user.isPlatformAdmin,
      memberships: withNames,
      activeSocietyId,
      permissions: user.isPlatformAdmin ? allPermissions : (active?.permissions ?? []),
    };
  }
}
