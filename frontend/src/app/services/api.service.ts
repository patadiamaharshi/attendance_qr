import { Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { map } from 'rxjs/operators';
import { environment } from '../../environments/environment';
import { ApiResponse } from '../models';

@Injectable({ providedIn: 'root' })
export class ApiService {
  private readonly base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private get<T>(path: string, paramsObj?: Record<string, any>): Observable<T> {
    let params = new HttpParams();
    if (paramsObj) {
      Object.keys(paramsObj).forEach((k) => {
        if (paramsObj[k] !== undefined && paramsObj[k] !== null && paramsObj[k] !== '') {
          params = params.set(k, String(paramsObj[k]));
        }
      });
    }
    return this.http.get<ApiResponse<T>>(`${this.base}${path}`, { params }).pipe(map((r) => r.data));
  }

  private post<T>(path: string, body: any): Observable<T> {
    return this.http.post<ApiResponse<T>>(`${this.base}${path}`, body).pipe(map((r) => r.data));
  }

  private put<T>(path: string, body: any): Observable<T> {
    return this.http.put<ApiResponse<T>>(`${this.base}${path}`, body).pipe(map((r) => r.data));
  }

  private del<T>(path: string): Observable<T> {
    return this.http.delete<ApiResponse<T>>(`${this.base}${path}`).pipe(map((r) => r.data));
  }

  // Dashboards
  getEmployeeDashboard() { return this.get<any>('/dashboard/employee'); }
  getHrDashboard() { return this.get<any>('/hr/dashboard'); }
  getAdminDashboard() { return this.get<any>('/admin/dashboard'); }

  // Attendance
  scanAttendance(payload: { qrToken: string; deviceInfo?: string; latitude?: number; longitude?: number }) {
    return this.post<any>('/attendance/scan', payload);
  }
  getTodayAttendance() { return this.get<any>('/attendance/today'); }
  getMyHistory(month?: number, year?: number) { return this.get<any[]>('/attendance/my-history', { month, year }); }
  getAllAttendance(filters?: any) { return this.get<any[]>('/attendance', filters); }
  correctAttendance(id: number, payload: any) { return this.put<any>(`/attendance/${id}/correction`, payload); }
  getAbsentEmployees(date?: string) { return this.get<any>('/hr/absent-employees', { date }); }

  // QR
  generateQr(payload: any) { return this.post<any>('/qr/generate', payload); }
  getActiveQr() { return this.get<any[]>('/qr/active'); }
  getAllQr() { return this.get<any[]>('/qr'); }
  activateQr(id: number) { return this.put<any>(`/qr/${id}/activate`, {}); }
  deactivateQr(id: number) { return this.put<any>(`/qr/${id}/deactivate`, {}); }

  // Employees & Profile
  getMyProfile() { return this.get<any>('/employees/me/profile'); }
  updateMyProfile(payload: any) { return this.put<any>('/employees/me/profile', payload); }
  getEmployees(filters?: any) { return this.get<any[]>('/employees', filters); }
  createEmployee(payload: any) { return this.post<any>('/employees', payload); }
  updateEmployee(id: number, payload: any) { return this.put<any>(`/employees/${id}`, payload); }
  deactivateEmployee(id: number) { return this.del<any>(`/employees/${id}`); }

  // Leaves
  applyLeave(payload: any) { return this.post<any>('/leaves/apply', payload); }
  getMyLeaves() { return this.get<any>('/leaves/my-leaves'); }
  getAllLeaves(status?: string) { return this.get<any[]>('/leaves', { status }); }
  approveLeave(id: number, remarks?: string) { return this.put<any>(`/leaves/${id}/approve`, { remarks }); }
  rejectLeave(id: number, remarks?: string) { return this.put<any>(`/leaves/${id}/reject`, { remarks }); }

  // Admin & Org
  getUsers() { return this.get<any[]>('/admin/users'); }
  createHr(payload: any) { return this.post<any>('/admin/create-hr', payload); }
  updateUserRole(id: number, roleId: number) { return this.put<any>(`/admin/users/${id}/role`, { roleId }); }
  getRoles() { return this.get<any[]>('/roles'); }
  getDepartments() { return this.get<any[]>('/departments'); }
  createDepartment(payload: any) { return this.post<any>('/departments', payload); }
  deleteDepartment(id: number) { return this.del<any>(`/departments/${id}`); }
  getShifts() { return this.get<any[]>('/shifts'); }
  createShift(payload: any) { return this.post<any>('/shifts', payload); }
  getHolidays() { return this.get<any[]>('/holidays'); }
  createHoliday(payload: any) { return this.post<any>('/holidays', payload); }
  getSettings() { return this.get<any[]>('/settings'); }
  updateSettings(settings: any[]) { return this.put<any>('/settings', { settings }); }
  getAuditLogs(page = 1, limit = 50) { return this.get<any>('/admin/audit-logs', { page, limit }); }

  // Reports
  getMonthlyReport(month: number, year: number, departmentId?: number) {
    return this.get<any>('/reports/monthly', { month, year, departmentId });
  }
  exportExcel(month: number, year: number): Observable<Blob> {
    return this.http.get(`${this.base}/reports/export/excel?month=${month}&year=${year}`, {
      responseType: 'blob',
    });
  }
  exportPdf(month: number, year: number): Observable<Blob> {
    return this.http.get(`${this.base}/reports/export/pdf?month=${month}&year=${year}`, {
      responseType: 'blob',
    });
  }
}
