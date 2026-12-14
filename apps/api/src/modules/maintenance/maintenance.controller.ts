import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import {
  createMaintenanceRequestSchema,
  maintenanceQuerySchema,
  updateMaintenanceRequestSchema,
} from '@societyos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthenticatedUser, RequestWithUser } from '../../common/types/request-with-user';
import { MaintenanceService } from './maintenance.service';

@Controller('societies/:societyId/maintenance-requests')
export class MaintenanceController {
  constructor(private readonly maintenance: MaintenanceService) {}

  @Post()
  @RequirePermission('maintenance.create')
  create(
    @Param('societyId') societyId: string,
    @Body(new ZodValidationPipe(createMaintenanceRequestSchema))
    body: ReturnType<typeof createMaintenanceRequestSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.maintenance.create(societyId, body, user, req.requestId);
  }

  @Get()
  @RequirePermission('maintenance.read')
  search(
    @Param('societyId') societyId: string,
    @Query(new ZodValidationPipe(maintenanceQuerySchema)) query: ReturnType<typeof maintenanceQuerySchema.parse>,
  ) {
    return this.maintenance.search(societyId, query);
  }

  // Declared before ':requestId' so "summary" is not treated as an id.
  @Get('summary')
  @RequirePermission('maintenance.read')
  summary(@Param('societyId') societyId: string) {
    return this.maintenance.summary(societyId);
  }

  @Get(':requestId')
  @RequirePermission('maintenance.read')
  findOne(@Param('societyId') societyId: string, @Param('requestId') requestId: string) {
    return this.maintenance.findById(societyId, requestId);
  }

  @Patch(':requestId')
  @RequirePermission('maintenance.update')
  update(
    @Param('societyId') societyId: string,
    @Param('requestId') requestId: string,
    @Body(new ZodValidationPipe(updateMaintenanceRequestSchema))
    body: ReturnType<typeof updateMaintenanceRequestSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.maintenance.update(societyId, requestId, body, user, req.requestId);
  }
}
