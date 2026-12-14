import { apiFetch } from './api-client';

export type AttendanceStatus = 'PRESENT' | 'ABSENT' | 'LEAVE';

export interface AttendanceRecord {
  id: string;
  date: string;
  status: AttendanceStatus;
}

export interface MonthlySummary {
  year: number;
  month: number;
  records: AttendanceRecord[];
  counts: Record<AttendanceStatus, number>;
}

export function sameDay(iso: string, d: Date): boolean {
  const x = new Date(iso);
  // The API stores attendance as UTC calendar dates (it marks "today" in UTC), so compare in UTC.
  return x.getUTCFullYear() === d.getUTCFullYear() && x.getUTCMonth() === d.getUTCMonth() && x.getUTCDate() === d.getUTCDate();
}

/** This month's summary for each staff member, keyed by staff id. Failures map to null. */
export async function monthlySummaries(societyId: string, staffIds: string[], now = new Date()) {
  const year = now.getUTCFullYear();
  const month = now.getUTCMonth() + 1;
  const results = await Promise.all(
    staffIds.map((id) =>
      apiFetch<MonthlySummary>(`/societies/${societyId}/staff/${id}/attendance/monthly-summary?year=${year}&month=${month}`).catch(
        () => null,
      ),
    ),
  );
  return new Map(staffIds.map((id, i) => [id, results[i]]));
}

export function todayStatus(summary: MonthlySummary | null | undefined, now = new Date()): AttendanceStatus | null {
  return summary?.records.find((r) => sameDay(r.date, now))?.status ?? null;
}
