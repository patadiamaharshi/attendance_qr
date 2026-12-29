import { Component, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-hr-attendance',
  template: `
    <div class="sa-card">
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h5 class="fw-bold mb-0">Attendance Management</h5>
        <div class="d-flex gap-2">
          <input type="date" class="form-control form-control-sm" [(ngModel)]="date" (change)="load()">
          <select class="form-select form-select-sm" [(ngModel)]="departmentId" (change)="load()">
            <option value="">All Departments</option>
            <option *ngFor="let d of departments" [value]="d.id">{{ d.departmentName }}</option>
          </select>
        </div>
      </div>

      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead class="table-light">
            <tr><th>Date</th><th>Emp ID</th><th>Name</th><th>Dept</th><th>In</th><th>Out</th><th>Hours</th><th>Status</th><th>Correct</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of records">
              <td>{{ r.attendanceDate }}</td>
              <td>{{ r.employee?.user?.employeeId }}</td>
              <td>{{ r.employee?.firstName }} {{ r.employee?.lastName }}</td>
              <td>{{ r.employee?.department?.departmentName || '-' }}</td>
              <td>{{ r.checkInTime ? (r.checkInTime | date:'shortTime') : '-' }}</td>
              <td>{{ r.checkOutTime ? (r.checkOutTime | date:'shortTime') : '-' }}</td>
              <td>{{ r.totalWorkingHours }}h</td>
              <td><span class="status-badge" [ngClass]="'status-' + r.attendanceStatus">{{ r.attendanceStatus }}</span></td>
              <td>
                <button mat-button color="primary" (click)="openCorrect(r)">Correct</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class HrAttendanceComponent implements OnInit {
  date = new Date().toISOString().slice(0, 10);
  departmentId = '';
  departments: any[] = [];
  records: any[] = [];

  constructor(private api: ApiService, private snack: MatSnackBar) {}

  ngOnInit(): void {
    this.api.getDepartments().subscribe((d) => (this.departments = d));
    this.load();
  }

  load(): void {
    this.api.getAllAttendance({ date: this.date, departmentId: this.departmentId || undefined }).subscribe((r) => (this.records = r));
  }

  openCorrect(record: any): void {
    const reason = prompt(`Mandatory correction reason for ${record.employee?.user?.employeeId} (${record.attendanceDate}):`);
    if (!reason || reason.trim().length < 5) return;
    const status = prompt('New status (PRESENT / LATE / HALF_DAY / ABSENT):', record.attendanceStatus) || record.attendanceStatus;
    this.api.correctAttendance(record.id, { attendanceStatus: status, reason }).subscribe({
      next: () => {
        this.snack.open('Attendance corrected & audited', 'Close', { duration: 3000 });
        this.load();
      },
      error: (err) => this.snack.open(err.error?.message || 'Correction failed', 'Close', { duration: 4000 }),
    });
  }
}
