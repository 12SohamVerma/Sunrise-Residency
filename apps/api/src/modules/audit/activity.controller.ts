import { Controller, Get, Param, Query } from '@nestjs/common';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { PrismaService } from '../../prisma/prisma.service';

/**
 * Read-only feed of a society's recent audit events, for the dashboard's "Recent
 * Activity" panel. Exposes only a short human label per event, never the raw
 * before/after snapshots.
 */
@Controller('societies/:societyId/activity')
export class ActivityController {
  constructor(private readonly prisma: PrismaService) {}

  @Get()
  @RequirePermission('societies.read')
  async list(@Param('societyId') societyId: string, @Query('limit') limitRaw?: string) {
    const limit = Math.min(Math.max(Number(limitRaw) || 8, 1), 25);
    const logs = await this.prisma.auditLog.findMany({
      where: { societyId },
      orderBy: { createdAt: 'desc' },
      take: limit,
      select: {
        id: true,
        action: true,
        entityType: true,
        entityId: true,
        after: true,
        createdAt: true,
        actor: { select: { fullName: true } },
      },
    });

    return logs.map((log) => ({
      id: log.id,
      action: log.action,
      entityType: log.entityType,
      entityId: log.entityId,
      subject: subjectOf(log.after),
      actorName: log.actor?.fullName ?? null,
      createdAt: log.createdAt,
    }));
  }
}

function subjectOf(after: unknown): string | null {
  if (!after || typeof after !== 'object') return null;
  const record = after as Record<string, unknown>;
  for (const key of ['fullName', 'name', 'title', 'number', 'status']) {
    const value = record[key];
    if (typeof value === 'string' && value.length > 0) return value;
  }
  return null;
}
