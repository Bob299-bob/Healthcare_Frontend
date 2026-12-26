import { inject } from '@angular/core';
import { CanActivateFn, Router, UrlTree } from '@angular/router';

import { AuthService } from '../services/auth';

// Checks whether the user is logged in.
export const authGuard: CanActivateFn = () => {
  const authService = inject(AuthService);
  const router = inject(Router);

  if (authService.isLoggedIn()) {
    return true;
  }

  return router.createUrlTree(['/login']);
};

// Checks whether the logged-in user has an allowed role.
export const roleGuard = (allowedRoles: string[]): CanActivateFn => {
  return (): boolean | UrlTree => {
    const authService = inject(AuthService);
    const router = inject(Router);

    if (!authService.isLoggedIn()) {
      return router.createUrlTree(['/login']);
    }

    const userRole = authService.getRole()?.toLowerCase().trim();

    if (!userRole) {
      return router.createUrlTree(['/login']);
    }

    const isAllowed = allowedRoles.some((role) => role.toLowerCase().trim() === userRole);

    if (isAllowed) {
      return true;
    }

    // Logged-in user does not have permission.
    return router.createUrlTree(['/dashboard']);
  };
};
