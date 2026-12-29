import { Component, OnInit } from '@angular/core';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-hr-reports',
  template: `
    <div class="sa-card">
      <div class="d-flex justify-content-between align-items-center flex-wrap gap-2 mb-3">
        <h5 class="fw-bold mb-0">Monthly Attendance Reports</h5>
        <div class="d-flex gap-2 align-items-center flex-wrap">
          <input type="number" class="form-control form-control-sm" style="width:70px" [(ngModel)]="month" min="1" max="12">
          <input type="number" class="form-control form-control-sm" style="width:90px" [(ngModel)]="year">
          <button mat-stroked-button color="primary" (click)="load()">Load</button>
          <button mat-raised-button color="primary" (click)="downloadExcel()">Export Excel</button>
          <button mat-raised-button color="accent" (click)="downloadPdf()">Export PDF</button>
        </div>
      </div>

      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead class="table-light">
            <tr><th>Emp ID</th><th>Name</th><th>Dept</th><th>Present</th><th>Late</th><th>Half Days</th><th>Total Hours</th><th>Overtime (m)</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let row of summary">
              <td>{{ row.employeeId }}</td>
              <td>{{ row.name }}</td>
              <td>{{ row.department }}</td>
              <td>{{ row.presentDays }}</td>
              <td>{{ row.lateDays }}</td>
              <td>{{ row.halfDays }}</td>
              <td>{{ row.totalWorkingHours }}h</td>
              <td>{{ row.totalOvertimeMinutes }}</td>
            </tr>
            <tr *ngIf="summary.length === 0">
              <td colspan="8" class="text-center text-muted py-4">No data for this month.</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class HrReportsComponent implements OnInit {
  month = new Date().getMonth() + 1;
  year = new Date().getFullYear();
  summary: any[] = [];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.getMonthlyReport(this.month, this.year).subscribe((res) => (this.summary = res.summary || []));
  }

  downloadExcel(): void {
    this.api.exportExcel(this.month, this.year).subscribe((blob) => {
      this.saveFile(blob, `attendance_${this.year}_${this.month}.xlsx`);
    });
  }

  downloadPdf(): void {
    this.api.exportPdf(this.month, this.year).subscribe((blob) => {
      this.saveFile(blob, `attendance_${this.year}_${this.month}.pdf`);
    });
  }

  private saveFile(blob: Blob, filename: string): void {
    const url = window.URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    window.URL.revokeObjectURL(url);
  }
}
