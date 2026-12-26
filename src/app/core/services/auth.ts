
import { Injectable, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';

import { ApiService } from './api';

export interface LoginRequest {
  email: string;
  password: string;
}

@Injectable({
  providedIn: 'root',
})
export class AuthService {
  private api = inject(ApiService);
  private router = inject(Router);

  private readonly TOKEN_KEY = 'healthcare_token';
  private readonly ROLE_KEY = 'healthcare_role';

  login(credentials: LoginRequest): Observable<any> {
    return this.api.post<any>('Auth/login', credentials).pipe(
      tap((response) => {
        const token = this.findToken(response);

        if (!token) {
          throw new Error('JWT token was not found in the login response.');
        }

        const role = this.findRole(response, token);

        localStorage.setItem(this.TOKEN_KEY, token);

        if (role) {
          localStorage.setItem(this.ROLE_KEY, role);
          console.log('Logged-in role:', role);
        } else {
          localStorage.removeItem(this.ROLE_KEY);
          console.error('Role not found in login response or JWT.');
          console.log('Login response:', response);
        }
      }),
    );
  }

  private findToken(response: any): string | null {
    const candidates = [
      response?.accessToken,
      response?.AccessToken,
      response?.token,
      response?.Token,
      response?.jwtToken,
      response?.JwtToken,

      response?.data?.accessToken,
      response?.data?.AccessToken,
      response?.data?.token,
      response?.data?.Token,
      response?.data?.jwtToken,

      response?.result?.accessToken,
      response?.result?.AccessToken,
    ];

    return (
      candidates.find(
        (value) =>
          typeof value === 'string' && value.trim().length > 0
      ) ?? null
    );
  }

  private findRole(response: any, token: string): string | null {
    const responseRole =
      response?.role ??
      response?.Role ??
      response?.roleName ??
      response?.RoleName ??
      response?.data?.role ??
      response?.data?.Role ??
      response?.data?.roleName ??
      response?.data?.RoleName ??
      response?.user?.role ??
      response?.user?.Role ??
      response?.user?.roleName ??
      response?.data?.user?.role ??
      response?.data?.user?.Role ??
      response?.result?.role ??
      response?.result?.Role;

    const normalizedRole = this.normalizeRole(responseRole);

    if (normalizedRole) {
      return normalizedRole;
    }

    return this.getRoleFromToken(token);
  }

  private getRoleFromToken(token: string): string | null {
    try {
      const tokenParts = token.split('.');

      if (tokenParts.length !== 3) {
        return null;
      }

      const payloadPart = tokenParts[1]
        .replace(/-/g, '+')
        .replace(/_/g, '/');

      const paddedPayload = payloadPart.padEnd(
        Math.ceil(payloadPart.length / 4) * 4,
        '='
      );

      const payload = JSON.parse(atob(paddedPayload));

      const roleClaims = [
        payload.role,
        payload.Role,
        payload.roles,
        payload.Roles,
        payload.roleName,
        payload.RoleName,
        payload['http://schemas.microsoft.com/ws/2008/06/identity/claims/role'],
        payload['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/role'],
      ];

      for (const claim of roleClaims) {
        const role = this.normalizeRole(claim);

        if (role) {
          return role;
        }
      }

      return null;
    } catch (error) {
      console.error('Unable to read role from JWT:', error);
      return null;
    }
  }

  private normalizeRole(role: any): string | null {
    if (Array.isArray(role)) {
      role = role[0];
    }

    if (typeof role === 'object' && role !== null) {
      role =
        role.roleName ??
        role.RoleName ??
        role.name ??
        role.Name;
    }

    if (typeof role !== 'string' || !role.trim()) {
      return null;
    }

    return role.trim();
  }

  isLoggedIn(): boolean {
    return !!localStorage.getItem(this.TOKEN_KEY);
  }

  getToken(): string | null {
    return localStorage.getItem(this.TOKEN_KEY);
  }

  getRole(): string | null {
    const savedRole = localStorage.getItem(this.ROLE_KEY);

    if (savedRole) {
      return savedRole;
    }

    const token = this.getToken();

    if (!token) {
      return null;
    }

    const role = this.getRoleFromToken(token);

    if (role) {
      localStorage.setItem(this.ROLE_KEY, role);
    }

    return role;
  }

  logout(): void {
    localStorage.removeItem(this.TOKEN_KEY);
    localStorage.removeItem(this.ROLE_KEY);

    this.router.navigate(['/login'], {
      replaceUrl: true,
    });
  }
}
