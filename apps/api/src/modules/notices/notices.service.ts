import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateNoticeInput, NoticeQuery } from '@societyos/shared';
import { Prisma } from '@prisma/client';
import { AuthenticatedUser } from '../../common/types/request-with-user';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

const INCLUDE = { publishedBy: { select: { fullName: true } } } satisfies Prisma.NoticeInclude;

@Injectable()
export class NoticesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  async create(societyId: string, input: CreateNoticeInput, actor: AuthenticatedUser, requestId: string) {
    const notice = await this.prisma.notice.create({
      data: { ...input, societyId, publishedByUserId: actor.userId },
      include: INCLUDE,
    });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'notice.published',
      entityType: 'Notice',
      entityId: notice.id,
      after: { title: notice.title, category: notice.category },
      requestId,
    });
    return notice;
  }

  async search(societyId: string, query: NoticeQuery) {
    const where: Prisma.NoticeWhereInput = {
      societyId,
      status: 'ACTIVE',
      ...(query.category ? { category: query.category } : {}),
      ...(query.includeExpired ? {} : { OR: [{ expiresAt: null }, { expiresAt: { gte: new Date() } }] }),
    };
    const [items, total] = await Promise.all([
      this.prisma.notice.findMany({
        where,
        include: INCLUDE,
        orderBy: [{ isPinned: 'desc' }, { createdAt: 'desc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.notice.count({ where }),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async findById(societyId: string, id: string) {
    const notice = await this.prisma.notice.findUnique({ where: { id }, include: INCLUDE });
    if (!notice || notice.societyId !== societyId || notice.status !== 'ACTIVE') {
      throw new NotFoundException('Notice not found');
    }
    return notice;
  }

  /** Soft delete: archived notices disappear from every listing but stay in the audit trail. */
  async archive(societyId: string, id: string, actor: AuthenticatedUser, requestId: string) {
    const before = await this.findById(societyId, id);
    const after = await this.prisma.notice.update({ where: { id }, data: { status: 'ARCHIVED' } });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'notice.archived',
      entityType: 'Notice',
      entityId: id,
      before: { title: before.title },
      after: { title: after.title, status: after.status },
      requestId,
    });
    return { id, status: after.status };
  }
}
