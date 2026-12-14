import { Body, Controller, Get, Param, Post } from '@nestjs/common';
import { createOrganizationSchema } from '@societyos/shared';
import { RequirePermission } from '../../common/decorators/require-permission.decorator';
import { ZodValidationPipe } from '../../common/pipes/zod-validation.pipe';
import { OrganizationsService } from './organizations.service';

@Controller('organizations')
export class OrganizationsController {
  constructor(private readonly organizations: OrganizationsService) {}

  @Post()
  @RequirePermission('organizations.manage')
  create(@Body(new ZodValidationPipe(createOrganizationSchema)) body: { name: string }) {
    return this.organizations.create(body);
  }

  @Get()
  @RequirePermission('organizations.manage')
  findAll() {
    return this.organizations.findAll();
  }

  @Get(':id')
  @RequirePermission('organizations.manage')
  findOne(@Param('id') id: string) {
    return this.organizations.findById(id);
  }
}
