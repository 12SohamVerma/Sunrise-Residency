import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateResidentInput, ResidentSearchQuery, UpdateResidentInput } from '@societyos/shared';
import { AuthenticatedUser } from '../../common/types/request-with-user';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class ResidentsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async assertFlatInSociety(flatId: string, societyId: string) {
    const flat = await this.prisma.flat.findUnique({ where: { id: flatId } });
    if (!flat) throw new NotFoundException('Flat not found');
    if (flat.societyId !== societyId) throw new ForbiddenException('Flat does not belong to this society');
    return flat;
  }

  async create(societyId: string, input: CreateResidentInput, actor: AuthenticatedUser, requestId: string) {
    await this.assertFlatInSociety(input.flatId, societyId);
    const resident = await this.prisma.resident.create({ data: { ...input, societyId } });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'resident.created',
      entityType: 'Resident',
      entityId: resident.id,
      after: resident,
      requestId,
    });
    return resident;
  }

  // Replaces Java's PersonSearch: searches by name (contains, case-insensitive) or
  // filters by flat/block, always scoped to this society and excluding archived records.
  async search(societyId: string, query: ResidentSearchQuery) {
    const where = {
      societyId,
      status: 'ACTIVE' as const,
      ...(query.flatId ? { flatId: query.flatId } : {}),
      ...(query.blockId ? { flat: { blockId: query.blockId } } : {}),
      ...(query.q ? { fullName: { contains: query.q, mode: 'insensitive' as const } } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.resident.findMany({
        where,
        include: { flat: { include: { block: true } } },
        orderBy: { fullName: 'asc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.resident.count({ where }),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async findById(societyId: string, residentId: string) {
    const resident = await this.prisma.resident.findUnique({
      where: { id: residentId },
      include: { flat: { include: { block: true } } },
    });
    if (!resident || resident.societyId !== societyId) throw new NotFoundException('Resident not found');
    return resident;
  }

  async update(societyId: string, residentId: string, input: UpdateResidentInput, actor: AuthenticatedUser, requestId: string) {
    const before = await this.findById(societyId, residentId);
    const after = await this.prisma.resident.update({ where: { id: residentId }, data: input });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'resident.updated',
      entityType: 'Resident',
      entityId: residentId,
      before,
      after,
      requestId,
    });
    return after;
  }

  async archive(societyId: string, residentId: string, actor: AuthenticatedUser, requestId: string) {
    const before = await this.findById(societyId, residentId);
    const after = await this.prisma.resident.update({ where: { id: residentId }, data: { status: 'ARCHIVED' } });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'resident.archived',
      entityType: 'Resident',
      entityId: residentId,
      before,
      after,
      requestId,
    });
    return after;
  }
}
