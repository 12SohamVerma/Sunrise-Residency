import { Module } from '@nestjs/common';
import { ActivityController } from './activity.controller';
import { AuditService } from './audit.service';

@Module({
  controllers: [ActivityController],
  providers: [AuditService],
  exports: [AuditService],
})
export class AuditModule {}
