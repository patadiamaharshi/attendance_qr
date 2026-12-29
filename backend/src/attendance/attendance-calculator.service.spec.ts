import { AttendanceCalculatorService } from './attendance-calculator.service';
import { AttendanceLog } from '../attendance-logs/attendance-log.entity';
import { Shift } from '../shifts/shift.entity';
import { AttendanceStatus, ScanType } from '../common/enums';

describe('AttendanceCalculatorService', () => {
  const service = new AttendanceCalculatorService();
  const generalShift: Shift = {
    id: 1,
    shiftName: 'General Shift',
    startTime: '09:00:00',
    endTime: '18:00:00',
    gracePeriod: 15,
    workingHours: 8,
    breakDurationMinutes: 60,
    isOvernight: false,
    employees: [],
  };

  function makeLog(scanType: ScanType, iso: string): AttendanceLog {
    return {
      scanType,
      scanTimestamp: new Date(iso),
    } as AttendanceLog;
  }

  it('marks full day present with break subtraction for IN -> OUT -> IN -> OUT', () => {
    process.env.COMPANY_TIMEZONE = 'UTC';
    const logs = [
      makeLog(ScanType.IN, '2026-03-02T09:05:00Z'),
      makeLog(ScanType.OUT, '2026-03-02T13:05:00Z'),
      makeLog(ScanType.IN, '2026-03-02T14:05:00Z'),
      makeLog(ScanType.OUT, '2026-03-02T18:10:00Z'),
    ];
    const res = service.calculate({ logs, shift: generalShift });
    expect(res.totalWorkingHours).toBeCloseTo(8.08, 1);
    expect(res.breakDurationMinutes).toBe(60);
    expect(res.lateMinutes).toBe(0);
    expect(res.attendanceStatus).toBe(AttendanceStatus.PRESENT);
  });

  it('marks late arrival when past grace period', () => {
    process.env.COMPANY_TIMEZONE = 'UTC';
    const logs = [makeLog(ScanType.IN, '2026-03-02T09:45:00Z')];
    const res = service.calculate({ logs, shift: generalShift });
    expect(res.lateMinutes).toBe(45);
    expect(res.attendanceStatus).toBe(AttendanceStatus.LATE);
  });

  it('marks holiday when no logs exist on a holiday', () => {
    const res = service.calculate({ logs: [], shift: generalShift, isHoliday: true });
    expect(res.attendanceStatus).toBe(AttendanceStatus.HOLIDAY);
  });
});
