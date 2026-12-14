import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { attendanceMonthQuerySchema, attendanceRangeQuerySchema, markAttendanceSchema } from '@societyos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthenticatedUser, RequestWithUser } from '../../common/types/request-with-user';
import { AttendanceService } from './attendance.service';

@Controller('societies/:societyId/staff/:staffId/attendance')
export class AttendanceController {
  constructor(private readonly attendance: AttendanceService) {}

  @Post()
  @RequirePermission('attendance.mark')
  mark(
    @Param('societyId') societyId: string,
    @Param('staffId') staffId: string,
    @Body(new ZodValidationPipe(markAttendanceSchema)) body: ReturnType<typeof markAttendanceSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.attendance.mark(societyId, staffId, body, user, req.requestId);
  }

  @Get()
  @RequirePermission('attendance.read')
  listRange(
    @Param('societyId') societyId: string,
    @Param('staffId') staffId: string,
    @Query(new ZodValidationPipe(attendanceRangeQuerySchema)) query: ReturnType<typeof attendanceRangeQuerySchema.parse>,
  ) {
    return this.attendance.listRange(societyId, staffId, query);
  }

  @Get('monthly-summary')
  @RequirePermission('attendance.read')
  monthlySummary(
    @Param('societyId') societyId: string,
    @Param('staffId') staffId: string,
    @Query(new ZodValidationPipe(attendanceMonthQuerySchema)) query: ReturnType<typeof attendanceMonthQuerySchema.parse>,
  ) {
    return this.attendance.monthlySummary(societyId, staffId, query);
  }
}
