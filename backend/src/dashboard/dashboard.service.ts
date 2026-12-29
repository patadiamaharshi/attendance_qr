import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { User } from '../users/user.entity';
import { Employee } from '../employees/employee.entity';
import { Attendance } from '../attendance/attendance.entity';
import { Leave } from '../leaves/leave.entity';
import { QRCode } from '../qr-code/qr-code.entity';
import { AuditLog } from '../audit-logs/audit-log.entity';
import { AttendanceStatus, EmployeeStatus, LeaveStatus, RoleName } from '../common/enums';
import { getCompanyTimezone, toCompanyDateString } from '../common/utils/time.util';

@Injectable()
export class DashboardService {
  constructor(
    @InjectRepository(User) private readonly userRepo: Repository<User>,
    @InjectRepository(Employee) private readonly employeeRepo: Repository<Employee>,
    @InjectRepository(Attendance) private readonly attendanceRepo: Repository<Attendance>,
    @InjectRepository(Leave) private readonly leaveRepo: Repository<Leave>,
    @InjectRepository(QRCode) private readonly qrRepo: Repository<QRCode>,
    @InjectRepository(AuditLog) private readonly auditRepo: Repository<AuditLog>,
  ) {}

  async getEmployeeDashboard(userId: number) {
    const employee = await this.employeeRepo.findOne({
      where: { userId },
      relations: ['department', 'shift'],
    });
    if (!employee) return { employee: null };

    const now = new Date();
    const today = toCompanyDateString(now, getCompanyTimezone());
    const month = now.getMonth() + 1;
    const year = now.getFullYear();

    const todayRecord = await this.attendanceRepo.findOne({
      where: { employeeId: employee.id, attendanceDate: today },
      relations: ['logs'],
    });

    const monthStart = `${year}-${String(month).padStart(2, '0')}-01`;
    const monthEnd = `${year}-${String(month).padStart(2, '0')}-31`;
    const monthly = await this.attendanceRepo
      .createQueryBuilder('att')
      .where('att.employeeId = :empId', { empId: employee.id })
      .andWhere('att.attendanceDate BETWEEN :monthStart AND :monthEnd', { monthStart, monthEnd })
      .getMany();

    const presentDays = monthly.filter((r) =>
      [AttendanceStatus.PRESENT, AttendanceStatus.LATE, AttendanceStatus.EARLY_DEPARTURE].includes(
        r.attendanceStatus,
      ),
    ).length;
    const lateDays = monthly.filter((r) => r.lateMinutes > 0).length;
    const halfDays = monthly.filter((r) => r.attendanceStatus === AttendanceStatus.HALF_DAY).length;
    const totalHours = Number(
      monthly.reduce((sum, r) => sum + Number(r.totalWorkingHours || 0), 0).toFixed(2),
    );
    const workingDaysElapsed = Math.max(1, now.getDate());
    const attendancePercentage = Math.min(100, Math.round((presentDays / workingDaysElapsed) * 100));

    return {
      today,
      todayRecord: todayRecord || null,
      shift: employee.shift,
      department: employee.department,
      monthlySummary: {
        month,
        year,
        presentDays,
        lateDays,
        halfDays,
        absentDays: Math.max(0, workingDaysElapsed - presentDays - halfDays),
        totalHours,
        attendancePercentage,
      },
      leaveBalance: {
        annual: employee.annualLeaveBalance,
        sick: employee.sickLeaveBalance,
        casual: employee.casualLeaveBalance,
      },
    };
  }

  async getHrDashboard() {
    const today = toCompanyDateString(new Date(), getCompanyTimezone());
    const employees = await this.employeeRepo.find({
      where: { employeeStatus: EmployeeStatus.ACTIVE },
      relations: ['department'],
    });
    const todayAttendance = await this.attendanceRepo.find({
      where: { attendanceDate: today },
      relations: ['employee', 'employee.department'],
    });
    const pendingLeaves = await this.leaveRepo.count({ where: { status: LeaveStatus.PENDING } });

    const presentIds = new Set(todayAttendance.map((a) => a.employeeId));
    const presentCount = todayAttendance.filter((a) => a.attendanceStatus !== AttendanceStatus.ABSENT).length;
    const lateCount = todayAttendance.filter((a) => a.lateMinutes > 0).length;
    const absentEmployees = employees.filter((e) => !presentIds.has(e.id));

    const deptMap = new Map<string, { department: string; total: number; present: number }>();
    for (const emp of employees) {
      const deptName = emp.department?.departmentName || 'Unassigned';
      if (!deptMap.has(deptName)) {
        deptMap.set(deptName, { department: deptName, total: 0, present: 0 });
      }
      const entry = deptMap.get(deptName);
      entry.total++;
      if (presentIds.has(emp.id)) entry.present++;
    }

    return {
      date: today,
      totalEmployees: employees.length,
      presentToday: presentCount,
      absentToday: absentEmployees.length,
      lateArrivals: lateCount,
      pendingLeaves,
      departmentWise: Array.from(deptMap.values()),
    };
  }

  async getAbsentEmployees(date?: string) {
    const targetDate = date || toCompanyDateString(new Date(), getCompanyTimezone());
    const activeEmployees = await this.employeeRepo.find({
      where: { employeeStatus: EmployeeStatus.ACTIVE },
      relations: ['user', 'department', 'shift'],
    });
    const attended = await this.attendanceRepo.find({ where: { attendanceDate: targetDate } });
    const presentIds = new Set(attended.map((a) => a.employeeId));
    return {
      date: targetDate,
      absentEmployees: activeEmployees.filter((e) => !presentIds.has(e.id)),
    };
  }

  async getAdminDashboard() {
    const hrDashboard = await this.getHrDashboard();
    const totalHrUsers = await this.userRepo
      .createQueryBuilder('u')
      .leftJoin('u.role', 'role')
      .where('role.name = :roleName', { roleName: RoleName.HR })
      .getCount();
    const activeQrCount = await this.qrRepo
      .createQueryBuilder('qr')
      .where('qr.isActive = true AND qr.validUntil > :now', { now: new Date() })
      .getCount();
    const recentActivities = await this.auditRepo.find({
      relations: ['user'],
      order: { createdAt: 'DESC' },
      take: 10,
    });

    const monthlyPercentage =
      hrDashboard.totalEmployees > 0
        ? Math.round((hrDashboard.presentToday / hrDashboard.totalEmployees) * 100)
        : 0;

    return {
      ...hrDashboard,
      totalHrUsers,
      activeQrCodes: activeQrCount,
      monthlyAttendancePercentage: monthlyPercentage,
      recentActivities: recentActivities.map((a) => ({
        id: a.id,
        action: a.action,
        description: a.description,
        createdAt: a.createdAt,
        actor: a.user?.employeeId || 'SYSTEM',
      })),
    };
  }
}
