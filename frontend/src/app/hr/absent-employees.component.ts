import { Component, OnInit } from '@angular/core';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-hr-absent',
  template: `
    <div class="sa-card">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h5 class="fw-bold mb-0">Absent Employees</h5>
        <input type="date" class="form-control form-control-sm" style="width:170px" [(ngModel)]="date" (change)="load()">
      </div>
      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead class="table-light"><tr><th>Emp ID</th><th>Name</th><th>Department</th><th>Email</th><th>Shift</th></tr></thead>
          <tbody>
            <tr *ngFor="let e of absent">
              <td>{{ e.user?.employeeId }}</td>
              <td>{{ e.firstName }} {{ e.lastName }}</td>
              <td>{{ e.department?.departmentName || '-' }}</td>
              <td>{{ e.user?.email }}</td>
              <td>{{ e.shift?.shiftName || '-' }}</td>
            </tr>
            <tr *ngIf="absent.length === 0">
              <td colspan="5" class="text-center text-success py-4">Everyone is marked present!</td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class HrAbsentComponent implements OnInit {
  date = new Date().toISOString().slice(0, 10);
  absent: any[] = [];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.getAbsentEmployees(this.date).subscribe((res) => (this.absent = res.absentEmployees || []));
  }
}
