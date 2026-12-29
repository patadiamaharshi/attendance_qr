import { Injectable } from '@angular/core';
import { CanActivate, ActivatedRouteSnapshot, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';
import { UserRole } from '../models';

@Injectable({ providedIn: 'root' })
export class AuthGuard implements CanActivate {
  constructor(private auth: AuthService, private router: Router) {}

  canActivate(route: ActivatedRouteSnapshot): boolean {
    if (!this.auth.isLoggedIn()) {
      this.router.navigate(['/auth/login']);
      return false;
    }
    const allowedRoles = route.data?.roles as UserRole[] | undefined;
    if (allowedRoles && allowedRoles.length > 0) {
      const userRole = this.auth.currentUser?.role;
      if (!userRole || !allowedRoles.includes(userRole)) {
        this.router.navigate([this.auth.getHomeRoute()]);
        return false;
      }
    }
    return true;
  }
}
