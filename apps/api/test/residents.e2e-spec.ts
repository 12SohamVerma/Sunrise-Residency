import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createBuildingBlockFlat, createOrgAndSociety, createUserWithRole, login, LoginResult } from './utils/fixtures';
import { createTestApp, resetTenantData, seedRolesAndPermissions } from './utils/test-app';

describe('Residents CRUD + search (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let societyId: string;
  let flatId: string;
  let auth: LoginResult;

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

  beforeEach(async () => {
    const { society } = await createOrgAndSociety(prisma, 'Residents Society');
    const { flat } = await createBuildingBlockFlat(prisma, society.id);
    await createUserWithRole(prisma, {
      email: 'secretary@example.com',
      password: 'Password123!',
      fullName: 'Secretary',
      roleKey: 'SECRETARY',
      societyId: society.id,
    });
    societyId = society.id;
    flatId = flat.id;
    auth = await login(app, 'secretary@example.com', 'Password123!');
  });

  it('creates, searches, updates, and archives a resident, recording an audit trail', async () => {
    const createRes = await request(app.getHttpServer())
      .post(`/api/v1/societies/${societyId}/residents`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ flatId, fullName: 'Priya Singh', phone: '9123450000', relation: 'OWNER', isPrimary: true })
      .expect(201);
    const residentId = createRes.body.id;

    const searchRes = await request(app.getHttpServer())
      .get(`/api/v1/societies/${societyId}/residents?q=priya`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .expect(200);
    expect(searchRes.body.items).toHaveLength(1);
    expect(searchRes.body.items[0].id).toBe(residentId);

    await request(app.getHttpServer())
      .patch(`/api/v1/societies/${societyId}/residents/${residentId}`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ phone: '9123450099' })
      .expect(200);

    await request(app.getHttpServer())
      .delete(`/api/v1/societies/${societyId}/residents/${residentId}`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .expect(200);

    const afterArchiveSearch = await request(app.getHttpServer())
      .get(`/api/v1/societies/${societyId}/residents?q=priya`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .expect(200);
    expect(afterArchiveSearch.body.items).toHaveLength(0);

    const auditRows = await prisma.auditLog.findMany({ where: { entityId: residentId }, orderBy: { createdAt: 'asc' } });
    expect(auditRows.map((r) => r.action)).toEqual(['resident.created', 'resident.updated', 'resident.archived']);
  });

  it('rejects creating a resident on a flat from a different society', async () => {
    const { society: otherSociety } = await createOrgAndSociety(prisma, 'Other Society');
    const { flat: otherFlat } = await createBuildingBlockFlat(prisma, otherSociety.id);

    await request(app.getHttpServer())
      .post(`/api/v1/societies/${societyId}/residents`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ flatId: otherFlat.id, fullName: 'Cross Tenant', phone: '9123450001', relation: 'TENANT' })
      .expect(403);
  });
});
