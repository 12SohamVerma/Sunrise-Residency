import { Body, Controller, Delete, Get, Param, Patch, Post, Query, Req } from '@nestjs/common';
import { createResidentSchema, residentSearchQuerySchema, updateResidentSchema } from '@societyos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthenticatedUser, RequestWithUser } from '../../common/types/request-with-user';
import { ResidentsService } from './residents.service';

@Controller('societies/:societyId/residents')
export class ResidentsController {
  constructor(private readonly residents: ResidentsService) {}

  @Post()
  @RequirePermission('residents.create')
  create(
    @Param('societyId') societyId: string,
    @Body(new ZodValidationPipe(createResidentSchema)) body: ReturnType<typeof createResidentSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.residents.create(societyId, body, user, req.requestId);
  }

  @Get()
  @RequirePermission('residents.read')
  search(
    @Param('societyId') societyId: string,
    @Query(new ZodValidationPipe(residentSearchQuerySchema)) query: ReturnType<typeof residentSearchQuerySchema.parse>,
  ) {
    return this.residents.search(societyId, query);
  }

  @Get(':residentId')
  @RequirePermission('residents.read')
  findOne(@Param('societyId') societyId: string, @Param('residentId') residentId: string) {
    return this.residents.findById(societyId, residentId);
  }

  @Patch(':residentId')
  @RequirePermission('residents.update')
  update(
    @Param('societyId') societyId: string,
    @Param('residentId') residentId: string,
    @Body(new ZodValidationPipe(updateResidentSchema)) body: ReturnType<typeof updateResidentSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.residents.update(societyId, residentId, body, user, req.requestId);
  }

  @Delete(':residentId')
  @RequirePermission('residents.delete')
  archive(
    @Param('societyId') societyId: string,
    @Param('residentId') residentId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.residents.archive(societyId, residentId, user, req.requestId);
  }
}
