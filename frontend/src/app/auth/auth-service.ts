import { Injectable, inject, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, of } from 'rxjs';
import { tap, switchMap, finalize, catchError } from 'rxjs/operators';
import { environment } from '../../environments/environment';

export interface AuthUser {
  _id: string;
  fullName: string;
  email: string;
  role: 'admin' | 'learner' | 'tutor';
  createdDate : string;
  reliabilityScore : number;
  message: string;
}

export interface RegisterPayload {
  fullName: string;
  email: string;
  password: string;
  role: 'learner' | 'tutor';
}

interface LoginPayload {
  email: string;
  password: string;
}

const TOKEN_KEY = 'studybridge_token';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);

  private tokenSignal = signal<string | null>(localStorage.getItem(TOKEN_KEY));
  currentUser = signal<AuthUser | null>(null);
  isAuthenticated = computed(() => this.tokenSignal() !== null);

  init(): Observable<AuthUser | null> {
  if (!this.tokenSignal()) {
    return of(null);
  }
    return this.refreshCurrentUser().pipe(catchError(() => of(null)));
  }

  getToken(): string | null {
    return this.tokenSignal();
  }

  register(payload: RegisterPayload): Observable<AuthUser> {
    return this.http.post<AuthUser>(`${environment.apiBaseUrl}/auth/register`, payload);
  }

  login(credentials: LoginPayload): Observable<AuthUser> {
    return this.http
      .post<{ token: string }>(`${environment.apiBaseUrl}/auth/login`, credentials)
      .pipe(
        tap(({ token }) => this.storeToken(token)),
        switchMap(() => this.refreshCurrentUser()),
      );
  }

  logout(): Observable<unknown> {
    return this.http.post(`${environment.apiBaseUrl}/auth/logout`, {}).pipe(
      finalize(() => this.clearLocalSession()),
    );
  }

  clearLocalSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.tokenSignal.set(null);
    this.currentUser.set(null);
  }

  private storeToken(token: string): void {
    localStorage.setItem(TOKEN_KEY, token);
    this.tokenSignal.set(token);
  }

  private refreshCurrentUser(): Observable<AuthUser> {
    return this.http
      .get<AuthUser>(`${environment.apiBaseUrl}/auth/me`)
      .pipe(tap((user) => this.currentUser.set(user)));
  }
}