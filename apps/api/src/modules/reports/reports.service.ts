import { Injectable } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

type Counts = Record<string, number>;

function toCounts<K extends string>(keys: readonly K[], groups: { key: string; count: number }[]): Record<K, number> {
  const out = Object.fromEntries(keys.map((k) => [k, 0])) as Record<K, number>;
  for (const g of groups) if (g.key in out) out[g.key as K] = g.count;
  return out;
}

@Injectable()
export class ReportsService {
  constructor(private readonly prisma: PrismaService) {}

  /** One aggregated snapshot of the society for the Reports page and CSV export. */
  async overview(societyId: string, now = new Date()) {
    const monthStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth(), 1));
    const monthEnd = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() + 1, 0));
    const trendStart = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 5, 1));

    const [flats, residents, staff, attendance, mStatus, mCategory, mPriorityOpen, resolved, recent, notices] =
      await Promise.all([
        this.prisma.flat.groupBy({ by: ['status'], where: { societyId }, _count: { _all: true } }),
        this.prisma.resident.groupBy({ by: ['relation'], where: { societyId, status: 'ACTIVE' }, _count: { _all: true } }),
        this.prisma.staff.groupBy({ by: ['status'], where: { societyId }, _count: { _all: true } }),
        this.prisma.attendanceRecord.groupBy({
          by: ['status'],
          where: { societyId, date: { gte: monthStart, lte: monthEnd } },
          _count: { _all: true },
        }),
        this.prisma.maintenanceRequest.groupBy({ by: ['status'], where: { societyId }, _count: { _all: true } }),
        this.prisma.maintenanceRequest.groupBy({ by: ['category'], where: { societyId }, _count: { _all: true } }),
        this.prisma.maintenanceRequest.groupBy({
          by: ['priority'],
          where: { societyId, status: { in: ['OPEN', 'IN_PROGRESS'] } },
          _count: { _all: true },
        }),
        this.prisma.maintenanceRequest.findMany({
          where: { societyId, resolvedAt: { not: null } },
          select: { createdAt: true, resolvedAt: true },
        }),
        this.prisma.maintenanceRequest.findMany({
          where: { societyId, createdAt: { gte: trendStart } },
          select: { createdAt: true },
        }),
        this.prisma.notice.count({
          where: { societyId, status: 'ACTIVE', OR: [{ expiresAt: null }, { expiresAt: { gte: now } }] },
        }),
      ]);

    const g = <T extends Record<string, unknown>>(rows: (T & { _count: { _all: number } })[], key: keyof T) =>
      rows.map((r) => ({ key: String(r[key]), count: r._count._all }));

    const flatCounts = toCounts(['OCCUPIED', 'VACANT', 'UNDER_MAINTENANCE'] as const, g(flats, 'status'));
    const flatTotal = Object.values(flatCounts).reduce((a, b) => a + b, 0);

    const hours = resolved
      .filter((r) => r.resolvedAt)
      .map((r) => (r.resolvedAt!.getTime() - r.createdAt.getTime()) / 36e5);
    const avgResolutionHours = hours.length ? Math.round((hours.reduce((a, b) => a + b, 0) / hours.length) * 10) / 10 : null;

    const trend: { month: string; count: number }[] = [];
    for (let i = 5; i >= 0; i--) {
      const d = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - i, 1));
      trend.push({ month: d.toISOString().slice(0, 7), count: 0 });
    }
    for (const r of recent) {
      const bucket = trend.find((t) => t.month === r.createdAt.toISOString().slice(0, 7));
      if (bucket) bucket.count += 1;
    }

    const attendanceCounts = toCounts(['PRESENT', 'ABSENT', 'LEAVE'] as const, g(attendance, 'status'));
    const marked = attendanceCounts.PRESENT + attendanceCounts.ABSENT + attendanceCounts.LEAVE;

    return {
      generatedAt: now.toISOString(),
      month: monthStart.toISOString().slice(0, 7),
      flats: { total: flatTotal, byStatus: flatCounts, occupancyRate: flatTotal ? Math.round((flatCounts.OCCUPIED / flatTotal) * 100) : null },
      residents: {
        total: residents.reduce((a, r) => a + r._count._all, 0),
        byRelation: toCounts(['OWNER', 'TENANT', 'FAMILY_MEMBER'] as const, g(residents, 'relation')),
      },
      staff: { byStatus: toCounts(['ACTIVE', 'INACTIVE'] as const, g(staff, 'status')) },
      attendance: { byStatus: attendanceCounts, presentRate: marked ? Math.round((attendanceCounts.PRESENT / marked) * 100) : null },
      maintenance: {
        byStatus: toCounts(['OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'] as const, g(mStatus, 'status')),
        byCategory: Object.fromEntries(g(mCategory, 'category').map((c) => [c.key, c.count])) as Counts,
        openByPriority: toCounts(['URGENT', 'HIGH', 'MEDIUM', 'LOW'] as const, g(mPriorityOpen, 'priority')),
        avgResolutionHours,
        trend,
      },
      notices: { active: notices },
    };
  }
}
