import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { map, tap } from 'rxjs/operators';
import { Router } from '@angular/router';
import { environment } from '../../environments/environment';
import { ApiResponse, AuthUser } from '../models';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly apiUrl = `${environment.apiUrl}/auth`;
  private readonly userSubject = new BehaviorSubject<AuthUser | null>(this.loadStoredUser());
  public readonly currentUser$ = this.userSubject.asObservable();

  constructor(private http: HttpClient, private router: Router) {}

  private loadStoredUser(): AuthUser | null {
    try {
      const raw = localStorage.getItem('sa_user');
      return raw ? JSON.parse(raw) : null;
    } catch {
      return null;
    }
  }

  get currentUser(): AuthUser | null {
    return this.userSubject.value;
  }

  get accessToken(): string | null {
    return localStorage.getItem('sa_access_token');
  }

  get refreshToken(): string | null {
    return localStorage.getItem('sa_refresh_token');
  }

  isLoggedIn(): boolean {
    return !!this.accessToken && !!this.currentUser;
  }

  login(employeeId: string, password: string): Observable<AuthUser> {
    return this.http
      .post<ApiResponse<{ accessToken: string; refreshToken: string; user: AuthUser }>>(
        `${this.apiUrl}/login`,
        { employeeId, password },
      )
      .pipe(
        tap((res) => {
          localStorage.setItem('sa_access_token', res.data.accessToken);
          localStorage.setItem('sa_refresh_token', res.data.refreshToken);
          localStorage.setItem('sa_user', JSON.stringify(res.data.user));
          this.userSubject.next(res.data.user);
        }),
        map((res) => res.data.user),
      );
  }

  refreshTokens(): Observable<{ accessToken: string; refreshToken: string }> {
    return this.http
      .post<ApiResponse<{ accessToken: string; refreshToken: string }>>(
        `${this.apiUrl}/refresh`,
        { refreshToken: this.refreshToken },
      )
      .pipe(
        tap((res) => {
          localStorage.setItem('sa_access_token', res.data.accessToken);
          localStorage.setItem('sa_refresh_token', res.data.refreshToken);
        }),
        map((res) => res.data),
      );
  }

  logout(): void {
    if (this.accessToken) {
      this.http.post(`${this.apiUrl}/logout`, {}).subscribe({ error: () => {} });
    }
    this.clearSession();
    this.router.navigate(['/auth/login']);
  }

  clearSession(): void {
    localStorage.removeItem('sa_access_token');
    localStorage.removeItem('sa_refresh_token');
    localStorage.removeItem('sa_user');
    this.userSubject.next(null);
  }

  forgotPassword(email: string) {
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/forgot-password`, { email });
  }

  resetPassword(payload: { email: string; token: string; newPassword: string }) {
    return this.http.post<ApiResponse<any>>(`${this.apiUrl}/reset-password`, payload);
  }

  getHomeRoute(): string {
    const role = this.currentUser?.role;
    if (role === 'ADMIN') return '/admin/dashboard';
    if (role === 'HR') return '/hr/dashboard';
    return '/employee/dashboard';
  }
}
