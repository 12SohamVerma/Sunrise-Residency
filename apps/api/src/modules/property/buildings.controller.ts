import { Body, Controller, Get, Param, Post, Req } from '@nestjs/common';
import { createBuildingSchema } from '@societyos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthenticatedUser, RequestWithUser } from '../../common/types/request-with-user';
import { PropertyService } from './property.service';

@Controller('societies/:societyId/buildings')
export class BuildingsController {
  constructor(private readonly property: PropertyService) {}

  @Post()
  @RequirePermission('property.manage')
  create(
    @Param('societyId') societyId: string,
    @Body(new ZodValidationPipe(createBuildingSchema)) body: ReturnType<typeof createBuildingSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.property.createBuilding(societyId, body, user, req.requestId);
  }

  @Get()
  @RequirePermission('property.read')
  findAll(@Param('societyId') societyId: string) {
    return this.property.listBuildings(societyId);
  }
}
