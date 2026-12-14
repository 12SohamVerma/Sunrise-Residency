import { ConflictException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateStaffInput, StaffSearchQuery, UpdateStaffInput } from '@societyos/shared';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../../common/types/request-with-user';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class StaffService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(societyId: string, input: CreateStaffInput, actor: AuthenticatedUser, requestId: string) {
    try {
      const staff = await this.prisma.staff.create({ data: { ...input, societyId } });
      await this.audit.record({
        societyId,
        actorUserId: actor.userId,
        action: 'staff.created',
        entityType: 'Staff',
        entityId: staff.id,
        after: staff,
        requestId,
      });
      return staff;
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ConflictException('A staff member with this employee code already exists');
      }
      throw err;
    }
  }

  async search(societyId: string, query: StaffSearchQuery) {
    const where = {
      societyId,
      ...(query.q
        ? {
            OR: [
              { fullName: { contains: query.q, mode: 'insensitive' as const } },
              { employeeCode: { contains: query.q, mode: 'insensitive' as const } },
            ],
          }
        : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.staff.findMany({
        where,
        orderBy: { fullName: 'asc' },
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.staff.count({ where }),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async findById(societyId: string, staffId: string) {
    const staff = await this.prisma.staff.findUnique({ where: { id: staffId } });
    if (!staff || staff.societyId !== societyId) throw new NotFoundException('Staff member not found');
    return staff;
  }

  async update(societyId: string, staffId: string, input: UpdateStaffInput, actor: AuthenticatedUser, requestId: string) {
    const before = await this.findById(societyId, staffId);
    const after = await this.prisma.staff.update({ where: { id: staffId }, data: input });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'staff.updated',
      entityType: 'Staff',
      entityId: staffId,
      before,
      after,
      requestId,
    });
    return after;
  }

  async deactivate(societyId: string, staffId: string, actor: AuthenticatedUser, requestId: string) {
    const before = await this.findById(societyId, staffId);
    const after = await this.prisma.staff.update({ where: { id: staffId }, data: { status: 'INACTIVE' } });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'staff.deactivated',
      entityType: 'Staff',
      entityId: staffId,
      before,
      after,
      requestId,
    });
    return after;
  }
}
