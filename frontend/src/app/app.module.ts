import { NgModule } from '@angular/core';
import { BrowserModule } from '@angular/platform-browser';
import { BrowserAnimationsModule } from '@angular/platform-browser/animations';
import { HttpClientModule, HTTP_INTERCEPTORS } from '@angular/common/http';
import { FormsModule, ReactiveFormsModule } from '@angular/forms';
import { ServiceWorkerModule } from '@angular/service-worker';
import { LayoutModule } from '@angular/cdk/layout';

import { MatToolbarModule } from '@angular/material/toolbar';
import { MatSidenavModule } from '@angular/material/sidenav';
import { MatListModule } from '@angular/material/list';
import { MatIconModule } from '@angular/material/icon';
import { MatButtonModule } from '@angular/material/button';
import { MatMenuModule } from '@angular/material/menu';
import { MatDividerModule } from '@angular/material/divider';
import { MatFormFieldModule } from '@angular/material/form-field';
import { MatInputModule } from '@angular/material/input';
import { MatSelectModule } from '@angular/material/select';
import { MatSnackBarModule } from '@angular/material/snack-bar';

import { environment } from '../environments/environment';
import { AppRoutingModule } from './app-routing.module';
import { AppComponent } from './app.component';
import { AuthInterceptor } from './interceptors/auth.interceptor';
import { ShellComponent } from './layouts/shell.component';
import { LoginComponent } from './auth/login.component';
import { EmployeeDashboardComponent } from './employee/employee-dashboard.component';
import { QrScannerComponent } from './employee/qr-scanner.component';
import { AttendanceHistoryComponent } from './employee/attendance-history.component';
import { EmployeeLeavesComponent } from './employee/leaves.component';
import { EmployeeProfileComponent } from './employee/profile.component';
import { HrDashboardComponent } from './hr/hr-dashboard.component';
import { HrEmployeesComponent } from './hr/employees.component';
import { HrAttendanceComponent } from './hr/attendance-management.component';
import { HrAbsentComponent } from './hr/absent-employees.component';
import { HrLeavesComponent } from './hr/leave-approvals.component';
import { HrReportsComponent } from './hr/reports.component';
import { AdminDashboardComponent } from './admin/admin-dashboard.component';
import { QrManagementComponent } from './admin/qr-management.component';
import { AdminUsersComponent } from './admin/users-management.component';
import { AdminOrgSettingsComponent } from './admin/org-settings.component';
import { AdminAuditLogsComponent } from './admin/audit-logs.component';

@NgModule({
  declarations: [
    AppComponent,
    ShellComponent,
    LoginComponent,
    EmployeeDashboardComponent,
    QrScannerComponent,
    AttendanceHistoryComponent,
    EmployeeLeavesComponent,
    EmployeeProfileComponent,
    HrDashboardComponent,
    HrEmployeesComponent,
    HrAttendanceComponent,
    HrAbsentComponent,
    HrLeavesComponent,
    HrReportsComponent,
    AdminDashboardComponent,
    QrManagementComponent,
    AdminUsersComponent,
    AdminOrgSettingsComponent,
    AdminAuditLogsComponent,
  ],
  imports: [
    BrowserModule,
    BrowserAnimationsModule,
    HttpClientModule,
    FormsModule,
    ReactiveFormsModule,
    LayoutModule,
    AppRoutingModule,
    MatToolbarModule,
    MatSidenavModule,
    MatListModule,
    MatIconModule,
    MatButtonModule,
    MatMenuModule,
    MatDividerModule,
    MatFormFieldModule,
    MatInputModule,
    MatSelectModule,
    MatSnackBarModule,
    ServiceWorkerModule.register('ngsw-worker.js', {
      enabled: environment.production,
      registrationStrategy: 'registerWhenStable:30000',
    }),
  ],
  providers: [
    {
      provide: HTTP_INTERCEPTORS,
      useClass: AuthInterceptor,
      multi: true,
    },
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
