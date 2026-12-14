import { z } from 'zod';

export const attendanceStatusValues = ['PRESENT', 'ABSENT', 'LEAVE'] as const;
export const attendanceStatusSchema = z.enum(attendanceStatusValues);
export type AttendanceStatus = (typeof attendanceStatusValues)[number];

// Mirrors Staff.markAttendance() in the Java app, which always marked "today" and
// rejected a second mark on the same day. Date defaults to today if omitted.
export const markAttendanceSchema = z.object({
  date: z.coerce.date().optional(),
  status: attendanceStatusSchema.default('PRESENT'),
});
export type MarkAttendanceInput = z.infer<typeof markAttendanceSchema>;

export const attendanceRangeQuerySchema = z.object({
  from: z.coerce.date(),
  to: z.coerce.date(),
});
export type AttendanceRangeQuery = z.infer<typeof attendanceRangeQuerySchema>;

export const attendanceMonthQuerySchema = z.object({
  year: z.coerce.number().int().min(2000).max(2100),
  month: z.coerce.number().int().min(1).max(12),
});
export type AttendanceMonthQuery = z.infer<typeof attendanceMonthQuerySchema>;
