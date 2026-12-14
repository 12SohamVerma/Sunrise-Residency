import { PrismaClient } from '@prisma/client';
import { PERMISSION_KEYS, ROLE_KEYS, ROLE_PERMISSIONS } from '@societyos/shared';
import * as argon2 from 'argon2';

const prisma = new PrismaClient();

// Local dev convenience only — never used outside `prisma db seed` against a dev database.
const SEED_ADMIN_EMAIL = process.env.SEED_ADMIN_EMAIL ?? 'platform-admin@societyos.dev';
const SEED_ADMIN_PASSWORD = process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe123!';
const SEED_SECRETARY_EMAIL = process.env.SEED_SECRETARY_EMAIL ?? 'secretary@sunrise.dev';
const SEED_SECRETARY_PASSWORD = process.env.SEED_SECRETARY_PASSWORD ?? 'ChangeMe123!';

async function main() {
  console.log('Seeding permissions...');
  for (const key of PERMISSION_KEYS) {
    await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
  }

  console.log('Seeding roles...');
  const roleNameByKey: Record<string, string> = {
    SUPER_ADMIN: 'Super Admin',
    PLATFORM_ADMIN: 'Platform Admin',
    SOCIETY_ADMIN: 'Society Admin',
    SECRETARY: 'Secretary',
    TREASURER: 'Treasurer',
    COMMITTEE_MEMBER: 'Committee Member',
    RESIDENT: 'Resident',
    OWNER: 'Owner',
    TENANT: 'Tenant',
    STAFF: 'Staff',
    SECURITY: 'Security',
    ACCOUNTANT: 'Accountant',
    VENDOR: 'Vendor',
  };
  for (const key of ROLE_KEYS) {
    await prisma.role.upsert({
      where: { key },
      update: { name: roleNameByKey[key] },
      create: { key, name: roleNameByKey[key] },
    });
  }

  console.log('Linking role permissions...');
  for (const roleKey of ROLE_KEYS) {
    const role = await prisma.role.findUniqueOrThrow({ where: { key: roleKey } });
    for (const permissionKey of ROLE_PERMISSIONS[roleKey]) {
      const permission = await prisma.permission.findUniqueOrThrow({ where: { key: permissionKey } });
      await prisma.rolePermission.upsert({
        where: { roleId_permissionId: { roleId: role.id, permissionId: permission.id } },
        update: {},
        create: { roleId: role.id, permissionId: permission.id },
      });
    }
  }

  console.log('Seeding platform admin...');
  const superAdminRole = await prisma.role.findUniqueOrThrow({ where: { key: 'SUPER_ADMIN' } });
  const platformAdmin = await prisma.user.upsert({
    where: { email: SEED_ADMIN_EMAIL },
    update: {},
    create: {
      email: SEED_ADMIN_EMAIL,
      fullName: 'Platform Admin',
      passwordHash: await argon2.hash(SEED_ADMIN_PASSWORD),
      isPlatformAdmin: true,
    },
  });
  // Prisma rejects null in a compound-unique `where`, so platform-scoped (societyId = null)
  // grants can't use upsert — look up first instead.
  const existingAdminGrant = await prisma.userRole.findFirst({
    where: { userId: platformAdmin.id, roleId: superAdminRole.id, societyId: null },
  });
  if (!existingAdminGrant) {
    await prisma.userRole.create({
      data: { userId: platformAdmin.id, roleId: superAdminRole.id, societyId: null },
    });
  }

  console.log('Seeding demo organization + society...');
  const org = await prisma.organization.upsert({
    where: { id: '00000000-0000-0000-0000-000000000001' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000001',
      name: 'Demo Organization',
    },
  });

  const society = await prisma.society.upsert({
    where: { id: '00000000-0000-0000-0000-000000000002' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000002',
      organizationId: org.id,
      name: 'Sunrise Residency',
      addressLine1: '221B Baker Street',
      city: 'Pune',
      state: 'Maharashtra',
      pincode: '411001',
      contactPhone: '9876543210',
      contactEmail: 'office@sunrise.dev',
    },
  });

  console.log('Seeding secretary user (replaces the Java app\'s hardcoded secretary password)...');
  const secretaryRole = await prisma.role.findUniqueOrThrow({ where: { key: 'SECRETARY' } });
  const secretary = await prisma.user.upsert({
    where: { email: SEED_SECRETARY_EMAIL },
    update: {},
    create: {
      email: SEED_SECRETARY_EMAIL,
      fullName: 'Sunrise Secretary',
      passwordHash: await argon2.hash(SEED_SECRETARY_PASSWORD),
    },
  });
  await prisma.userRole.upsert({
    where: { userId_roleId_societyId: { userId: secretary.id, roleId: secretaryRole.id, societyId: society.id } },
    update: {},
    create: { userId: secretary.id, roleId: secretaryRole.id, societyId: society.id },
  });

  console.log('Seeding a small property + resident + staff sample...');
  const building = await prisma.building.upsert({
    where: { societyId_name: { societyId: society.id, name: 'Tower A' } },
    update: {},
    create: { societyId: society.id, name: 'Tower A' },
  });
  const block = await prisma.block.upsert({
    where: { buildingId_name: { buildingId: building.id, name: 'A' } },
    update: {},
    create: { buildingId: building.id, name: 'A' },
  });
  const flat = await prisma.flat.upsert({
    where: { blockId_number: { blockId: block.id, number: '101' } },
    update: {},
    create: {
      societyId: society.id,
      blockId: block.id,
      number: '101',
      floorNumber: 1,
      type: '2BHK',
      status: 'OCCUPIED',
    },
  });
  await prisma.resident.upsert({
    where: { id: '00000000-0000-0000-0000-000000000003' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000003',
      societyId: society.id,
      flatId: flat.id,
      fullName: 'Asha Verma',
      phone: '9123456780',
      email: 'asha@example.com',
      relation: 'OWNER',
      isPrimary: true,
    },
  });
  await prisma.staff.upsert({
    where: { societyId_employeeCode: { societyId: society.id, employeeCode: 'EMP001' } },
    update: {},
    create: {
      societyId: society.id,
      employeeCode: 'EMP001',
      fullName: 'Ramesh Kumar',
      role: 'Security Guard',
      phone: '9988776655',
      joiningDate: new Date('2024-01-15'),
    },
  });

  // Sample maintenance requests and notices, keyed by fixed ids so re-seeding is idempotent.
  await prisma.maintenanceRequest.upsert({
    where: { id: '00000000-0000-0000-0000-000000000010' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000010',
      societyId: society.id,
      flatId: flat.id,
      title: 'Water leakage in bathroom',
      category: 'PLUMBING',
      priority: 'HIGH',
      raisedByUserId: secretary.id,
    },
  });
  await prisma.maintenanceRequest.upsert({
    where: { id: '00000000-0000-0000-0000-000000000011' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000011',
      societyId: society.id,
      title: 'Lobby light not working',
      category: 'ELECTRICAL',
      priority: 'MEDIUM',
      raisedByUserId: secretary.id,
    },
  });
  await prisma.notice.upsert({
    where: { id: '00000000-0000-0000-0000-000000000020' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000020',
      societyId: society.id,
      title: 'Diwali celebration',
      body: 'Join us at the clubhouse at 7 pm.',
      category: 'EVENT',
      isPinned: true,
      publishedByUserId: secretary.id,
    },
  });
  await prisma.notice.upsert({
    where: { id: '00000000-0000-0000-0000-000000000021' },
    update: {},
    create: {
      id: '00000000-0000-0000-0000-000000000021',
      societyId: society.id,
      title: 'Water supply interruption',
      body: 'Supply will be off on Sunday from 10 am to 2 pm for tank cleaning.',
      category: 'MAINTENANCE',
      publishedByUserId: secretary.id,
    },
  });

  console.log('Seed complete.');
  console.log(`Platform admin login: ${SEED_ADMIN_EMAIL} / ${SEED_ADMIN_PASSWORD}`);
  console.log(`Secretary login: ${SEED_SECRETARY_EMAIL} / ${SEED_SECRETARY_PASSWORD} (society: ${society.name})`);
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
