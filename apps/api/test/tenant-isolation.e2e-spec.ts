import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createOrgAndSociety, createUserWithRole, login } from './utils/fixtures';
import { createTestApp, resetTenantData, seedRolesAndPermissions } from './utils/test-app';

describe('Tenant isolation (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;

  beforeAll(async () => {
    ({ app, prisma } = await createTestApp());
    await seedRolesAndPermissions(prisma);
  });

  afterEach(async () => {
    await resetTenantData(prisma);
  });

  afterAll(async () => {
    await app.close();
  });

  it('blocks a Society A user from Society B data, even by guessing IDs directly', async () => {
    const { society: societyA } = await createOrgAndSociety(prisma, 'Society A');
    const { society: societyB } = await createOrgAndSociety(prisma, 'Society B');

    await createUserWithRole(prisma, {
      email: 'secA@example.com',
      password: 'Password123!',
      fullName: 'Secretary A',
      roleKey: 'SECRETARY',
      societyId: societyA.id,
    });

    const buildingB = await prisma.building.create({ data: { societyId: societyB.id, name: 'Tower B' } });
    const blockB = await prisma.block.create({ data: { buildingId: buildingB.id, name: 'B' } });
    const flatB = await prisma.flat.create({
      data: { societyId: societyB.id, blockId: blockB.id, number: '1', floorNumber: 1 },
    });
    const residentB = await prisma.resident.create({
      data: { societyId: societyB.id, flatId: flatB.id, fullName: 'Bob', phone: '9000000000', relation: 'OWNER' },
    });
    const staffB = await prisma.staff.create({
      data: {
        societyId: societyB.id,
        employeeCode: 'B1',
        fullName: 'Staff B',
        role: 'Guard',
        phone: '9000000001',
        joiningDate: new Date('2024-01-01'),
      },
    });

    const { accessToken: tokenA } = await login(app, 'secA@example.com', 'Password123!');

    await request(app.getHttpServer())
      .get(`/api/v1/societies/${societyB.id}/residents`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/v1/societies/${societyB.id}/residents/${residentB.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(403);

    await request(app.getHttpServer())
      .patch(`/api/v1/societies/${societyB.id}/residents/${residentB.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ fullName: 'Hacked' })
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/v1/societies/${societyB.id}/staff/${staffB.id}`)
      .set('Authorization', `Bearer ${tokenA}`)
      .expect(403);

    // Even inside Society A's own URL space, referencing a Society B flat ID must fail —
    // proves the check is on the underlying record's tenant, not just the route prefix.
    await request(app.getHttpServer())
      .post(`/api/v1/societies/${societyA.id}/residents`)
      .set('Authorization', `Bearer ${tokenA}`)
      .send({ flatId: flatB.id, fullName: 'Sneaky', phone: '9000000002', relation: 'OWNER' })
      .expect(403);

    const stillThere = await prisma.resident.findUnique({ where: { id: residentB.id } });
    expect(stillThere?.fullName).toBe('Bob');
  });
});
