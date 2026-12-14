import { ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { CreateBlockInput, CreateBuildingInput, CreateFlatInput, PaginationQuery, UpdateFlatInput } from '@societyos/shared';
import { AuthenticatedUser } from '../../common/types/request-with-user';
import { PrismaService } from '../../prisma/prisma.service';
import { AuditService } from '../audit/audit.service';

@Injectable()
export class PropertyService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly audit: AuditService,
  ) {}

  // --- Buildings ---

  async createBuilding(societyId: string, input: CreateBuildingInput, actor: AuthenticatedUser, requestId: string) {
    const building = await this.prisma.building.create({ data: { societyId, name: input.name } });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'building.created',
      entityType: 'Building',
      entityId: building.id,
      after: building,
      requestId,
    });
    return building;
  }

  listBuildings(societyId: string) {
    return this.prisma.building.findMany({ where: { societyId }, orderBy: { name: 'asc' } });
  }

  // --- Blocks ---

  private async assertBuildingInSociety(buildingId: string, societyId: string) {
    const building = await this.prisma.building.findUnique({ where: { id: buildingId } });
    if (!building) throw new NotFoundException('Building not found');
    if (building.societyId !== societyId) throw new ForbiddenException('Building does not belong to this society');
    return building;
  }

  async createBlock(societyId: string, input: CreateBlockInput, actor: AuthenticatedUser, requestId: string) {
    await this.assertBuildingInSociety(input.buildingId, societyId);
    const block = await this.prisma.block.create({ data: input });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'block.created',
      entityType: 'Block',
      entityId: block.id,
      after: block,
      requestId,
    });
    return block;
  }

  listBlocks(societyId: string, buildingId?: string) {
    return this.prisma.block.findMany({
      where: { building: { societyId }, ...(buildingId ? { buildingId } : {}) },
      include: { building: true },
      orderBy: { name: 'asc' },
    });
  }

  // --- Flats ---

  private async assertBlockInSociety(blockId: string, societyId: string) {
    const block = await this.prisma.block.findUnique({ where: { id: blockId }, include: { building: true } });
    if (!block) throw new NotFoundException('Block not found');
    if (block.building.societyId !== societyId) throw new ForbiddenException('Block does not belong to this society');
    return block;
  }

  async createFlat(societyId: string, input: CreateFlatInput, actor: AuthenticatedUser, requestId: string) {
    await this.assertBlockInSociety(input.blockId, societyId);
    const flat = await this.prisma.flat.create({ data: { ...input, societyId } });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'flat.created',
      entityType: 'Flat',
      entityId: flat.id,
      after: flat,
      requestId,
    });
    return flat;
  }

  async listFlats(societyId: string, query: PaginationQuery & { blockId?: string; status?: string }) {
    const where = {
      societyId,
      ...(query.blockId ? { blockId: query.blockId } : {}),
      ...(query.status ? { status: query.status as never } : {}),
    };
    const [items, total] = await Promise.all([
      this.prisma.flat.findMany({
        where,
        include: { block: { include: { building: true } } },
        orderBy: [{ block: { name: 'asc' } }, { number: 'asc' }],
        skip: (query.page - 1) * query.pageSize,
        take: query.pageSize,
      }),
      this.prisma.flat.count({ where }),
    ]);
    return { items, page: query.page, pageSize: query.pageSize, total };
  }

  async getFlat(societyId: string, flatId: string) {
    const flat = await this.prisma.flat.findUnique({
      where: { id: flatId },
      include: { block: { include: { building: true } }, residents: true },
    });
    if (!flat || flat.societyId !== societyId) throw new NotFoundException('Flat not found');
    return flat;
  }

  async updateFlat(societyId: string, flatId: string, input: UpdateFlatInput, actor: AuthenticatedUser, requestId: string) {
    const before = await this.getFlat(societyId, flatId);
    const after = await this.prisma.flat.update({ where: { id: flatId }, data: input });
    await this.audit.record({
      societyId,
      actorUserId: actor.userId,
      action: 'flat.updated',
      entityType: 'Flat',
      entityId: flatId,
      before,
      after,
      requestId,
    });
    return after;
  }
}
