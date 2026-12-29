import {
  Injectable,
  BadRequestException,
  ConflictException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository, Connection } from 'typeorm';
import { ConfigService } from '@nestjs/config';
import { Attendance } from './attendance.entity';
import { AttendanceLog } from '../attendance-logs/attendance-log.entity';
import { Employee } from '../employees/employee.entity';
import { QRCodeService } from '../qr-code/qr-code.service';
import { AttendanceCalculatorService } from './attendance-calculator.service';
import { HolidaysService } from '../holidays/holidays.service';
import { SettingsService } from '../settings/settings.service';
import { AuditLogsService } from '../audit-logs/audit-logs.service';
import { ScanAttendanceDto, CorrectAttendanceDto } from './attendance.dto';
import { AttendanceStatus, EmployeeStatus, ScanType } from '../common/enums';
import {
  calculateDistanceMeters,
  getCompanyTimezone,
  toCompanyDateString,
} from '../common/utils/time.util';

@Injectable()
export class AttendanceService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepo: Repository<Attendance>,
    @InjectRepository(AttendanceLog)
    private readonly logRepo: Repository<AttendanceLog>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
    private readonly connection: Connection,
    private readonly qrCodeService: QRCodeService,
    private readonly calculator: AttendanceCalculatorService,
    private readonly holidaysService: HolidaysService,
    private readonly settingsService: SettingsService,
    private readonly configService: ConfigService,
    private readonly auditLogsService: AuditLogsService,
  ) {}

  /**
   * Core QR scan workflow wrapped in a DB transaction to eliminate race conditions.
   * Employee identity is derived strictly from the verified JWT userId.
   */
  async scanQR(userId: number, dto: ScanAttendanceDto, ipAddress?: string) {
    // 1. Validate QR signature, expiry, and DB active state
    const { qr, payload } = await this.qrCodeService.validateTokenAgainstDb(dto.qrToken);

    // 2. Verify optional geofencing
    const geofenceEnabled =
      (await this.settingsService.getValue(
        'qr_enable_geofence',
        this.configService.get('QR_ENABLE_GEOFENCE', 'false'),
      )) === 'true';

    let locationLabel = payload.loc;
    if (qr.latitude && qr.longitude && dto.latitude !== undefined && dto.longitude !== undefined) {
      const distance = calculateDistanceMeters(
        Number(qr.latitude),
        Number(qr.longitude),
        dto.latitude,
        dto.longitude,
      );
      locationLabel = `${payload.loc} (${dto.latitude.toFixed(5)}, ${dto.longitude.toFixed(5)})`;
      if (geofenceEnabled && distance > (qr.geofenceRadiusMeters || 200)) {
        throw new ForbiddenException(
          `You are ${Math.round(distance)}m away from the office geofence (${qr.geofenceRadiusMeters}m allowed).`,
        );
      }
    } else if (geofenceEnabled && qr.latitude && qr.longitude) {
      throw new BadRequestException('GPS location is required for attendance verification.');
    }

    const cooldownSeconds = await this.settingsService.getNumberValue(
      'qr_scan_cooldown_seconds',
      Number(this.configService.get('QR_SCAN_COOLDOWN_SECONDS', 120)),
    );

    const tz = getCompanyTimezone();
    const now = new Date();
    const todayDate = toCompanyDateString(now, tz);
    const weeklyOffs = (
      await this.settingsService.getValue(
        'weekly_off_days',
        this.configService.get('WEEKLY_OFF_DAYS', '0,6'),
      )
    )
      .split(',')
      .map((d) => parseInt(d.trim(), 10));
    const isHoliday = await this.holidaysService.isHoliday(todayDate);
    const isWeeklyOff = weeklyOffs.includes(now.getDay());

    // 3. Execute atomic transaction with row lock on employee
    const queryRunner = this.connection.createQueryRunner();
    await queryRunner.connect();
    await queryRunner.startTransaction();

    try {
      const isMysql = (this.configService.get<string>('DB_TYPE', 'mysql') || 'mysql') === 'mysql';
      const employee = await queryRunner.manager.findOne(Employee, {
        where: { userId },
        relations: ['shift', 'user'],
        ...(isMysql ? { lock: { mode: 'pessimistic_write' } } : {}),
      });

      if (!employee) {
        throw new NotFoundException('Employee profile not found for this user account.');
      }
      if (!employee.user?.isActive || employee.employeeStatus !== EmployeeStatus.ACTIVE) {
        throw new ForbiddenException('Your employee account is not active.');
      }

      // Check cooldown period against employee's latest scan
      const lastLog = await queryRunner.manager.findOne(AttendanceLog, {
        where: { employeeId: employee.id },
        order: { scanTimestamp: 'DESC' },
      });

      if (lastLog) {
        const elapsedSeconds = (now.getTime() - new Date(lastLog.scanTimestamp).getTime()) / 1000;
        if (elapsedSeconds < cooldownSeconds) {
          throw new ConflictException(
            `Duplicate scan blocked. Please wait ${Math.ceil(cooldownSeconds - elapsedSeconds)} seconds before scanning again.`,
          );
        }
      }

      // Find or create today's Attendance record
      let attendance = await queryRunner.manager.findOne(Attendance, {
        where: { employeeId: employee.id, attendanceDate: todayDate },
      });

      if (!attendance) {
        attendance = queryRunner.manager.create(Attendance, {
          employeeId: employee.id,
          attendanceDate: todayDate,
          checkInTime: now,
          attendanceStatus: AttendanceStatus.INCOMPLETE,
        });
        attendance = await queryRunner.manager.save(attendance);
      }

      const existingLogs = await queryRunner.manager.find(AttendanceLog, {
        where: { attendanceId: attendance.id },
        order: { scanTimestamp: 'ASC' },
      });

      // Automatic toggle: 1st=IN, 2nd=OUT, 3rd=IN, 4th=OUT
      const nextScanType: ScanType =
        existingLogs.length === 0
          ? ScanType.IN
          : existingLogs[existingLogs.length - 1].scanType === ScanType.IN
          ? ScanType.OUT
          : ScanType.IN;

      const newLog = queryRunner.manager.create(AttendanceLog, {
        employeeId: employee.id,
        attendanceId: attendance.id,
        scanType: nextScanType,
        scanTimestamp: now,
        qrCodeId: qr.id,
        deviceInfo: dto.deviceInfo || 'Unknown Device',
        location: locationLabel,
      });
      await queryRunner.manager.save(newLog);

      const allLogs = [...existingLogs, newLog];
      const calc = this.calculator.calculate({
        logs: allLogs,
        shift: employee.shift,
        isHoliday,
        isWeeklyOff,
      });

      attendance.checkInTime = new Date(allLogs[0].scanTimestamp);
      if (nextScanType === ScanType.OUT) {
        attendance.checkOutTime = now;
      }
      attendance.totalWorkingHours = calc.totalWorkingHours;
      attendance.breakDurationMinutes = calc.breakDurationMinutes;
      attendance.lateMinutes = calc.lateMinutes;
      attendance.earlyDepartureMinutes = calc.earlyDepartureMinutes;
      attendance.overtimeMinutes = calc.overtimeMinutes;
      attendance.attendanceStatus = calc.attendanceStatus;

      const savedAttendance = await queryRunner.manager.save(attendance);
      await queryRunner.commitTransaction();

      await this.auditLogsService.log(
        userId,
        `ATTENDANCE_${nextScanType}`,
        `Employee ${employee.user.employeeId} marked ${nextScanType} at ${payload.loc}`,
        ipAddress,
      );

      return {
        scanType: nextScanType,
        scanTimestamp: now,
        location: payload.loc,
        attendance: savedAttendance,
        totalScansToday: allLogs.length,
      };
    } catch (err) {
      await queryRunner.rollbackTransaction();
      throw err;
    } finally {
      await queryRunner.release();
    }
  }

  async getTodayForUser(userId: number) {
    const employee = await this.employeeRepo.findOne({ where: { userId }, relations: ['shift'] });
    if (!employee) throw new NotFoundException('Employee profile not found');
    const today = toCompanyDateString(new Date(), getCompanyTimezone());
    const attendance = await this.attendanceRepo.findOne({
      where: { employeeId: employee.id, attendanceDate: today },
      relations: ['logs'],
    });
    const logs = attendance?.logs || [];
    const nextScanType =
      logs.length === 0
        ? ScanType.IN
        : logs.sort((a, b) => +new Date(a.scanTimestamp) - +new Date(b.scanTimestamp))[logs.length - 1]
            .scanType === ScanType.IN
        ? ScanType.OUT
        : ScanType.IN;

    return {
      date: today,
      shift: employee.shift,
      attendance: attendance || null,
      logs,
      nextScanType,
    };
  }

  async getMyHistory(userId: number, month?: number, year?: number) {
    const employee = await this.employeeRepo.findOne({ where: { userId } });
    if (!employee) throw new NotFoundException('Employee profile not found');
    return this.getByEmployee(employee.id, month, year);
  }

  async getByEmployee(employeeId: number, month?: number, year?: number) {
    const qb = this.attendanceRepo
      .createQueryBuilder('att')
      .leftJoinAndSelect('att.logs', 'logs')
      .where('att.employeeId = :employeeId', { employeeId })
      .orderBy('att.attendanceDate', 'DESC');

    if (month && year) {
      const start = `${year}-${String(month).padStart(2, '0')}-01`;
      const end = `${year}-${String(month).padStart(2, '0')}-31`;
      qb.andWhere('att.attendanceDate BETWEEN :start AND :end', { start, end });
    }
    return qb.getMany();
  }

  async findAll(params: {
    date?: string;
    startDate?: string;
    endDate?: string;
    departmentId?: number;
    employeeId?: number;
    status?: string;
  }) {
    const qb = this.attendanceRepo
      .createQueryBuilder('att')
      .leftJoinAndSelect('att.employee', 'emp')
      .leftJoinAndSelect('emp.user', 'user')
      .leftJoinAndSelect('emp.department', 'dept')
      .leftJoinAndSelect('emp.shift', 'shift')
      .leftJoinAndSelect('att.logs', 'logs')
      .orderBy('att.attendanceDate', 'DESC')
      .addOrderBy('att.checkInTime', 'ASC');

    if (params.date) {
      qb.andWhere('att.attendanceDate = :date', { date: params.date });
    }
    if (params.startDate && params.endDate) {
      qb.andWhere('att.attendanceDate BETWEEN :startDate AND :endDate', {
        startDate: params.startDate,
        endDate: params.endDate,
      });
    }
    if (params.departmentId) {
      qb.andWhere('emp.departmentId = :departmentId', { departmentId: params.departmentId });
    }
    if (params.employeeId) {
      qb.andWhere('att.employeeId = :employeeId', { employeeId: params.employeeId });
    }
    if (params.status) {
      qb.andWhere('att.attendanceStatus = :status', { status: params.status });
    }

    return qb.getMany();
  }

  async correctAttendance(
    id: number,
    dto: CorrectAttendanceDto,
    correctedByUserId: number,
    ipAddress?: string,
  ) {
    if (!dto.reason || dto.reason.trim().length < 5) {
      throw new BadRequestException('A meaningful correction reason (min 5 chars) is mandatory.');
    }
    const record = await this.attendanceRepo.findOne(id, {
      relations: ['employee', 'employee.user'],
    });
    if (!record) throw new NotFoundException('Attendance record not found');

    if (dto.checkInTime) record.checkInTime = new Date(dto.checkInTime);
    if (dto.checkOutTime) record.checkOutTime = new Date(dto.checkOutTime);
    if (record.checkInTime && record.checkOutTime) {
      const diffMs =
        new Date(record.checkOutTime).getTime() - new Date(record.checkInTime).getTime();
      if (diffMs < 0) {
        throw new BadRequestException('Check-out time cannot be earlier than check-in time.');
      }
      record.totalWorkingHours = Number((diffMs / 3600000).toFixed(2));
    }
    if (dto.attendanceStatus) record.attendanceStatus = dto.attendanceStatus;
    record.correctionReason = dto.reason.trim();
    record.correctedBy = correctedByUserId;

    const saved = await this.attendanceRepo.save(record);
    await this.auditLogsService.log(
      correctedByUserId,
      'ATTENDANCE_CORRECTED',
      `Corrected attendance #${id} for ${record.employee?.user?.employeeId}. Reason: ${dto.reason}`,
      ipAddress,
    );
    return saved;
  }
}
