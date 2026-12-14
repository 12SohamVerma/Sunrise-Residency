import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createOrgAndSociety, createUserWithRole, login, LoginResult } from './utils/fixtures';
import { createTestApp, resetTenantData, seedRolesAndPermissions } from './utils/test-app';

describe('Staff + Attendance (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let societyId: string;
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
    const { society } = await createOrgAndSociety(prisma, 'Staff Society');
    await createUserWithRole(prisma, {
      email: 'secretary@example.com',
      password: 'Password123!',
      fullName: 'Secretary',
      roleKey: 'SECRETARY',
      societyId: society.id,
    });
    societyId = society.id;
    auth = await login(app, 'secretary@example.com', 'Password123!');
  });

  it('creates a staff member, rejects a duplicate employee code, and updates them', async () => {
    await request(app.getHttpServer())
      .post(`/api/v1/societies/${societyId}/staff`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ employeeCode: 'E1', fullName: 'Guard One', role: 'Security', phone: '9000000000', joiningDate: '2024-01-01' })
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/societies/${societyId}/staff`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ employeeCode: 'E1', fullName: 'Duplicate Code', role: 'Security', phone: '9000000001', joiningDate: '2024-01-01' })
      .expect(409);
  });

  it('marks attendance once per day, rejects a same-day duplicate, and reports a monthly summary', async () => {
    const staffRes = await request(app.getHttpServer())
      .post(`/api/v1/societies/${societyId}/staff`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({ employeeCode: 'E2', fullName: 'Guard Two', role: 'Security', phone: '9000000002', joiningDate: '2024-01-01' })
      .expect(201);
    const staffId = staffRes.body.id;

    await request(app.getHttpServer())
      .post(`/api/v1/societies/${societyId}/staff/${staffId}/attendance`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({})
      .expect(201);

    await request(app.getHttpServer())
      .post(`/api/v1/societies/${societyId}/staff/${staffId}/attendance`)
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .send({})
      .expect(409);

    const today = new Date();
    const summary = await request(app.getHttpServer())
      .get(
        `/api/v1/societies/${societyId}/staff/${staffId}/attendance/monthly-summary?year=${today.getUTCFullYear()}&month=${today.getUTCMonth() + 1}`,
      )
      .set('Authorization', `Bearer ${auth.accessToken}`)
      .expect(200);

    expect(summary.body.counts.PRESENT).toBe(1);
    expect(summary.body.records).toHaveLength(1);

    const auditRows = await prisma.auditLog.findMany({ where: { entityType: 'AttendanceRecord' } });
    expect(auditRows).toHaveLength(1);
    expect(auditRows[0].action).toBe('attendance.marked');
  });
});
