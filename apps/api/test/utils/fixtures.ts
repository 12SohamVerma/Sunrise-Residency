import { INestApplication } from '@nestjs/common';
import { RoleKey } from '@societyos/shared';
import * as argon2 from 'argon2';
import request from 'supertest';
import { PrismaService } from '../../src/prisma/prisma.service';

export async function createOrgAndSociety(prisma: PrismaService, name: string) {
  const org = await prisma.organization.create({ data: { name: `${name} Org` } });
  const society = await prisma.society.create({
    data: {
      organizationId: org.id,
      name,
      addressLine1: '1 Main St',
      city: 'Pune',
      state: 'MH',
      pincode: '411001',
      contactPhone: '9876543210',
      contactEmail: `${name.toLowerCase().replace(/\s+/g, '')}@example.com`,
    },
  });
  return { org, society };
}

export async function createUserWithRole(
  prisma: PrismaService,
  params: {
    email: string;
    password: string;
    fullName: string;
    roleKey: RoleKey;
    societyId?: string | null;
    isPlatformAdmin?: boolean;
  },
) {
  const user = await prisma.user.create({
    data: {
      email: params.email,
      fullName: params.fullName,
      passwordHash: await argon2.hash(params.password),
      isPlatformAdmin: params.isPlatformAdmin ?? false,
    },
  });
  const role = await prisma.role.findUniqueOrThrow({ where: { key: params.roleKey } });
  await prisma.userRole.create({
    data: { userId: user.id, roleId: role.id, societyId: params.societyId ?? null },
  });
  return user;
}

export async function createBuildingBlockFlat(prisma: PrismaService, societyId: string) {
  const building = await prisma.building.create({ data: { societyId, name: 'Tower 1' } });
  const block = await prisma.block.create({ data: { buildingId: building.id, name: 'A' } });
  const flat = await prisma.flat.create({
    data: { societyId, blockId: block.id, number: '101', floorNumber: 1 },
  });
  return { building, block, flat };
}

export interface LoginResult {
  accessToken: string;
  refreshToken: string;
  expiresIn: number;
  user: { id: string; email: string; activeSocietyId: string | null; memberships: unknown[] };
}

export async function login(app: INestApplication, email: string, password: string): Promise<LoginResult> {
  const res = await request(app.getHttpServer()).post('/api/v1/auth/login').send({ email, password }).expect(200);
  return res.body as LoginResult;
}
