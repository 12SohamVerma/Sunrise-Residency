import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createBuildingBlockFlat, createOrgAndSociety, createUserWithRole, login } from './utils/fixtures';
import { createTestApp, resetTenantData, seedRolesAndPermissions } from './utils/test-app';

describe('RBAC (e2e)', () => {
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

  it('rejects unauthenticated requests with 401', async () => {
    const { society } = await createOrgAndSociety(prisma, 'RBAC Society Unauth');
    await request(app.getHttpServer()).get(`/api/v1/societies/${society.id}/residents`).expect(401);
  });

  it('allows a role with residents.create and denies one without it, while still allowing residents.read', async () => {
    const { society } = await createOrgAndSociety(prisma, 'RBAC Society');
    const { flat } = await createBuildingBlockFlat(prisma, society.id);
    await createUserWithRole(prisma, {
      email: 'secretary@example.com',
      password: 'Password123!',
      fullName: 'Secretary',
      roleKey: 'SECRETARY',
      societyId: society.id,
    });
    await createUserWithRole(prisma, {
      email: 'owner@example.com',
      password: 'Password123!',
      fullName: 'Owner',
      roleKey: 'OWNER',
      societyId: society.id,
    });

    const { accessToken: secretaryToken } = await login(app, 'secretary@example.com', 'Password123!');
    const { accessToken: ownerToken } = await login(app, 'owner@example.com', 'Password123!');

    await request(app.getHttpServer())
      .post(`/api/v1/societies/${society.id}/residents`)
      .set('Authorization', `Bearer ${secretaryToken}`)
      .send({ flatId: flat.id, fullName: 'Allowed Resident', phone: '9111111111', relation: 'TENANT' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/societies/${society.id}/residents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .send({ flatId: flat.id, fullName: 'Blocked Resident', phone: '9111111112', relation: 'TENANT' })
      .expect(403);

    await request(app.getHttpServer())
      .get(`/api/v1/societies/${society.id}/residents`)
      .set('Authorization', `Bearer ${ownerToken}`)
      .expect(200);
  });
});
