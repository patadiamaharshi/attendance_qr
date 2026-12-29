import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-employee-leaves',
  template: `
    <div class="row g-3">
      <div class="col-12 col-lg-5">
        <div class="sa-card">
          <h5 class="fw-bold mb-3">Apply for Leave</h5>
          <form [formGroup]="form" (ngSubmit)="submit()">
            <mat-form-field appearance="outline" class="w-100 mb-2">
              <mat-label>Leave Type</mat-label>
              <mat-select formControlName="leaveType">
                <mat-option value="CASUAL">Casual</mat-option>
                <mat-option value="SICK">Sick</mat-option>
                <mat-option value="EARNED">Earned</mat-option>
                <mat-option value="UNPAID">Unpaid</mat-option>
              </mat-select>
            </mat-form-field>
            <div class="row g-2">
              <div class="col-6">
                <mat-form-field appearance="outline" class="w-100">
                  <mat-label>Start Date</mat-label>
                  <input matInput type="date" formControlName="startDate">
                </mat-form-field>
              </div>
              <div class="col-6">
                <mat-form-field appearance="outline" class="w-100">
                  <mat-label>End Date</mat-label>
                  <input matInput type="date" formControlName="endDate">
                </mat-form-field>
              </div>
            </div>
            <mat-form-field appearance="outline" class="w-100 mb-2">
              <mat-label>Reason</mat-label>
              <textarea matInput rows="3" formControlName="reason"></textarea>
            </mat-form-field>
            <button mat-raised-button color="primary" class="w-100" [disabled]="form.invalid">Submit Request</button>
          </form>
        </div>
      </div>

      <div class="col-12 col-lg-7">
        <div class="sa-card">
          <div class="d-flex justify-content-between align-items-center mb-3 flex-wrap gap-2">
            <h5 class="fw-bold mb-0">My Leave History</h5>
            <div class="small text-muted" *ngIf="balance">
              Earned: <b>{{ balance.annual }}</b> · Sick: <b>{{ balance.sick }}</b> · Casual: <b>{{ balance.casual }}</b>
            </div>
          </div>
          <div class="table-responsive">
            <table class="table table-sm align-middle">
              <thead>
                <tr><th>Type</th><th>Dates</th><th>Reason</th><th>Status</th></tr>
              </thead>
              <tbody>
                <tr *ngFor="let l of leaves">
                  <td>{{ l.leaveType }}</td>
                  <td>{{ l.startDate }} → {{ l.endDate }}</td>
                  <td>{{ l.reason }}</td>
                  <td><span class="status-badge" [ngClass]="'status-' + l.status">{{ l.status }}</span></td>
                </tr>
                <tr *ngIf="leaves.length === 0">
                  <td colspan="4" class="text-center text-muted py-3">No leave requests yet.</td>
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class EmployeeLeavesComponent implements OnInit {
  form: FormGroup;
  leaves: any[] = [];
  balance: any;

  constructor(private fb: FormBuilder, private api: ApiService, private snack: MatSnackBar) {
    this.form = this.fb.group({
      leaveType: ['CASUAL', Validators.required],
      startDate: ['', Validators.required],
      endDate: ['', Validators.required],
      reason: ['', [Validators.required, Validators.minLength(5)]],
    });
  }

  ngOnInit(): void {
    this.load();
  }

  load(): void {
    this.api.getMyLeaves().subscribe((res) => {
      this.leaves = res.leaves;
      this.balance = res.balance;
    });
  }

  submit(): void {
    if (this.form.invalid) return;
    this.api.applyLeave(this.form.value).subscribe({
      next: () => {
        this.snack.open('Leave application submitted', 'Close', { duration: 3000 });
        this.form.reset({ leaveType: 'CASUAL' });
        this.load();
      },
      error: (err) => this.snack.open(err.error?.message || 'Error applying leave', 'Close', { duration: 4000 }),
    });
  }
}
