import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-admin-users',
  template: `
    <div class="sa-card mb-3">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h5 class="fw-bold mb-0">Users & Role Management</h5>
        <button mat-raised-button color="primary" (click)="showHrForm = !showHrForm">
          {{ showHrForm ? 'Close' : 'Create HR Account' }}
        </button>
      </div>

      <form *ngIf="showHrForm" [formGroup]="hrForm" (ngSubmit)="createHr()" class="row g-2 p-3 bg-light rounded mb-3">
        <div class="col-md-3"><input class="form-control" formControlName="employeeId" placeholder="HR002"></div>
        <div class="col-md-3"><input class="form-control" formControlName="email" placeholder="hr2@smartattend.com"></div>
        <div class="col-md-3"><input class="form-control" formControlName="firstName" placeholder="First Name"></div>
        <div class="col-md-3"><input class="form-control" formControlName="lastName" placeholder="Last Name"></div>
        <div class="col-md-3"><input class="form-control" formControlName="password" type="password" placeholder="Password"></div>
        <div class="col-md-3"><input class="form-control" formControlName="joiningDate" type="date"></div>
        <div class="col-md-6">
          <button mat-raised-button color="primary" [disabled]="hrForm.invalid">Create HR User</button>
        </div>
      </form>

      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead class="table-light"><tr><th>Emp ID</th><th>Email</th><th>Name</th><th>Role</th><th>Status</th></tr></thead>
          <tbody>
            <tr *ngFor="let u of users">
              <td><strong>{{ u.employeeId }}</strong></td>
              <td>{{ u.email }}</td>
              <td>{{ u.employee?.firstName || '' }} {{ u.employee?.lastName || '' }}</td>
              <td>
                <select class="form-select form-select-sm" style="width:140px" [ngModel]="u.roleId" (ngModelChange)="changeRole(u.id, $event)">
                  <option *ngFor="let r of roles" [ngValue]="r.id">{{ r.name }}</option>
                </select>
              </td>
              <td><span class="status-badge" [ngClass]="u.isActive ? 'status-ACTIVE' : 'status-INACTIVE'">{{ u.isActive ? 'ACTIVE' : 'INACTIVE' }}</span></td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class AdminUsersComponent implements OnInit {
  users: any[] = [];
  roles: any[] = [];
  showHrForm = false;
  hrForm: FormGroup;

  constructor(private api: ApiService, private fb: FormBuilder, private snack: MatSnackBar) {
    this.hrForm = this.fb.group({
      employeeId: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['Password@123', [Validators.required, Validators.minLength(6)]],
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      designation: ['HR Executive'],
      joiningDate: [new Date().toISOString().slice(0, 10), Validators.required],
    });
  }

  ngOnInit(): void {
    this.api.getRoles().subscribe((r) => (this.roles = r));
    this.load();
  }

  load(): void {
    this.api.getUsers().subscribe((u) => (this.users = u));
  }

  createHr(): void {
    this.api.createHr(this.hrForm.value).subscribe({
      next: () => {
        this.snack.open('HR account created', 'Close', { duration: 3000 });
        this.showHrForm = false;
        this.load();
      },
      error: (err) => this.snack.open(err.error?.message || 'Failed', 'Close', { duration: 4000 }),
    });
  }

  changeRole(userId: number, roleId: number): void {
    this.api.updateUserRole(userId, roleId).subscribe(() => {
      this.snack.open('Role updated', 'Close', { duration: 3000 });
    });
  }
}
