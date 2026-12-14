import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createBuildingBlockFlat, createOrgAndSociety, createUserWithRole, login, LoginResult } from './utils/fixtures';
import { createTestApp, resetTenantData, seedRolesAndPermissions } from './utils/test-app';

describe('Maintenance, Notices and Reports (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let societyId: string;
  let flatId: string;
  let secretary: LoginResult;
  let owner: LoginResult;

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
    const { society } = await createOrgAndSociety(prisma, 'Ops Society');
    societyId = society.id;
    ({ flat: { id: flatId } } = await createBuildingBlockFlat(prisma, societyId));
    await createUserWithRole(prisma, { email: 'sec@example.com', password: 'Password123!', fullName: 'Sec', roleKey: 'SECRETARY', societyId });
    await createUserWithRole(prisma, { email: 'owner@example.com', password: 'Password123!', fullName: 'Owner', roleKey: 'OWNER', societyId });
    secretary = await login(app, 'sec@example.com', 'Password123!');
    owner = await login(app, 'owner@example.com', 'Password123!');
  });

  const api = () => request(app.getHttpServer());

  it('runs a maintenance request through its lifecycle and enforces who may update it', async () => {
    // An owner can raise a request...
    const created = await api()
      .post(`/api/v1/societies/${societyId}/maintenance-requests`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ title: 'Water leakage in bathroom', category: 'PLUMBING', priority: 'HIGH', flatId })
      .expect(201);
    expect(created.body.status).toBe('OPEN');
    const id = created.body.id;

    // ...but cannot change its status.
    await api()
      .patch(`/api/v1/societies/${societyId}/maintenance-requests/${id}`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .send({ status: 'RESOLVED' })
      .expect(403);

    const staff = await prisma.staff.create({
      data: { societyId, employeeCode: 'P1', fullName: 'Plumber', role: 'Plumber', phone: '9000000009', joiningDate: new Date() },
    });

    const resolved = await api()
      .patch(`/api/v1/societies/${societyId}/maintenance-requests/${id}`)
      .set('Authorization', `Bearer ${secretary.accessToken}`)
      .send({ status: 'RESOLVED', assignedStaffId: staff.id })
      .expect(200);
    expect(resolved.body.resolvedAt).toBeTruthy();
    expect(resolved.body.assignedStaff.fullName).toBe('Plumber');

    // Reopening clears the resolution time.
    const reopened = await api()
      .patch(`/api/v1/societies/${societyId}/maintenance-requests/${id}`)
      .set('Authorization', `Bearer ${secretary.accessToken}`)
      .send({ status: 'OPEN' })
      .expect(200);
    expect(reopened.body.resolvedAt).toBeNull();

    const summary = await api()
      .get(`/api/v1/societies/${societyId}/maintenance-requests/summary`)
      .set('Authorization', `Bearer ${secretary.accessToken}`)
      .expect(200);
    expect(summary.body).toEqual({ OPEN: 1, IN_PROGRESS: 0, RESOLVED: 0, CLOSED: 0 });

    const list = await api()
      .get(`/api/v1/societies/${societyId}/maintenance-requests?status=OPEN`)
      .set('Authorization', `Bearer ${secretary.accessToken}`)
      .expect(200);
    expect(list.body.total).toBe(1);
  });

  it('rejects a flat or staff member from another society', async () => {
    const { society: other } = await createOrgAndSociety(prisma, 'Other Society');
    const { flat: foreignFlat } = await createBuildingBlockFlat(prisma, other.id);
    await api()
      .post(`/api/v1/societies/${societyId}/maintenance-requests`)
      .set('Authorization', `Bearer ${secretary.accessToken}`)
      .send({ title: 'Lift stuck', flatId: foreignFlat.id })
      .expect(400);
  });

  it('publishes, lists (pinned first, hiding expired) and archives notices', async () => {
    const post = (body: object, token = secretary.accessToken) =>
      api().post(`/api/v1/societies/${societyId}/notices`).set('Authorization', `Bearer ${token}`).send(body);

    await post({ title: 'Water cut on Sunday', body: 'From 10am to 2pm.' }).expect(201);
    const pinned = await post({ title: 'Diwali celebration', body: 'Clubhouse, 7pm.', category: 'EVENT', isPinned: true }).expect(201);
    await post({ title: 'Old notice', body: 'Expired.', expiresAt: '2020-01-01' }).expect(201);
    // Owners can read notices but not publish them.
    await post({ title: 'Owner notice', body: 'Nope' }, owner.accessToken).expect(403);

    const list = await api()
      .get(`/api/v1/societies/${societyId}/notices`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .expect(200);
    expect(list.body.total).toBe(2);
    expect(list.body.items[0].id).toBe(pinned.body.id);

    await api()
      .delete(`/api/v1/societies/${societyId}/notices/${pinned.body.id}`)
      .set('Authorization', `Bearer ${secretary.accessToken}`)
      .expect(200);
    const after = await api()
      .get(`/api/v1/societies/${societyId}/notices`)
      .set('Authorization', `Bearer ${secretary.accessToken}`)
      .expect(200);
    expect(after.body.total).toBe(1);
  });

  it('aggregates a society overview report for permitted roles only', async () => {
    await api()
      .post(`/api/v1/societies/${societyId}/maintenance-requests`)
      .set('Authorization', `Bearer ${secretary.accessToken}`)
      .send({ title: 'Corridor light fused', category: 'ELECTRICAL', priority: 'URGENT' })
      .expect(201);

    const report = await api()
      .get(`/api/v1/societies/${societyId}/reports/overview`)
      .set('Authorization', `Bearer ${secretary.accessToken}`)
      .expect(200);
    expect(report.body.flats.total).toBe(1);
    expect(report.body.flats.byStatus.VACANT).toBe(1);
    expect(report.body.maintenance.byStatus.OPEN).toBe(1);
    expect(report.body.maintenance.openByPriority.URGENT).toBe(1);
    expect(report.body.maintenance.trend).toHaveLength(6);

    await api()
      .get(`/api/v1/societies/${societyId}/reports/overview`)
      .set('Authorization', `Bearer ${owner.accessToken}`)
      .expect(403);
  });
});
