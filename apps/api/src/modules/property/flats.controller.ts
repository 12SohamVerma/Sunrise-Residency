import { Body, Controller, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { createFlatSchema, flatQuerySchema, updateFlatSchema } from '@societyos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthenticatedUser, RequestWithUser } from '../../common/types/request-with-user';
import { PropertyService } from './property.service';

@Controller('societies/:societyId/flats')
export class FlatsController {
  constructor(private readonly property: PropertyService) {}

  @Post()
  @RequirePermission('property.manage')
  create(
    @Param('societyId') societyId: string,
    @Body(new ZodValidationPipe(createFlatSchema)) body: ReturnType<typeof createFlatSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.property.createFlat(societyId, body, user, req.requestId);
  }

  @Get()
  @RequirePermission('property.read')
  findAll(
    @Param('societyId') societyId: string,
    @Query(new ZodValidationPipe(flatQuerySchema)) query: ReturnType<typeof flatQuerySchema.parse>,
  ) {
    return this.property.listFlats(societyId, query);
  }

  @Get(':flatId')
  @RequirePermission('property.read')
  findOne(@Param('societyId') societyId: string, @Param('flatId') flatId: string) {
    return this.property.getFlat(societyId, flatId);
  }

  @Patch(':flatId')
  @RequirePermission('property.manage')
  update(
    @Param('societyId') societyId: string,
    @Param('flatId') flatId: string,
    @Body(new ZodValidationPipe(updateFlatSchema)) body: ReturnType<typeof updateFlatSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.property.updateFlat(societyId, flatId, body, user, req.requestId);
  }
}
