import { Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import * as ExcelJS from 'exceljs';
import PDFDocument from 'pdfkit';
import { Attendance } from '../attendance/attendance.entity';
import { Employee } from '../employees/employee.entity';
import { getCompanyTimezone, toCompanyDateString } from '../common/utils/time.util';

@Injectable()
export class ReportsService {
  constructor(
    @InjectRepository(Attendance)
    private readonly attendanceRepo: Repository<Attendance>,
    @InjectRepository(Employee)
    private readonly employeeRepo: Repository<Employee>,
  ) {}

  async getDailyReport(date?: string) {
    const targetDate = date || toCompanyDateString(new Date(), getCompanyTimezone());
    return this.attendanceRepo
      .createQueryBuilder('att')
      .leftJoinAndSelect('att.employee', 'emp')
      .leftJoinAndSelect('emp.user', 'user')
      .leftJoinAndSelect('emp.department', 'dept')
      .where('att.attendanceDate = :targetDate', { targetDate })
      .orderBy('emp.firstName', 'ASC')
      .getMany();
  }

  async getMonthlyReport(month: number, year: number, departmentId?: number) {
    const start = `${year}-${String(month).padStart(2, '0')}-01`;
    const end = `${year}-${String(month).padStart(2, '0')}-31`;
    const qb = this.attendanceRepo
      .createQueryBuilder('att')
      .leftJoinAndSelect('att.employee', 'emp')
      .leftJoinAndSelect('emp.user', 'user')
      .leftJoinAndSelect('emp.department', 'dept')
      .where('att.attendanceDate BETWEEN :start AND :end', { start, end });

    if (departmentId) {
      qb.andWhere('emp.departmentId = :departmentId', { departmentId });
    }

    const records = await qb.orderBy('att.attendanceDate', 'ASC').getMany();

    const byEmployee = new Map<number, any>();
    for (const r of records) {
      const empId = r.employeeId;
      if (!byEmployee.has(empId)) {
        byEmployee.set(empId, {
          employeeId: r.employee?.user?.employeeId,
          name: `${r.employee?.firstName || ''} ${r.employee?.lastName || ''}`.trim(),
          department: r.employee?.department?.departmentName || 'N/A',
          presentDays: 0,
          lateDays: 0,
          halfDays: 0,
          earlyDepartures: 0,
          totalWorkingHours: 0,
          totalOvertimeMinutes: 0,
        });
      }
      const agg = byEmployee.get(empId);
      if (r.attendanceStatus === 'PRESENT') agg.presentDays++;
      if (r.attendanceStatus === 'LATE') {
        agg.presentDays++;
        agg.lateDays++;
      }
      if (r.attendanceStatus === 'HALF_DAY') agg.halfDays++;
      if (r.attendanceStatus === 'EARLY_DEPARTURE') {
        agg.presentDays++;
        agg.earlyDepartures++;
      }
      agg.totalWorkingHours = Number((agg.totalWorkingHours + Number(r.totalWorkingHours || 0)).toFixed(2));
      agg.totalOvertimeMinutes += Number(r.overtimeMinutes || 0);
    }

    return {
      month,
      year,
      summary: Array.from(byEmployee.values()),
      totalRecords: records.length,
    };
  }

  async getEmployeeReport(employeeId: number, month?: number, year?: number) {
    const emp = await this.employeeRepo.findOne(employeeId, {
      relations: ['user', 'department', 'shift'],
    });
    const qb = this.attendanceRepo
      .createQueryBuilder('att')
      .where('att.employeeId = :employeeId', { employeeId })
      .orderBy('att.attendanceDate', 'DESC');
    if (month && year) {
      const start = `${year}-${String(month).padStart(2, '0')}-01`;
      const end = `${year}-${String(month).padStart(2, '0')}-31`;
      qb.andWhere('att.attendanceDate BETWEEN :start AND :end', { start, end });
    }
    const records = await qb.getMany();
    return { employee: emp, records };
  }

  async exportExcel(month: number, year: number, departmentId?: number): Promise<Buffer> {
    const report = await this.getMonthlyReport(month, year, departmentId);
    const workbook = new ExcelJS.Workbook();
    workbook.creator = 'SmartAttend';
    const sheet = workbook.addWorksheet(`Attendance_${year}_${month}`);

    sheet.columns = [
      { header: 'Employee ID', key: 'employeeId', width: 16 },
      { header: 'Name', key: 'name', width: 24 },
      { header: 'Department', key: 'department', width: 20 },
      { header: 'Present Days', key: 'presentDays', width: 14 },
      { header: 'Late Days', key: 'lateDays', width: 12 },
      { header: 'Half Days', key: 'halfDays', width: 12 },
      { header: 'Early Departures', key: 'earlyDepartures', width: 16 },
      { header: 'Total Hours', key: 'totalWorkingHours', width: 14 },
      { header: 'Overtime (min)', key: 'totalOvertimeMinutes', width: 16 },
    ];

    sheet.getRow(1).font = { bold: true };
    report.summary.forEach((row) => sheet.addRow(row));

    const buffer = await workbook.xlsx.writeBuffer();
    return Buffer.from(buffer);
  }

  async exportPdf(month: number, year: number, departmentId?: number): Promise<Buffer> {
    const report = await this.getMonthlyReport(month, year, departmentId);

    return new Promise((resolve) => {
      const doc = new PDFDocument({ margin: 40, size: 'A4' });
      const chunks: Buffer[] = [];
      doc.on('data', (chunk: Buffer) => chunks.push(chunk));
      doc.on('end', () => resolve(Buffer.concat(chunks)));

      doc.fontSize(18).text('SmartAttend – Monthly Attendance Report', { align: 'center' });
      doc.fontSize(11).text(`Period: ${year}-${String(month).padStart(2, '0')}`, { align: 'center' });
      doc.moveDown(1.5);

      doc.fontSize(9).font('Helvetica-Bold');
      doc.text('Emp ID     Name                     Dept            Present  Late  Hours  OT(m)');
      doc.moveTo(40, doc.y).lineTo(555, doc.y).stroke();
      doc.moveDown(0.3);

      doc.font('Helvetica').fontSize(9);
      for (const row of report.summary) {
        const line = [
          String(row.employeeId || '').padEnd(10),
          String(row.name || '').slice(0, 22).padEnd(24),
          String(row.department || '').slice(0, 14).padEnd(15),
          String(row.presentDays).padEnd(8),
          String(row.lateDays).padEnd(5),
          String(row.totalWorkingHours).padEnd(6),
          String(row.totalOvertimeMinutes),
        ].join(' ');
        doc.text(line);
      }

      if (report.summary.length === 0) {
        doc.text('No attendance records found for the selected period.');
      }

      doc.moveDown(2);
      doc.fontSize(8).fillColor('gray').text(`Generated on ${new Date().toISOString()}`, { align: 'right' });
      doc.end();
    });
  }
}
