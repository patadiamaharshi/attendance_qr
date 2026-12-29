import { Component } from '@angular/core';
import { BreakpointObserver, Breakpoints } from '@angular/cdk/layout';
import { Observable } from 'rxjs';
import { map, shareReplay } from 'rxjs/operators';
import { AuthService } from '../services/auth.service';
import { AuthUser } from '../models';

interface NavItem {
  label: string;
  icon: string;
  route: string;
}

@Component({
  selector: 'app-shell',
  template: `
    <mat-sidenav-container class="sidenav-container">
      <mat-sidenav
        #drawer
        class="sidenav"
        [mode]="(isHandset$ | async) ? 'over' : 'side'"
        [opened]="(isHandset$ | async) === false"
      >
        <div class="brand p-3 d-flex align-items-center gap-2">
          <mat-icon color="primary">qr_code_scanner</mat-icon>
          <div>
            <div class="fw-bold fs-6">SmartAttend</div>
            <small class="text-muted">{{ user?.role }} Portal</small>
          </div>
        </div>
        <mat-divider></mat-divider>
        <mat-nav-list>
          <a
            mat-list-item
            *ngFor="let item of navItems"
            [routerLink]="item.route"
            routerLinkActive="active-link"
            (click)="isHandset && drawer.close()"
          >
            <mat-icon matListIcon>{{ item.icon }}</mat-icon>
            <span matLine>{{ item.label }}</span>
          </a>
        </mat-nav-list>
      </mat-sidenav>

      <mat-sidenav-content>
        <mat-toolbar color="primary" class="d-flex justify-content-between shadow-sm">
          <div class="d-flex align-items-center">
            <button mat-icon-button (click)="drawer.toggle()" *ngIf="isHandset$ | async">
              <mat-icon>menu</mat-icon>
            </button>
            <span class="ms-1">SmartAttend</span>
          </div>
          <div class="d-flex align-items-center gap-2">
            <span class="d-none d-md-inline small">
              {{ user?.employee?.firstName || user?.employeeId }} ({{ user?.role }})
            </span>
            <button mat-icon-button [matMenuTriggerFor]="profileMenu">
              <mat-icon>account_circle</mat-icon>
            </button>
            <mat-menu #profileMenu="matMenu">
              <button mat-menu-item disabled>
                <mat-icon>badge</mat-icon>
                <span>{{ user?.email }}</span>
              </button>
              <button mat-menu-item routerLink="/employee/profile" *ngIf="user?.role === 'EMPLOYEE'">
                <mat-icon>person</mat-icon>
                <span>My Profile</span>
              </button>
              <mat-divider></mat-divider>
              <button mat-menu-item (click)="logout()">
                <mat-icon>logout</mat-icon>
                <span>Logout</span>
              </button>
            </mat-menu>
          </div>
        </mat-toolbar>

        <main class="container-fluid p-3 p-md-4">
          <router-outlet></router-outlet>
        </main>
      </mat-sidenav-content>
    </mat-sidenav-container>
  `,
  styles: [`
    .sidenav-container { height: 100vh; }
    .sidenav { width: 250px; background: #ffffff; border-right: 1px solid #e5e7eb; }
    .active-link { background: rgba(63, 81, 181, 0.1) !important; color: #3f51b5 !important; font-weight: 500; }
  `],
})
export class ShellComponent {
  user: AuthUser | null;
  navItems: NavItem[] = [];
  isHandset = false;

  isHandset$: Observable<boolean> = this.breakpointObserver.observe(Breakpoints.Handset).pipe(
    map((result) => result.matches),
    shareReplay(),
  );

  constructor(private breakpointObserver: BreakpointObserver, private auth: AuthService) {
    this.user = this.auth.currentUser;
    this.navItems = this.buildNav(this.user?.role);
    this.isHandset$.subscribe((matches) => (this.isHandset = matches));
  }

  private buildNav(role?: string): NavItem[] {
    if (role === 'ADMIN') {
      return [
        { label: 'Admin Dashboard', icon: 'dashboard', route: '/admin/dashboard' },
        { label: 'QR Management', icon: 'qr_code_2', route: '/admin/qr-management' },
        { label: 'Users & Roles', icon: 'admin_panel_settings', route: '/admin/users' },
        { label: 'Org Settings', icon: 'business', route: '/admin/settings' },
        { label: 'Audit Logs', icon: 'history_edu', route: '/admin/audit-logs' },
        { label: 'HR Attendance', icon: 'fact_check', route: '/hr/attendance' },
        { label: 'Reports & Export', icon: 'assessment', route: '/hr/reports' },
      ];
    }
    if (role === 'HR') {
      return [
        { label: 'HR Dashboard', icon: 'dashboard', route: '/hr/dashboard' },
        { label: 'Employees', icon: 'groups', route: '/hr/employees' },
        { label: 'Attendance', icon: 'fact_check', route: '/hr/attendance' },
        { label: 'Absent Today', icon: 'person_off', route: '/hr/absent' },
        { label: 'Leave Approvals', icon: 'event_available', route: '/hr/leaves' },
        { label: 'Reports & Export', icon: 'assessment', route: '/hr/reports' },
      ];
    }
    return [
      { label: 'Dashboard', icon: 'dashboard', route: '/employee/dashboard' },
      { label: 'Scan Attendance', icon: 'qr_code_scanner', route: '/employee/scan' },
      { label: 'Attendance History', icon: 'calendar_month', route: '/employee/history' },
      { label: 'Leaves', icon: 'beach_access', route: '/employee/leaves' },
      { label: 'My Profile', icon: 'person', route: '/employee/profile' },
    ];
  }

  logout(): void {
    this.auth.logout();
  }
}
