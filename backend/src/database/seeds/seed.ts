import 'reflect-metadata';
import { createConnection } from 'typeorm';
import * as bcrypt from 'bcryptjs';
import { Role } from '../../roles/role.entity';
import { Permission } from '../../permissions/permission.entity';
import { User } from '../../users/user.entity';
import { Department } from '../../departments/department.entity';
import { Shift } from '../../shifts/shift.entity';
import { Employee } from '../../employees/employee.entity';
import { Holiday } from '../../holidays/holiday.entity';
import { Setting } from '../../settings/setting.entity';
import { EmployeeStatus, RoleName } from '../../common/enums';

async function seed() {
  const connection = await createConnection();
  console.log('Connected to MySQL. Seeding SmartAttend data...');

  const permRepo = connection.getRepository(Permission);
  const roleRepo = connection.getRepository(Role);
  const userRepo = connection.getRepository(User);
  const deptRepo = connection.getRepository(Department);
  const shiftRepo = connection.getRepository(Shift);
  const empRepo = connection.getRepository(Employee);
  const holidayRepo = connection.getRepository(Holiday);
  const settingRepo = connection.getRepository(Setting);

  // 1. Permissions
  const permissionList = [
    { name: 'attendance.scan', description: 'Scan QR to mark attendance' },
    { name: 'attendance.read_own', description: 'View own attendance history' },
    { name: 'attendance.read_all', description: 'View all employees attendance' },
    { name: 'attendance.correct', description: 'Correct attendance with reason' },
    { name: 'employee.manage', description: 'Create, edit and deactivate employees' },
    { name: 'leave.apply', description: 'Apply for leave' },
    { name: 'leave.approve', description: 'Approve or reject leave requests' },
    { name: 'report.export', description: 'Export Excel and PDF reports' },
    { name: 'qr.manage', description: 'Generate and toggle QR codes' },
    { name: 'system.admin', description: 'Full system configuration & RBAC' },
  ];

  const savedPerms: Record<string, Permission> = {};
  for (const p of permissionList) {
    let existing = await permRepo.findOne({ where: { name: p.name } });
    if (!existing) existing = await permRepo.save(permRepo.create(p));
    savedPerms[p.name] = existing;
  }

  // 2. Roles
  const roleDefs = [
    { name: RoleName.ADMIN, description: 'System Administrator', perms: Object.values(savedPerms) },
    {
      name: RoleName.HR,
      description: 'Human Resources Manager',
      perms: [
        savedPerms['attendance.read_all'],
        savedPerms['attendance.correct'],
        savedPerms['employee.manage'],
        savedPerms['leave.approve'],
        savedPerms['report.export'],
      ],
    },
    {
      name: RoleName.EMPLOYEE,
      description: 'Standard Employee',
      perms: [savedPerms['attendance.scan'], savedPerms['attendance.read_own'], savedPerms['leave.apply']],
    },
  ];

  const savedRoles: Record<string, Role> = {};
  for (const rd of roleDefs) {
    let existing = await roleRepo.findOne({ where: { name: rd.name } });
    if (!existing) {
      existing = await roleRepo.save(
        roleRepo.create({ name: rd.name, description: rd.description, permissions: rd.perms }),
      );
    }
    savedRoles[rd.name] = existing;
  }

  // 3. Departments
  const deptNames = ['Engineering', 'Human Resources', 'Operations', 'Finance'];
  const savedDepts: Record<string, Department> = {};
  for (const name of deptNames) {
    let d = await deptRepo.findOne({ where: { departmentName: name } });
    if (!d) d = await deptRepo.save(deptRepo.create({ departmentName: name, description: `${name} Department` }));
    savedDepts[name] = d;
  }

  // 4. Shifts
  let generalShift = await shiftRepo.findOne({ where: { shiftName: 'General Shift' } });
  if (!generalShift) {
    generalShift = await shiftRepo.save(
      shiftRepo.create({
        shiftName: 'General Shift',
        startTime: '09:00:00',
        endTime: '18:00:00',
        gracePeriod: 15,
        workingHours: 8,
        breakDurationMinutes: 60,
        isOvernight: false,
      }),
    );
  }
  let nightShift = await shiftRepo.findOne({ where: { shiftName: 'Night Shift' } });
  if (!nightShift) {
    nightShift = await shiftRepo.save(
      shiftRepo.create({
        shiftName: 'Night Shift',
        startTime: '22:00:00',
        endTime: '06:00:00',
        gracePeriod: 15,
        workingHours: 8,
        breakDurationMinutes: 45,
        isOvernight: true,
      }),
    );
  }

  // 5. Default Users & Employees
  const accounts = [
    {
      employeeId: 'ADM001',
      email: 'admin@smartattend.com',
      password: 'Password@123',
      role: savedRoles[RoleName.ADMIN],
      firstName: 'System',
      lastName: 'Admin',
      dept: savedDepts['Operations'],
      designation: 'Administrator',
    },
    {
      employeeId: 'HR001',
      email: 'hr@smartattend.com',
      password: 'Password@123',
      role: savedRoles[RoleName.HR],
      firstName: 'Priya',
      lastName: 'Nair',
      dept: savedDepts['Human Resources'],
      designation: 'HR Manager',
    },
    {
      employeeId: 'EMP1001',
      email: 'arjun@smartattend.com',
      password: 'Password@123',
      role: savedRoles[RoleName.EMPLOYEE],
      firstName: 'Arjun',
      lastName: 'Mehta',
      dept: savedDepts['Engineering'],
      designation: 'Senior Developer',
    },
    {
      employeeId: 'EMP1002',
      email: 'sneha@smartattend.com',
      password: 'Password@123',
      role: savedRoles[RoleName.EMPLOYEE],
      firstName: 'Sneha',
      lastName: 'Kapoor',
      dept: savedDepts['Engineering'],
      designation: 'QA Engineer',
    },
  ];

  for (const acc of accounts) {
    let user = await userRepo.findOne({ where: { employeeId: acc.employeeId } });
    if (!user) {
      const hashed = await bcrypt.hash(acc.password, 10);
      user = await userRepo.save(
        userRepo.create({
          employeeId: acc.employeeId,
          email: acc.email,
          password: hashed,
          roleId: acc.role.id,
          isActive: true,
        }),
      );
      await empRepo.save(
        empRepo.create({
          userId: user.id,
          firstName: acc.firstName,
          lastName: acc.lastName,
          departmentId: acc.dept.id,
          shiftId: generalShift.id,
          designation: acc.designation,
          joiningDate: '2024-01-15',
          employeeStatus: EmployeeStatus.ACTIVE,
        }),
      );
    }
  }

  // 6. Holidays
  const holidays = [
    { holidayName: 'New Year Day', holidayDate: '2026-01-01', description: 'Public Holiday' },
    { holidayName: 'Republic Day', holidayDate: '2026-01-26', description: 'National Holiday' },
    { holidayName: 'Independence Day', holidayDate: '2026-08-15', description: 'National Holiday' },
  ];
  for (const h of holidays) {
    const exists = await holidayRepo.findOne({ where: { holidayDate: h.holidayDate } });
    if (!exists) await holidayRepo.save(holidayRepo.create(h));
  }

  // 7. System Settings
  const defaultSettings = [
    { settingKey: 'company_name', settingValue: 'SmartAttend Corp', description: 'Company display name' },
    { settingKey: 'company_timezone', settingValue: 'Asia/Kolkata', description: 'Default timezone' },
    { settingKey: 'qr_default_expiry_minutes', settingValue: '15', description: 'Default QR token TTL (minutes)' },
    { settingKey: 'qr_scan_cooldown_seconds', settingValue: '120', description: 'Minimum seconds between duplicate scans' },
    { settingKey: 'qr_enable_geofence', settingValue: 'false', description: 'Require GPS inside office radius' },
    { settingKey: 'weekly_off_days', settingValue: '0,6', description: '0=Sunday, 6=Saturday' },
  ];
  for (const s of defaultSettings) {
    const exists = await settingRepo.findOne({ where: { settingKey: s.settingKey } });
    if (!exists) await settingRepo.save(settingRepo.create(s));
  }

  console.log('Seed completed successfully!');
  console.log('Demo Accounts (password: Password@123): ADM001 | HR001 | EMP1001 | EMP1002');
  await connection.close();
}

seed().catch((err) => {
  console.error('Seed failed:', err);
  process.exit(1);
});
