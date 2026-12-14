import { ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { AttendanceMonthQuery, AttendanceRangeQuery, MarkAttendanceInput } from '@societyos/shared';
import { AuthenticatedUser } from '../../common/types/request-with-user';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

function toDateOnly(date: Date): Date {
  return new Date(Date.UTC(date.getUTCFullYear(), date.getUTCMonth(), date.getUTCDate()));
}

@Injectable()
export class AttendanceService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  private async assertStaffInSociety(staffId: string, societyId: string) {
    const staff = await this.prisma.staff.findUnique({ where: { id: staffId } });
    if (!staff) throw new NotFoundException('Staff member not found');
    if (staff.societyId !== societyId) throw new ForbiddenException('Staff member does not belong to this society');
    return staff;
  }

  // Mirrors Staff.markAttendance() in the Java app: one mark per staff per day, second
  // attempt on the same day is rejected rather than silently overwritten.
  async mark(societyId: string, staffId: string, input: MarkAttendanceInput, actor: AuthenticatedUser, requestId: string) {
    await this.assertStaffInSociety(staffId, societyId);
    const date = toDateOnly(input.date ?? new Date());

    const existing = await this.prisma.attendanceRecord.findUnique({
      where: { staffId_date: { staffId, date } },
    });
    if (existing) {
      throw new ConflictException('Attendance already marked for this date');
    }

    const record = await this.prisma.attendanceRecord.create({
      data: { societyId, staffId, date, status: input.status, markedByUserId: actor.userId },
    });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'attendance.marked',
      entityType: 'AttendanceRecord',
      entityId: record.id,
      after: record,
      requestId,
    });
    return record;
  }

  async listRange(societyId: string, staffId: string, query: AttendanceRangeQuery) {
    await this.assertStaffInSociety(staffId, societyId);
    return this.prisma.attendanceRecord.findMany({
      where: { societyId, staffId, date: { gte: toDateOnly(query.from), lte: toDateOnly(query.to) } },
      orderBy: { date: 'asc' },
    });
  }

  async monthlySummary(societyId: string, staffId: string, query: AttendanceMonthQuery) {
    await this.assertStaffInSociety(staffId, societyId);
    const from = new Date(Date.UTC(query.year, query.month - 1, 1));
    const to = new Date(Date.UTC(query.year, query.month, 0));
    const records = await this.prisma.attendanceRecord.findMany({
      where: { societyId, staffId, date: { gte: from, lte: to } },
      orderBy: { date: 'asc' },
    });
    const counts: Record<'PRESENT' | 'ABSENT' | 'LEAVE', number> = { PRESENT: 0, ABSENT: 0, LEAVE: 0 };
    for (const r of records) counts[r.status] += 1;
    return { staffId, year: query.year, month: query.month, records, counts };
  }
}
