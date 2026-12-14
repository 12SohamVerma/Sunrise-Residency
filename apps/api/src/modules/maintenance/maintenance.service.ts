import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import {
  CreateMaintenanceRequestInput,
  MaintenanceQuery,
  MaintenanceStatus,
  UpdateMaintenanceRequestInput,
} from '@societyos/shared';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../../common/types/request-with-user';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

const INCLUDE = {
  flat: { select: { id: true, number: true, block: { select: { name: true } } } },
  assignedStaff: { select: { id: true, fullName: true, role: true } },
  raisedBy: { select: { fullName: true } },
} satisfies Prisma.MaintenanceRequestInclude;

@Injectable()
export class MaintenanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(societyId: string, input: CreateMaintenanceRequestInput, actor: AuthenticatedUser, requestId: string) {
    if (input.flatId) await this.assertFlat(societyId, input.flatId);
    const request = await this.prisma.maintenanceRequest.create({
      data: { ...input, societyId, raisedByUserId: actor.userId },
      include: INCLUDE,
    });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'maintenance.created',
      entityType: 'MaintenanceRequest',
      entityId: request.id,
      after: { title: request.title, status: request.status },
      requestId,
    });
    return request;
  }

  async search(societyId: string, query: MaintenanceQuery) {
    const where: Prisma.MaintenanceRequestWhereInput = {
      societyId,
      ...(query.status ? { status: query.status } : {}),
      ...(query.priority ? { priority: query.priority } : {}),
      ...(query.q ? { title: { contains: query.q, mode: 'insensitive' } } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.maintenanceRequest.findMany({
        where,
        include: INCLUDE,
        orderBy: [{ createdAt: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.maintenanceRequest.count({ where }),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async summary(societyId: string) {
    const groups = await this.prisma.maintenanceRequest.groupBy({
      by: ['status'],
      where: { societyId },
      _count: { _all: true },
    });
    const counts: Record<MaintenanceStatus, number> = { OPEN: 0, IN_PROGRESS: 0, RESOLVED: 0, CLOSED: 0 };
    for (const g of groups) counts[g.status] = g._count._all;
    return counts;
  }

  async findById(societyId: string, id: string) {
    const request = await this.prisma.maintenanceRequest.findUnique({ where: { id }, include: INCLUDE });
    if (!request || request.societyId !== societyId) throw new NotFoundException('Maintenance request not found');
    return request;
  }

  async update(
    societyId: string,
    id: string,
    input: UpdateMaintenanceRequestInput,
    actor: AuthenticatedUser,
    requestId: string,
  ) {
    const before = await this.findById(societyId, id);
    if (input.assignedStaffId) {
      const staff = await this.prisma.staff.findUnique({ where: { id: input.assignedStaffId } });
      if (!staff || staff.societyId !== societyId) throw new BadRequestException('Staff member not found in this society');
    }

    const data: Prisma.MaintenanceRequestUncheckedUpdateInput = { ...input };
    if (input.status) {
      const done = input.status === 'RESOLVED' || input.status === 'CLOSED';
      // Keep the first resolution time when a resolved request is closed; clear it if reopened.
      data.resolvedAt = done ? (before.resolvedAt ?? new Date()) : null;
    }

    const after = await this.prisma.maintenanceRequest.update({ where: { id }, data, include: INCLUDE });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'maintenance.updated',
      entityType: 'MaintenanceRequest',
      entityId: id,
      before: { title: before.title, status: before.status, priority: before.priority, assignedStaffId: before.assignedStaffId },
      after: { title: after.title, status: after.status, priority: after.priority, assignedStaffId: after.assignedStaffId },
      requestId,
    });
    return after;
  }

  private async assertFlat(societyId: string, flatId: string) {
    const flat = await this.prisma.flat.findUnique({ where: { id: flatId } });
    if (!flat || flat.societyId !== societyId) throw new BadRequestException('Flat not found in this society');
  }
}
