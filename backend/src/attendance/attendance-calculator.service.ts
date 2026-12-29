import { Injectable } from '@nestjs/common';
import { Shift } from '../shifts/shift.entity';
import { AttendanceLog } from '../attendance-logs/attendance-log.entity';
import { AttendanceStatus, ScanType } from '../common/enums';
import {
  getCompanyTimezone,
  getMinutesOfDayInTimezone,
  timeStringToMinutes,
} from '../common/utils/time.util';

export interface AttendanceCalculationResult {
  totalWorkingHours: number;
  breakDurationMinutes: number;
  lateMinutes: number;
  earlyDepartureMinutes: number;
  overtimeMinutes: number;
  attendanceStatus: AttendanceStatus;
}

@Injectable()
export class AttendanceCalculatorService {
  /**
   * Computes working hours, break duration between OUT->IN pairs,
   * late arrival, early departure, overtime, and status using shift & timezone.
   */
  calculate(params: {
    logs: AttendanceLog[];
    shift?: Shift | null;
    isHoliday?: boolean;
    isWeeklyOff?: boolean;
  }): AttendanceCalculationResult {
    const { logs, shift, isHoliday, isWeeklyOff } = params;
    const tz = getCompanyTimezone();

    if (!logs || logs.length === 0) {
      return {
        totalWorkingHours: 0,
        breakDurationMinutes: 0,
        lateMinutes: 0,
        earlyDepartureMinutes: 0,
        overtimeMinutes: 0,
        attendanceStatus: isHoliday
          ? AttendanceStatus.HOLIDAY
          : isWeeklyOff
          ? AttendanceStatus.WEEKLY_OFF
          : AttendanceStatus.ABSENT,
      };
    }

    const sorted = [...logs].sort(
      (a, b) => new Date(a.scanTimestamp).getTime() - new Date(b.scanTimestamp).getTime(),
    );

    let totalWorkedMs = 0;
    let totalBreakMs = 0;
    let openIn: Date | null = null;
    let lastOut: Date | null = null;

    for (const log of sorted) {
      const ts = new Date(log.scanTimestamp);
      if (log.scanType === ScanType.IN) {
        if (lastOut) {
          totalBreakMs += Math.max(0, ts.getTime() - lastOut.getTime());
          lastOut = null;
        }
        if (!openIn) openIn = ts;
      } else if (log.scanType === ScanType.OUT) {
        if (openIn) {
          totalWorkedMs += Math.max(0, ts.getTime() - openIn.getTime());
          openIn = null;
          lastOut = ts;
        }
      }
    }

    const totalWorkingHours = Number((totalWorkedMs / (1000 * 60 * 60)).toFixed(2));
    const breakDurationMinutes = Math.round(totalBreakMs / (1000 * 60));

    const shiftStartMin = timeStringToMinutes(shift?.startTime || '09:00:00');
    const shiftEndMin = timeStringToMinutes(shift?.endTime || '18:00:00');
    const gracePeriod = shift?.gracePeriod ?? 15;
    const requiredHours = Number(shift?.workingHours ?? 8);
    const isOvernight = Boolean(shift?.isOvernight || shiftEndMin <= shiftStartMin);

    const firstIn = new Date(sorted[0].scanTimestamp);
    const firstInMin = getMinutesOfDayInTimezone(firstIn, tz);

    let lateMinutes = 0;
    let diffFromStart = firstInMin - shiftStartMin;
    if (isOvernight && diffFromStart < -720) {
      diffFromStart += 1440;
    }
    if (diffFromStart > gracePeriod) {
      lateMinutes = diffFromStart;
    }

    let earlyDepartureMinutes = 0;
    let overtimeMinutes = 0;
    const lastLog = sorted[sorted.length - 1];
    const hasCompleteCheckout = lastLog.scanType === ScanType.OUT;

    if (hasCompleteCheckout) {
      const finalOut = new Date(lastLog.scanTimestamp);
      const finalOutMin = getMinutesOfDayInTimezone(finalOut, tz);
      let adjustedEndMin = shiftEndMin;
      let adjustedOutMin = finalOutMin;
      if (isOvernight) {
        adjustedEndMin += 1440;
        if (finalOutMin < shiftStartMin) adjustedOutMin += 1440;
      }
      if (adjustedOutMin < adjustedEndMin) {
        earlyDepartureMinutes = adjustedEndMin - adjustedOutMin;
      }
      const workedMinutes = Math.round(totalWorkedMs / 60000);
      const requiredMinutes = Math.round(requiredHours * 60);
      if (workedMinutes > requiredMinutes) {
        overtimeMinutes = workedMinutes - requiredMinutes;
      }
    }

    let status: AttendanceStatus = AttendanceStatus.PRESENT;
    if (isHoliday && totalWorkingHours === 0) {
      status = AttendanceStatus.HOLIDAY;
    } else if (isWeeklyOff && totalWorkingHours === 0) {
      status = AttendanceStatus.WEEKLY_OFF;
    } else if (!hasCompleteCheckout) {
      status = lateMinutes > 0 ? AttendanceStatus.LATE : AttendanceStatus.INCOMPLETE;
    } else if (totalWorkingHours < requiredHours / 2) {
      status = AttendanceStatus.HALF_DAY;
    } else if (lateMinutes > 0) {
      status = AttendanceStatus.LATE;
    } else if (earlyDepartureMinutes > 30) {
      status = AttendanceStatus.EARLY_DEPARTURE;
    } else {
      status = AttendanceStatus.PRESENT;
    }

    return {
      totalWorkingHours,
      breakDurationMinutes,
      lateMinutes,
      earlyDepartureMinutes,
      overtimeMinutes,
      attendanceStatus: status,
    };
  }
}
