import { Injectable, NotFoundException } from '@nestjs/common';
import { CreateOrganizationInput } from '@societyos/shared';
import { PrismaService } from '../../prisma/prisma.service';

@Injectable()
export class OrganizationsService {
  constructor(private readonly prisma: PrismaService) {}

  create(input: CreateOrganizationInput) {
    return this.prisma.organization.create({ data: { name: input.name } });
  }

  findAll() {
    return this.prisma.organization.findMany({ orderBy: { createdAt: 'desc' } });
  }

  async findById(id: string) {
    const org = await this.prisma.organization.findUnique({ where: { id } });
    if (!org) throw new NotFoundException('Organization not found');
    return org;
  }
}
