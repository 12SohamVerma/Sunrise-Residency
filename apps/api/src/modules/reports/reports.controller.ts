import { Controller, Get, Param } from '@nestjs/common';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ReportsService } from './reports.service';

@Controller('societies/:societyId/reports')
export class ReportsController {
  constructor(private readonly reports: ReportsService) {}

  @Get('overview')
  @RequirePermission('reports.read')
  overview(@Param('societyId') societyId: string) {
    return this.reports.overview(societyId);
  }
}
