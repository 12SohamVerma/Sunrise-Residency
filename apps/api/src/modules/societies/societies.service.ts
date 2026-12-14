import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateMemberInput, CreateSocietyInput, ROLE_KEYS, RoleKey, UpdateSocietyInput } from '@societyos/shared';
import * as argon2 from 'argon2';
import { AuthenticatedUser } from '../../common/types/request-with-user';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class SocietiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(input: CreateSocietyInput, actor: AuthenticatedUser, requestId: string) {
    const society = await this.prisma.society.create({ data: input });
    await this.audit.record({
      societyId: society.id,
      actorUserId: actor.userId,
      action: 'society.created',
      entityType: 'Society',
      entityId: society.id,
      after: society,
      requestId,
    });
    return society;
  }

  async findAllForUser(actor: AuthenticatedUser) {
    if (actor.isPlatformAdmin) {
      return this.prisma.society.findMany({ orderBy: { createdAt: 'desc' } });
    }
    const societyIds = actor.memberships.map((m) => m.societyId);
    if (societyIds.length === 0) return [];
    return this.prisma.society.findMany({ where: { id: { in: societyIds } }, orderBy: { name: 'asc' } });
  }

  async findById(id: string) {
    const society = await this.prisma.society.findUnique({ where: { id } });
    if (!society) throw new NotFoundException('Society not found');
    return society;
  }

  async updateSettings(id: string, input: UpdateSocietyInput, actor: AuthenticatedUser, requestId: string) {
    const before = await this.findById(id);
    const after = await this.prisma.society.update({ where: { id }, data: input });
    await this.audit.record({
      societyId: id,
      actorUserId: actor.userId,
      actorRole: actor.memberships.find((m) => m.societyId === id)?.roleKey,
      action: 'society.settings_updated',
      entityType: 'Society',
      entityId: id,
      before,
      after,
      requestId,
    });
    return after;
  }

  async addMember(societyId: string, input: CreateMemberInput, actor: AuthenticatedUser, requestId: string) {
    if (!ROLE_KEYS.includes(input.roleKey as RoleKey)) {
      throw new ConflictException(`Unknown role: ${input.roleKey}`);
    }

    const role = await this.prisma.role.findUnique({ where: { key: input.roleKey } });
    if (!role) throw new NotFoundException(`Role ${input.roleKey} is not seeded`);

    const existingUser = await this.prisma.user.findUnique({ where: { email: input.email } });
    const passwordHash = await argon2.hash(input.password);

    const user = existingUser
      ? existingUser
      : await this.prisma.user.create({
          data: { email: input.email, fullName: input.fullName, passwordHash },
        });

    const membership = await this.prisma.userRole.upsert({
      where: { userId_roleId_societyId: { userId: user.id, roleId: role.id, societyId } },
      update: {},
      create: { userId: user.id, roleId: role.id, societyId },
    });

    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'society.member_added',
      entityType: 'User',
      entityId: user.id,
      after: { email: user.email, roleKey: role.key },
      requestId,
    });

    return { userId: user.id, email: user.email, fullName: user.fullName, roleKey: role.key, membershipId: membership.id };
  }
}
