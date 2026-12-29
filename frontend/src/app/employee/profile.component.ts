import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup } from '@angular/forms';
import { MatSnackBar } from '@angular/material/snack-bar';
import { ApiService } from '../services/api.service';

@Component({
  selector: 'app-employee-profile',
  template: `
    <div class="row justify-content-center">
      <div class="col-12 col-md-8 col-lg-6">
        <div class="sa-card" *ngIf="profile">
          <h5 class="fw-bold mb-1">My Profile</h5>
          <p class="text-muted small mb-3">{{ profile.user?.employeeId }} · {{ profile.designation }} · {{ profile.department?.departmentName }}</p>

          <form [formGroup]="form" (ngSubmit)="save()">
            <mat-form-field appearance="outline" class="w-100 mb-2">
              <mat-label>First Name</mat-label>
              <input matInput formControlName="firstName">
            </mat-form-field>
            <mat-form-field appearance="outline" class="w-100 mb-2">
              <mat-label>Last Name</mat-label>
              <input matInput formControlName="lastName">
            </mat-form-field>
            <mat-form-field appearance="outline" class="w-100 mb-3">
              <mat-label>Phone</mat-label>
              <input matInput formControlName="phone">
            </mat-form-field>
            <button mat-raised-button color="primary" class="w-100">Update Profile</button>
          </form>
        </div>
      </div>
    </div>
  `,
})
export class EmployeeProfileComponent implements OnInit {
  profile: any;
  form: FormGroup;

  constructor(private api: ApiService, private fb: FormBuilder, private snack: MatSnackBar) {
    this.form = this.fb.group({ firstName: [''], lastName: [''], phone: [''] });
  }

  ngOnInit(): void {
    this.api.getMyProfile().subscribe((res) => {
      this.profile = res;
      this.form.patchValue({
        firstName: res.firstName,
        lastName: res.lastName,
        phone: res.phone,
      });
    });
  }

  save(): void {
    this.api.updateMyProfile(this.form.value).subscribe({
      next: () => this.snack.open('Profile updated successfully', 'Close', { duration: 3000 }),
      error: (err) => this.snack.open(err.error?.message || 'Update failed', 'Close', { duration: 4000 }),
    });
  }
}
