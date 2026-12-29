import { Component } from '@angular/core';
import { FormBuilder, FormGroup, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { MatSnackBar } from '@angular/material/snack-bar';
import { AuthService } from '../services/auth.service';

@Component({
  selector: 'app-login',
  template: `
    <div class="min-vh-100 d-flex align-items-center justify-content-center p-3" style="background: linear-gradient(135deg,#3f51b5 0%,#1e3a8a 100%);">
      <div class="sa-card w-100" style="max-width: 420px;">
        <div class="text-center mb-4">
          <mat-icon color="primary" style="font-size:44px;width:44px;height:44px;">qr_code_scanner</mat-icon>
          <h2 class="fw-bold mt-2 mb-0">SmartAttend</h2>
          <p class="text-muted small mb-0">QR-Based Employee Attendance System</p>
        </div>

        <form *ngIf="mode === 'login'" [formGroup]="loginForm" (ngSubmit)="onLogin()">
          <mat-form-field appearance="outline" class="w-100 mb-2">
            <mat-label>Employee ID or Email</mat-label>
            <input matInput formControlName="employeeId" placeholder="EMP1001" required>
            <mat-icon matSuffix>badge</mat-icon>
          </mat-form-field>

          <mat-form-field appearance="outline" class="w-100 mb-3">
            <mat-label>Password</mat-label>
            <input matInput [type]="hide ? 'password' : 'text'" formControlName="password" required>
            <button type="button" mat-icon-button matSuffix (click)="hide = !hide">
              <mat-icon>{{ hide ? 'visibility_off' : 'visibility' }}</mat-icon>
            </button>
          </mat-form-field>

          <button mat-raised-button color="primary" class="w-100 py-2" [disabled]="loading || loginForm.invalid">
            {{ loading ? 'Signing in...' : 'Sign In' }}
          </button>

          <div class="text-center mt-3">
            <a href="javascript:void(0)" class="small text-decoration-none" (click)="mode = 'forgot'">Forgot password?</a>
          </div>
          <div class="mt-3 p-2 bg-light rounded small text-muted">
            <strong>Demo accounts</strong> (password: <code>Password@123</code>):<br>
            Admin: <code>ADM001</code> · HR: <code>HR001</code> · Employee: <code>EMP1001</code>
          </div>
        </form>

        <form *ngIf="mode === 'forgot'" [formGroup]="forgotForm" (ngSubmit)="onForgot()">
          <h5 class="mb-3">Reset Password</h5>
          <mat-form-field appearance="outline" class="w-100 mb-3">
            <mat-label>Registered Email</mat-label>
            <input matInput formControlName="email" type="email" required>
          </mat-form-field>
          <button mat-raised-button color="primary" class="w-100 mb-2" [disabled]="forgotForm.invalid">
            Send Reset Token
          </button>
          <button type="button" mat-button class="w-100" (click)="mode = 'login'">Back to Login</button>
        </form>
      </div>
    </div>
  `,
})
export class LoginComponent {
  mode: 'login' | 'forgot' = 'login';
  hide = true;
  loading = false;
  loginForm: FormGroup;
  forgotForm: FormGroup;

  constructor(
    private fb: FormBuilder,
    private auth: AuthService,
    private router: Router,
    private snack: MatSnackBar,
  ) {
    this.loginForm = this.fb.group({
      employeeId: ['', Validators.required],
      password: ['', [Validators.required, Validators.minLength(6)]],
    });
    this.forgotForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
    });
  }

  onLogin(): void {
    if (this.loginForm.invalid) return;
    this.loading = true;
    const { employeeId, password } = this.loginForm.value;
    this.auth.login(employeeId, password).subscribe({
      next: () => {
        this.loading = false;
        this.router.navigate([this.auth.getHomeRoute()]);
      },
      error: (err) => {
        this.loading = false;
        this.snack.open(err.error?.message || 'Login failed', 'Close', { duration: 4000 });
      },
    });
  }

  onForgot(): void {
    if (this.forgotForm.invalid) return;
    this.auth.forgotPassword(this.forgotForm.value.email).subscribe({
      next: (res) => {
        this.snack.open(res.data?.message || 'Check your email for reset instructions', 'Close', { duration: 5000 });
        this.mode = 'login';
      },
      error: (err) => this.snack.open(err.error?.message || 'Request failed', 'Close', { duration: 4000 }),
    });
  }
}
