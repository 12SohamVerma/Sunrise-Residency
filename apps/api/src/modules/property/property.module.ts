import { Module } from '@nestjs/common';
import { AuditModule } from '../audit/audit.module';
import { BlocksController } from './blocks.controller';
import { BuildingsController } from './buildings.controller';
import { FlatsController } from './flats.controller';
import { PropertyService } from './property.service';

@Module({
  imports: [AuditModule],
  controllers: [BuildingsController, BlocksController, FlatsController],
  providers: [PropertyService],
  exports: [PropertyService],
})
export class PropertyModule {}
