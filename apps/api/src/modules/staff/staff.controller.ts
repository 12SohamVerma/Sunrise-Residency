import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { createStaffSchema, staffSearchQuerySchema, updateStaffSchema } from '@societyos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthenticatedUser, RequestWithUser } from '../../common/types/request-with-user';
import { StaffService } from './staff.service';

@Controller('societies/:societyId/staff')
export class StaffController {
  constructor(private readonly staff: StaffService) {}

  @Post()
  @RequirePermission('staff.create')
  create(
    @Param('societyId') societyId: string,
    @Body(new ZodValidationPipe(createStaffSchema)) body: ReturnType<typeof createStaffSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.staff.create(societyId, body, user, req.requestId);
  }

  @Get()
  @RequirePermission('staff.read')
  search(
    @Param('societyId') societyId: string,
    @Query(new ZodValidationPipe(staffSearchQuerySchema)) query: ReturnType<typeof staffSearchQuerySchema.parse>,
  ) {
    return this.staff.search(societyId, query);
  }

  @Get(':staffId')
  @RequirePermission('staff.read')
  findOne(@Param('societyId') societyId: string, @Param('staffId') staffId: string) {
    return this.staff.findById(societyId, staffId);
  }

  @Patch(':staffId')
  @RequirePermission('staff.update')
  update(
    @Param('societyId') societyId: string,
    @Param('staffId') staffId: string,
    @Body(new ZodValidationPipe(updateStaffSchema)) body: ReturnType<typeof updateStaffSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.staff.update(societyId, staffId, body, user, req.requestId);
  }

  @Delete(':staffId')
  @RequirePermission('staff.delete')
  deactivate(
    @Param('societyId') societyId: string,
    @Param('staffId') staffId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.staff.deactivate(societyId, staffId, user, req.requestId);
  }
}
