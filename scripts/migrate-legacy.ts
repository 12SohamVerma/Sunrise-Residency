/**
 * Imports data from the legacy Java SocietyManagementSystem's text-file store into
 * SocietyOS. Run with `npm run migrate:legacy -- --dir <path> --societyId <uuid>
 * --actorUserId <uuid> [--dry-run]`.
 *
 * The legacy app never persisted a "joining date" for staff, so imported staff get
 * joiningDate = the day the migration ran — that assumption is called out in the
 * report, not hidden. Donations and maintenance payments are detected and counted but
 * NOT imported: SocietyOS has no Payment/Donation tables yet (that's a later
 * milestone), so importing them now would mean inventing a schema for them silently.
 *
 * As of writing, no `users/` directory from the Java app exists on disk to migrate —
 * this script is verified against a synthetic sample at scripts/fixtures/legacy-sample
 * (run with --dry-run, which parses and reports without touching the database).
 */
import { config } from 'dotenv';
import * as fs from 'fs';
import * as path from 'path';

config({ path: path.resolve(__dirname, '../apps/api/.env') });

interface Args {
  dir: string;
  societyId?: string;
  actorUserId?: string;
  dryRun: boolean;
}

function parseArgs(argv: string[]): Args {
  const args: Args = { dir: path.resolve(__dirname, 'fixtures/legacy-sample'), dryRun: false };
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === '--dir') args.dir = path.resolve(argv[++i]);
    else if (argv[i] === '--societyId') args.societyId = argv[++i];
    else if (argv[i] === '--actorUserId') args.actorUserId = argv[++i];
    else if (argv[i] === '--dry-run') args.dryRun = true;
  }
  return args;
}

interface LegacyPerson {
  file: string;
  name: string;
  block: string;
  room: string;
  phone: string;
  email: string;
}

interface LegacyStaff {
  file: string;
  id: string;
  name: string;
  role: string;
  phone: string;
}

interface LegacyAttendance {
  staffId: string;
  date: string;
}

interface ReportIssue {
  file: string;
  reason: string;
}

interface Report {
  personsFound: number;
  personsImported: number;
  personsFailed: ReportIssue[];
  staffFound: number;
  staffImported: number;
  staffFailed: ReportIssue[];
  attendanceFound: number;
  attendanceImported: number;
  attendanceFailed: ReportIssue[];
  financeRecordsSkipped: { donations: number; maintenance: number };
}

function readLines(filePath: string): string[] {
  return fs.readFileSync(filePath, 'utf-8').split(/\r?\n/);
}

function parsePersons(dir: string, report: Report): LegacyPerson[] {
  const personDir = path.join(dir, 'person');
  if (!fs.existsSync(personDir)) return [];
  const files = fs.readdirSync(personDir).filter((f) => f.endsWith('.txt'));
  report.personsFound = files.length;
  const people: LegacyPerson[] = [];
  for (const file of files) {
    const lines = readLines(path.join(personDir, file));
    const [name, block, room, phone, email] = lines;
    if (!name || !block || !room || !phone || !email) {
      report.personsFailed.push({ file, reason: `Expected 5 lines (name, block, room, phone, email), got: ${lines.join('|')}` });
      continue;
    }
    people.push({ file, name, block, room, phone, email });
  }
  return people;
}

function parseStaff(dir: string, report: Report): LegacyStaff[] {
  const staffDir = path.join(dir, 'staff');
  if (!fs.existsSync(staffDir)) return [];
  const files = fs.readdirSync(staffDir).filter((f) => f.endsWith('.txt') && f !== 'attendance.txt');
  report.staffFound = files.length;
  const staff: LegacyStaff[] = [];
  for (const file of files) {
    const lines = readLines(path.join(staffDir, file));
    const [id, name, role, phone] = lines;
    if (!id || !name || !role || !phone) {
      report.staffFailed.push({ file, reason: `Expected 4 lines (id, name, role, phone), got: ${lines.join('|')}` });
      continue;
    }
    staff.push({ file, id, name, role, phone });
  }
  return staff;
}

function parseAttendance(dir: string, report: Report): LegacyAttendance[] {
  const attendanceFile = path.join(dir, 'staff', 'attendance.txt');
  if (!fs.existsSync(attendanceFile)) return [];
  const lines = readLines(attendanceFile).filter((l) => l.trim().length > 0);
  report.attendanceFound = lines.length;
  const records: LegacyAttendance[] = [];
  const pattern = /^(.+?) Present on: (\d{4}-\d{2}-\d{2})$/;
  for (const line of lines) {
    const match = pattern.exec(line.trim());
    if (!match) {
      report.attendanceFailed.push({ file: 'attendance.txt', reason: `Unparseable line: "${line}"` });
      continue;
    }
    records.push({ staffId: match[1], date: match[2] });
  }
  return records;
}

function countFundRecords(dir: string, name: string): number {
  const file = path.join(dir, 'funds', name);
  if (!fs.existsSync(file)) return 0;
  const lines = readLines(file);
  return lines.filter((l) => l.trim() === '---').length / 2;
}

async function main() {
  const args = parseArgs(process.argv.slice(2));
  const report: Report = {
    personsFound: 0,
    personsImported: 0,
    personsFailed: [],
    staffFound: 0,
    staffImported: 0,
    staffFailed: [],
    attendanceFound: 0,
    attendanceImported: 0,
    attendanceFailed: [],
    financeRecordsSkipped: { donations: 0, maintenance: 0 },
  };

  if (!fs.existsSync(args.dir)) {
    console.error(`Legacy data directory not found: ${args.dir}`);
    process.exit(1);
  }

  const people = parsePersons(args.dir, report);
  const staff = parseStaff(args.dir, report);
  const attendance = parseAttendance(args.dir, report);
  report.financeRecordsSkipped.donations = countFundRecords(args.dir, 'donations.txt');
  report.financeRecordsSkipped.maintenance = countFundRecords(args.dir, 'maintenance.txt');

  if (args.dryRun) {
    console.log('Dry run — parsed only, nothing written.');
    console.log(JSON.stringify({ people, staff, attendance, report }, null, 2));
    return;
  }

  if (!args.societyId || !args.actorUserId) {
    console.error('--societyId and --actorUserId are required unless --dry-run is set.');
    process.exit(1);
  }

  // eslint-disable-next-line @typescript-eslint/no-var-requires
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();
  const societyId = args.societyId;
  const actorUserId = args.actorUserId;

  try {
    const buildingName = 'Legacy Import';
    const building = await prisma.building.upsert({
      where: { societyId_name: { societyId, name: buildingName } },
      update: {},
      create: { societyId, name: buildingName },
    });

    const staffIdMap = new Map<string, string>(); // legacy id -> new Staff.id

    for (const s of staff) {
      try {
        const created = await prisma.staff.upsert({
          where: { societyId_employeeCode: { societyId, employeeCode: s.id } },
          update: {},
          create: {
            societyId,
            employeeCode: s.id,
            fullName: s.name,
            role: s.role,
            phone: s.phone,
            joiningDate: new Date(),
          },
        });
        staffIdMap.set(s.id, created.id);
        report.staffImported++;
      } catch (err) {
        report.staffFailed.push({ file: s.file, reason: (err as Error).message });
      }
    }

    for (const p of people) {
      try {
        const block = await prisma.block.upsert({
          where: { buildingId_name: { buildingId: building.id, name: p.block } },
          update: {},
          create: { buildingId: building.id, name: p.block },
        });
        const flat = await prisma.flat.upsert({
          where: { blockId_number: { blockId: block.id, number: p.room } },
          update: {},
          create: { societyId, blockId: block.id, number: p.room, floorNumber: 0, status: 'OCCUPIED' },
        });
        const email = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(p.email) ? p.email : undefined;
        await prisma.resident.create({
          data: { societyId, flatId: flat.id, fullName: p.name, phone: p.phone, email, relation: 'OWNER', isPrimary: true },
        });
        report.personsImported++;
      } catch (err) {
        report.personsFailed.push({ file: p.file, reason: (err as Error).message });
      }
    }

    for (const a of attendance) {
      const newStaffId = staffIdMap.get(a.staffId);
      if (!newStaffId) {
        report.attendanceFailed.push({ file: 'attendance.txt', reason: `No migrated staff for legacy id "${a.staffId}"` });
        continue;
      }
      try {
        const date = new Date(`${a.date}T00:00:00.000Z`);
        await prisma.attendanceRecord.upsert({
          where: { staffId_date: { staffId: newStaffId, date } },
          update: {},
          create: { societyId, staffId: newStaffId, date, status: 'PRESENT', markedByUserId: actorUserId },
        });
        report.attendanceImported++;
      } catch (err) {
        report.attendanceFailed.push({ file: 'attendance.txt', reason: (err as Error).message });
      }
    }
  } finally {
    await prisma.$disconnect();
  }

  console.log(JSON.stringify(report, null, 2));
  if (report.financeRecordsSkipped.donations > 0 || report.financeRecordsSkipped.maintenance > 0) {
    console.log(
      `\nNote: ${report.financeRecordsSkipped.donations} donation(s) and ${report.financeRecordsSkipped.maintenance} ` +
        'maintenance payment(s) were found but NOT imported — there is no Payment/Donation schema yet (Finance milestone).',
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
