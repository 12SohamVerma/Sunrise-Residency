import { Body, Controller, Get, Param, Post, Query, Req } from '@nestjs/common';
import { createBlockSchema } from '@societyos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthenticatedUser, RequestWithUser } from '../../common/types/request-with-user';
import { PropertyService } from './property.service';

@Controller('societies/:societyId/blocks')
export class BlocksController {
  constructor(private readonly property: PropertyService) {}

  @Post()
  @RequirePermission('property.manage')
  create(
    @Param('societyId') societyId: string,
    @Body(new ZodValidationPipe(createBlockSchema)) body: ReturnType<typeof createBlockSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.property.createBlock(societyId, body, user, req.requestId);
  }

  @Get()
  @RequirePermission('property.read')
  findAll(@Param('societyId') societyId: string, @Query('buildingId') buildingId?: string) {
    return this.property.listBlocks(societyId, buildingId);
  }
}
