export type UserRole = 'ADMIN' | 'HR' | 'EMPLOYEE';

export interface AuthUser {
  id: number;
  employeeId: string;
  email: string;
  role: UserRole;
  permissions: string[];
  employee?: {
    id: number;
    firstName: string;
    lastName: string;
    designation?: string;
    department?: string;
  };
}

export interface ApiResponse<T> {
  success: boolean;
  data: T;
  timestamp: string;
}

export interface AttendanceRecord {
  id: number;
  employeeId: number;
  attendanceDate: string;
  checkInTime: string;
  checkOutTime?: string;
  totalWorkingHours: number;
  breakDurationMinutes: number;
  lateMinutes: number;
  earlyDepartureMinutes: number;
  overtimeMinutes: number;
  attendanceStatus: string;
  correctionReason?: string;
  employee?: any;
  logs?: any[];
}

export interface LeaveRecord {
  id: number;
  employeeId: number;
  leaveType: string;
  startDate: string;
  endDate: string;
  reason: string;
  status: string;
  approvalRemarks?: string;
  employee?: any;
  createdAt: string;
}
