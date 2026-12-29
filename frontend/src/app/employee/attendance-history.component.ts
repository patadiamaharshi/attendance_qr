import { Component, OnInit } from '@angular/core';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-attendance-history',
  template: `
    <div class="sa-card">
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h5 class="fw-bold mb-0">Attendance History</h5>
        <div class="d-flex gap-2">
          <select class="form-select form-select-sm" [(ngModel)]="month" (change)="load()">
            <option *ngFor="let m of months" [value]="m.v">{{ m.l }}</option>
          </select>
          <input type="number" class="form-control form-control-sm" style="width:90px" [(ngModel)]="year" (change)="load()">
        </div>
      </div>

      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead class="table-light">
            <tr>
              <th>Date</th>
              <th>Check In</th>
              <th>Check Out</th>
              <th>Hours</th>
              <th>Late (m)</th>
              <th>Overtime (m)</th>
              <th>Status</th>
            </tr>
          </thead>
          <tbody>
            <tr *ngFor="let r of records">
              <td>{{ r.attendanceDate }}</td>
              <td>{{ r.checkInTime ? (r.checkInTime | date:'shortTime') : '-' }}</td>
              <td>{{ r.checkOutTime ? (r.checkOutTime | date:'shortTime') : '-' }}</td>
              <td>{{ r.totalWorkingHours }}h</td>
              <td>{{ r.lateMinutes }}</td>
              <td>{{ r.overtimeMinutes }}</td>
              <td><span class="status-badge" [ngClass]="'status-' + r.attendanceStatus">{{ r.attendanceStatus }}</span></td>
            </tr>
            <tr *ngIf="records.length === 0">
              <td colspan="7" class="text-center text-muted py-4">No records found for this period.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class AttendanceHistoryComponent implements OnInit {
  month = new Date().getMonth() + 1;
  year = new Date().getFullYear();
  records: any[] = [];
  months = [
    { v: 1, l: 'Jan' }, { v: 2, l: 'Feb' }, { v: 3, l: 'Mar' }, { v: 4, l: 'Apr' },
    { v: 5, l: 'May' }, { v: 6, l: 'Jun' }, { v: 7, l: 'Jul' }, { v: 8, l: 'Aug' },
    { v: 9, l: 'Sep' }, { v: 10, l: 'Oct' }, { v: 11, l: 'Nov' }, { v: 12, l: 'Dec' },
  ];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.getMyHistory(this.month, this.year).subscribe((res) => (this.records = res));
  }
}
