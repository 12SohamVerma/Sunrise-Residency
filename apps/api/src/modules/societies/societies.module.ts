import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { SocietiesController } from './societies.controller';
import { SocietiesService } from './societies.service';

@Module({
  imports: [AuditModule],
  controllers: [SocietiesController],
  providers: [SocietiesService],
  exports: [SocietiesService],
})
export class SocietiesModule {}
