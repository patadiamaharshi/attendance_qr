import { Component, OnInit } from '@angular/core';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-employee-dashboard',
  template: `
    <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
      <h4 class="fw-bold mb-0">My Attendance Dashboard</h4>
      <span class="text-muted small" *ngIf="data?.shift">
        Shift: {{ data.shift.shiftName }} ({{ data.shift.startTime }} - {{ data.shift.endTime }})
      </span>
    </div>

    <!-- Mobile-first big Scan button -->
    <div class="mb-4">
      <a routerLink="/employee/scan" mat-raised-button color="primary" class="scan-btn-mobile d-flex align-items-center justify-content-center gap-2">
        <mat-icon>qr_code_scanner</mat-icon>
        <span>Scan Company QR Code</span>
      </a>
    </div>

    <div class="row g-3 mb-4" *ngIf="data">
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card">
          <div class="text-muted small">Today's Status</div>
          <div class="sa-kpi-value fs-5">
            <span class="status-badge" [ngClass]="'status-' + (data.todayRecord?.attendanceStatus || 'ABSENT')">
              {{ data.todayRecord?.attendanceStatus || 'NOT MARKED' }}
            </span>
          </div>
          <small class="text-muted" *ngIf="data.todayRecord?.checkInTime">
            In: {{ data.todayRecord.checkInTime | date:'shortTime' }}
          </small>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card" style="border-left-color:#16a34a;">
          <div class="text-muted small">Monthly Present</div>
          <div class="sa-kpi-value">{{ data.monthlySummary?.presentDays || 0 }}</div>
          <small class="text-muted">{{ data.monthlySummary?.attendancePercentage || 0 }}% attendance</small>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card" style="border-left-color:#d97706;">
          <div class="text-muted small">Late Arrivals</div>
          <div class="sa-kpi-value">{{ data.monthlySummary?.lateDays || 0 }}</div>
          <small class="text-muted">Absent: {{ data.monthlySummary?.absentDays || 0 }}</small>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card" style="border-left-color:#0284c7;">
          <div class="text-muted small">Total Hours (Month)</div>
          <div class="sa-kpi-value">{{ data.monthlySummary?.totalHours || 0 }}h</div>
          <small class="text-muted">Today: {{ data.todayRecord?.totalWorkingHours || 0 }}h</small>
        </div>
      </div>
    </div>

    <div class="sa-card" *ngIf="data">
      <h6 class="fw-bold mb-3">Leave Balance</h6>
      <div class="row text-center g-2">
        <div class="col-4">
          <div class="p-3 bg-light rounded">
            <div class="fs-4 fw-bold text-primary">{{ data.leaveBalance?.annual }}</div>
            <div class="small text-muted">Earned</div>
          </div>
        </div>
        <div class="col-4">
          <div class="p-3 bg-light rounded">
            <div class="fs-4 fw-bold text-success">{{ data.leaveBalance?.sick }}</div>
            <div class="small text-muted">Sick</div>
          </div>
        </div>
        <div class="col-4">
          <div class="p-3 bg-light rounded">
            <div class="fs-4 fw-bold text-warning">{{ data.leaveBalance?.casual }}</div>
            <div class="small text-muted">Casual</div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class EmployeeDashboardComponent implements OnInit {
  data: any;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getEmployeeDashboard().subscribe((res) => (this.data = res));
  }
}
