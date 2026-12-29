import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-hr-employees',
  template: `
    <div class="sa-card mb-3">
      <div class="d-flex justify-content-between align-items-center mb-3">
        <h5 class="fw-bold mb-0">Employee Management</h5>
        <button mat-raised-button color="primary" (click)="showForm = !showForm">
          <mat-icon>person_add</mat-icon> {{ showForm ? 'Close Form' : 'Add Employee' }}
        </button>
      </div>

      <form *ngIf="showForm" [formGroup]="form" (ngSubmit)="create()" class="row g-2 p-3 bg-light rounded mb-3">
        <div class="col-md-3"><input class="form-control" formControlName="employeeId" placeholder="Employee ID (EMP1005)"></div>
        <div class="col-md-3"><input class="form-control" formControlName="email" placeholder="Email"></div>
        <div class="col-md-3"><input class="form-control" formControlName="password" type="password" placeholder="Password"></div>
        <div class="col-md-3"><input class="form-control" formControlName="joiningDate" type="date"></div>
        <div class="col-md-3"><input class="form-control" formControlName="firstName" placeholder="First Name"></div>
        <div class="col-md-3"><input class="form-control" formControlName="lastName" placeholder="Last Name"></div>
        <div class="col-md-3"><input class="form-control" formControlName="designation" placeholder="Designation"></div>
        <div class="col-md-3">
          <select class="form-select" formControlName="departmentId">
            <option [ngValue]="null">Select Department</option>
            <option *ngFor="let d of departments" [ngValue]="d.id">{{ d.departmentName }}</option>
          </select>
        </div>
        <div class="col-12">
          <button mat-raised-button color="primary" [disabled]="form.invalid">Create Employee</button>
        </div>
      </form>

      <div class="table-responsive">
        <table class="table table-hover align-middle">
          <thead class="table-light">
            <tr><th>ID</th><th>Name</th><th>Email</th><th>Department</th><th>Shift</th><th>Status</th><th>Action</th></tr>
          </thead>
          <tbody>
            <tr *ngFor="let e of employees">
              <td><strong>{{ e.user?.employeeId }}</strong></td>
              <td>{{ e.firstName }} {{ e.lastName }}</td>
              <td>{{ e.user?.email }}</td>
              <td>{{ e.department?.departmentName || '-' }}</td>
              <td>{{ e.shift?.shiftName || '-' }}</td>
              <td><span class="status-badge" [ngClass]="'status-' + e.employeeStatus">{{ e.employeeStatus }}</span></td>
              <td>
                <button mat-button color="warn" *ngIf="e.employeeStatus === 'ACTIVE'" (click)="deactivate(e.id)">Deactivate</button>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  `,
})
export class HrEmployeesComponent implements OnInit {
  employees: any[] = [];
  departments: any[] = [];
  showForm = false;
  form: FormGroup;

  constructor(private api: ApiService, private fb: FormBuilder, private snack: MatSnackBar) {
    this.form = this.fb.group({
      employeeId: ['', Validators.required],
      email: ['', [Validators.required, Validators.email]],
      password: ['Password@123', [Validators.required, Validators.minLength(6)]],
      firstName: ['', Validators.required],
      lastName: ['', Validators.required],
      designation: [''],
      departmentId: [null],
      joiningDate: [new Date().toISOString().slice(0, 10), Validators.required],
    });
  }

  ngOnInit(): void {
    this.load();
    this.api.getDepartments().subscribe((d) => (this.departments = d));
  }

  load(): void {
    this.api.getEmployees().subscribe((res) => (this.employees = res));
  }

  create(): void {
    if (this.form.invalid) return;
    this.api.createEmployee(this.form.value).subscribe({
      next: () => {
        this.snack.open('Employee created successfully', 'Close', { duration: 3000 });
        this.showForm = false;
        this.load();
      },
      error: (err) => this.snack.open(err.error?.message || 'Creation failed', 'Close', { duration: 4000 }),
    });
  }

  deactivate(id: number): void {
    if (!confirm('Deactivate this employee account?')) return;
    this.api.deactivateEmployee(id).subscribe(() => {
      this.snack.open('Employee deactivated', 'Close', { duration: 3000 });
      this.load();
    });
  }
}
