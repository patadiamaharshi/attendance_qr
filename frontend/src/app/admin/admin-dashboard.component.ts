import { Component, OnInit } from '@angular/core';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-admin-dashboard',
  template: `
    <h4 class="fw-bold mb-3">Admin Dashboard</h4>
    <div class="row g-3 mb-4" *ngIf="data">
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card">
          <div class="text-muted small">Total Employees</div>
          <div class="sa-kpi-value">{{ data.totalEmployees }}</div>
          <small class="text-muted">HR Accounts: {{ data.totalHrUsers }}</small>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card" style="border-left-color:#16a34a;">
          <div class="text-muted small">Today's Attendance</div>
          <div class="sa-kpi-value">{{ data.presentToday }} / {{ data.totalEmployees }}</div>
          <small class="text-muted">{{ data.monthlyAttendancePercentage }}% rate</small>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card" style="border-left-color:#0284c7;">
          <div class="text-muted small">Active QR Codes</div>
          <div class="sa-kpi-value">{{ data.activeQrCodes }}</div>
          <a routerLink="/admin/qr-management" class="small">Manage QR →</a>
        </div>
      </div>
      <div class="col-6 col-lg-3">
        <div class="sa-kpi-card" style="border-left-color:#d97706;">
          <div class="text-muted small">Pending Leaves</div>
          <div class="sa-kpi-value">{{ data.pendingLeaves }}</div>
          <small class="text-muted">Late today: {{ data.lateArrivals }}</small>
        </div>
      </div>
    </div>

    <div class="sa-card" *ngIf="data">
      <h6 class="fw-bold mb-3">Recent System Activities</h6>
      <div class="table-responsive">
        <table class="table table-sm align-middle">
          <thead><tr><th>Time</th><th>Actor</th><th>Action</th><th>Description</th></tr></thead>
          <tbody>
            <tr *ngFor="let a of data.recentActivities">
              <td class="text-muted small">{{ a.createdAt | date:'short' }}</td>
              <td><span class="badge bg-light text-dark">{{ a.actor }}</span></td>
              <td><code>{{ a.action }}</code></td>
              <td>{{ a.description }}</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class AdminDashboardComponent implements OnInit {
  data: any;

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.api.getAdminDashboard().subscribe((res) => (this.data = res));
  }
}
