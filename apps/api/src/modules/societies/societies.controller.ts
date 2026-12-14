import { Body, Controller, Get, Param, Patch, Post, Req } from '@nestjs/common';
import { createMemberSchema, createSocietySchema, updateSocietySchema } from '@societyos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthenticatedUser, RequestWithUser } from '../../common/types/request-with-user';
import { SocietiesService } from './societies.service';

@Controller('societies')
export class SocietiesController {
  constructor(private readonly societies: SocietiesService) {}

  @Post()
  @RequirePermission('societies.manage')
  create(
    @Body(new ZodValidationPipe(createSocietySchema)) body: ReturnType<typeof createSocietySchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.societies.create(body, user, req.requestId);
  }

  // No @RequirePermission here on purpose: this lists only the societies the caller
  // already belongs to (or all, for a platform admin) — it's identity-scoped, not a
  // permission-gated action, and must work even before a single society is "active".
  @Get()
  findAll(@CurrentUser() user: AuthenticatedUser) {
    return this.societies.findAllForUser(user);
  }

  @Get(':societyId')
  @RequirePermission('societies.read')
  findOne(@Param('societyId') societyId: string) {
    return this.societies.findById(societyId);
  }

  @Patch(':societyId/settings')
  @RequirePermission('societies.update')
  updateSettings(
    @Param('societyId') societyId: string,
    @Body(new ZodValidationPipe(updateSocietySchema)) body: ReturnType<typeof updateSocietySchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.societies.updateSettings(societyId, body, user, req.requestId);
  }

  @Post(':societyId/members')
  @RequirePermission('users.manage')
  addMember(
    @Param('societyId') societyId: string,
    @Body(new ZodValidationPipe(createMemberSchema)) body: ReturnType<typeof createMemberSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.societies.addMember(societyId, body, user, req.requestId);
  }
}
