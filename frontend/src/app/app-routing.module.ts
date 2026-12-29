import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AuthGuard } from './guards/auth.guard';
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

const routes: Routes = [
  { path: 'auth/login', component: LoginComponent },
  {
    path: 'employee',
    component: ShellComponent,
    canActivate: [AuthGuard],
    data: { roles: ['EMPLOYEE'] },
    children: [
      { path: 'dashboard', component: EmployeeDashboardComponent },
      { path: 'scan', component: QrScannerComponent },
      { path: 'history', component: AttendanceHistoryComponent },
      { path: 'leaves', component: EmployeeLeavesComponent },
      { path: 'profile', component: EmployeeProfileComponent },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  {
    path: 'hr',
    component: ShellComponent,
    canActivate: [AuthGuard],
    data: { roles: ['HR', 'ADMIN'] },
    children: [
      { path: 'dashboard', component: HrDashboardComponent },
      { path: 'employees', component: HrEmployeesComponent },
      { path: 'attendance', component: HrAttendanceComponent },
      { path: 'absent', component: HrAbsentComponent },
      { path: 'leaves', component: HrLeavesComponent },
      { path: 'reports', component: HrReportsComponent },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  {
    path: 'admin',
    component: ShellComponent,
    canActivate: [AuthGuard],
    data: { roles: ['ADMIN'] },
    children: [
      { path: 'dashboard', component: AdminDashboardComponent },
      { path: 'qr-management', component: QrManagementComponent },
      { path: 'users', component: AdminUsersComponent },
      { path: 'settings', component: AdminOrgSettingsComponent },
      { path: 'audit-logs', component: AdminAuditLogsComponent },
      { path: '', redirectTo: 'dashboard', pathMatch: 'full' },
    ],
  },
  { path: '', redirectTo: 'auth/login', pathMatch: 'full' },
  { path: '**', redirectTo: 'auth/login' },
];

@NgModule({
  imports: [RouterModule.forRoot(routes)],
  exports: [RouterModule],
})
export class AppRoutingModule {}
