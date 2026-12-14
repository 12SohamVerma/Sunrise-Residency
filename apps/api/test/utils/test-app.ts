import { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { PERMISSION_KEYS, ROLE_KEYS, ROLE_PERMISSIONS } from '@societyos/shared';
import { AppModule } from '../../src/app.module';
import { HttpExceptionFilter } from '../../src/common/filters/http-exception.filter';
import { PrismaService } from '../../src/prisma/prisma.service';

export async function createTestApp(): Promise<{ app: INestApplication; prisma: PrismaService }> {
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  app.useGlobalFilters(new HttpExceptionFilter());
  app.setGlobalPrefix('api/v1', { exclude: ['health'] });
  await app.init();
  const prisma = app.get(PrismaService);
  return { app, prisma };
}

export async function seedRolesAndPermissions(prisma: PrismaService): Promise<void> {
  for (const key of PERMISSION_KEYS) {
    await prisma.permission.upsert({ where: { key }, update: {}, create: { key } });
  }
  for (const key of ROLE_KEYS) {
    await prisma.role.upsert({ where: { key }, update: {}, create: { key, name: key } });
  }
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
}

// Clears everything except the Role/Permission/RolePermission reference data seeded above,
// so each test starts from a known-empty tenant/user state without re-seeding permissions.
export async function resetTenantData(prisma: PrismaService): Promise<void> {
  await prisma.$transaction([
    prisma.auditLog.deleteMany(),
    prisma.maintenanceRequest.deleteMany(),
    prisma.notice.deleteMany(),
    prisma.attendanceRecord.deleteMany(),
    prisma.refreshToken.deleteMany(),
    prisma.userRole.deleteMany(),
    prisma.resident.deleteMany(),
    prisma.staff.deleteMany(),
    prisma.flat.deleteMany(),
    prisma.block.deleteMany(),
    prisma.building.deleteMany(),
    prisma.user.deleteMany(),
    prisma.society.deleteMany(),
    prisma.organization.deleteMany(),
  ]);
}
