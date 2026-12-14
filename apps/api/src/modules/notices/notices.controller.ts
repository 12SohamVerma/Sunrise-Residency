import { Body, Controller, Delete, Get, Param, Post, Query, Req } from '@nestjs/common';
import { createNoticeSchema, noticeQuerySchema } from '@societyos/shared';
import { CurrentUser } from '../../common/decorators/current-user.decorator';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { AuthenticatedUser, RequestWithUser } from '../../common/types/request-with-user';
import { NoticesService } from './notices.service';

@Controller('societies/:societyId/notices')
export class NoticesController {
  constructor(private readonly notices: NoticesService) {}

  @Post()
  @RequirePermission('notices.create')
  create(
    @Param('societyId') societyId: string,
    @Body(new ZodValidationPipe(createNoticeSchema)) body: ReturnType<typeof createNoticeSchema.parse>,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.notices.create(societyId, body, user, req.requestId);
  }

  @Get()
  @RequirePermission('notices.read')
  search(
    @Param('societyId') societyId: string,
    @Query(new ZodValidationPipe(noticeQuerySchema)) query: ReturnType<typeof noticeQuerySchema.parse>,
  ) {
    return this.notices.search(societyId, query);
  }

  @Get(':noticeId')
  @RequirePermission('notices.read')
  findOne(@Param('societyId') societyId: string, @Param('noticeId') noticeId: string) {
    return this.notices.findById(societyId, noticeId);
  }

  @Delete(':noticeId')
  @RequirePermission('notices.delete')
  archive(
    @Param('societyId') societyId: string,
    @Param('noticeId') noticeId: string,
    @CurrentUser() user: AuthenticatedUser,
    @Req() req: RequestWithUser,
  ) {
    return this.notices.archive(societyId, noticeId, user, req.requestId);
  }
}
