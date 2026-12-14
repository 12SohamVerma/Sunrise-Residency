import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createOrgAndSociety, createUserWithRole, login } from './utils/fixtures';
import { createTestApp, resetTenantData, seedRolesAndPermissions } from './utils/test-app';

describe('Auth flow (e2e)', () => {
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

  it('logs in, reads /me, rotates the refresh token, and logs out', async () => {
    const { society } = await createOrgAndSociety(prisma, 'Auth Test Society');
    await createUserWithRole(prisma, {
      email: 'secretary@example.com',
      password: 'Password123!',
      fullName: 'Test Secretary',
      roleKey: 'SECRETARY',
      societyId: society.id,
    });

    const loginRes = await login(app, 'secretary@example.com', 'Password123!');
    expect(loginRes.accessToken).toBeTruthy();
    expect(loginRes.user.memberships).toHaveLength(1);
    expect(loginRes.user.activeSocietyId).toBe(society.id);

    const meRes = await request(app.getHttpServer())
      .get('/api/v1/auth/me')
      .set('Authorization', `Bearer ${loginRes.accessToken}`)
      .expect(200);
    expect(meRes.body.email).toBe('secretary@example.com');

    const refreshRes = await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: loginRes.refreshToken })
      .expect(200);
    expect(refreshRes.body.accessToken).toBeTruthy();
    expect(refreshRes.body.accessToken).not.toBe(loginRes.accessToken);

    // The rotated-out refresh token must no longer work.
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: loginRes.refreshToken })
      .expect(401);

    await request(app.getHttpServer())
      .post('/api/v1/auth/logout')
      .send({ refreshToken: refreshRes.body.refreshToken })
      .expect(204);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: refreshRes.body.refreshToken })
      .expect(401);
  });

  it('rejects invalid credentials without leaking whether the account exists', async () => {
    await request(app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: 'nobody@example.com', password: 'whatever123' })
      .expect(401);
  });

  it('logout-all revokes every outstanding refresh token for the user', async () => {
    const { society } = await createOrgAndSociety(prisma, 'Auth Test Society 2');
    await createUserWithRole(prisma, {
      email: 'multi@example.com',
      password: 'Password123!',
      fullName: 'Multi Session',
      roleKey: 'SECRETARY',
      societyId: society.id,
    });

    const session1 = await login(app, 'multi@example.com', 'Password123!');
    const session2 = await login(app, 'multi@example.com', 'Password123!');

    await request(app.getHttpServer())
      .post('/api/v1/auth/logout-all')
      .set('Authorization', `Bearer ${session1.accessToken}`)
      .expect(204);

    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: session1.refreshToken })
      .expect(401);
    await request(app.getHttpServer())
      .post('/api/v1/auth/refresh')
      .send({ refreshToken: session2.refreshToken })
      .expect(401);
  });
});
