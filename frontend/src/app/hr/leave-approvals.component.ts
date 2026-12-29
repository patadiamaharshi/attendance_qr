import { Component, OnInit } from '@angular/core';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-hr-leaves',
  template: `
    <div class="sa-card">
      <h5 class="fw-bold mb-3">Leave Approvals</h5>
      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead class="table-light">
            <tr><th>Employee</th><th>Type</th><th>Period</th><th>Reason</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let l of leaves">
              <td>{{ l.employee?.firstName }} {{ l.employee?.lastName }}<br><small class="text-muted">{{ l.employee?.user?.employeeId }}</small></td>
              <td>{{ l.leaveType }}</td>
              <td>{{ l.startDate }} → {{ l.endDate }}</td>
              <td>{{ l.reason }}</td>
              <td><span class="status-badge" [ngClass]="'status-' + l.status">{{ l.status }}</span></td>
              <td>
                <ng-container *ngIf="l.status === 'PENDING'">
                  <button mat-button color="primary" (click)="approve(l.id)">Approve</button>
                  <button mat-button color="warn" (click)="reject(l.id)">Reject</button>
                </ng-container>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class HrLeavesComponent implements OnInit {
  leaves: any[] = [];

  constructor(private api: ApiService, private snack: MatSnackBar) {}

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.getAllLeaves().subscribe((r) => (this.leaves = r));
  }

  approve(id: number): void {
    this.api.approveLeave(id, 'Approved').subscribe(() => {
      this.snack.open('Leave approved', 'Close', { duration: 3000 });
      this.load();
    });
  }

  reject(id: number): void {
    const remarks = prompt('Rejection remarks:') || 'Rejected';
    this.api.rejectLeave(id, remarks).subscribe(() => {
      this.snack.open('Leave rejected', 'Close', { duration: 3000 });
      this.load();
    });
  }
}
