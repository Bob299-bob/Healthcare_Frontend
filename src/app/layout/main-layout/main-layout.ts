import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';

import { AuthService } from '../../core/services/auth';
import { NotificationBellComponent } from '../../shared/components/notification-bell/notification-bell';

interface MenuItem {
  label: string;
  route: string;
  icon: string;
}

@Component({
  selector: 'app-main-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet, NotificationBellComponent],
  templateUrl: './main-layout.html',
  styleUrl: './main-layout.css',
})
export class MainLayout {
  private authService = inject(AuthService);
  private router = inject(Router);

  role = this.authService.getRole() || 'User';

  normalizedRole = this.role.trim().toLowerCase();

  userInitial = this.role.charAt(0).toUpperCase();

  isSidebarOpen = false;

  menuItems: MenuItem[] = this.buildMenuItems();

  private buildMenuItems(): MenuItem[] {
    const common: MenuItem[] = [
      {
        label: 'Dashboard',
        route: '/dashboard',
        icon: '⌂',
      },
    ];

    const roleMenus: Record<string, MenuItem[]> = {
      admin: [
        { label: 'Patients', route: '/patients', icon: '♙' },
        { label: 'Appointments', route: '/appointments', icon: '▤' },
        { label: 'Providers', route: '/providers', icon: '✚' },
        {
          label: 'Clinical Staff',
          route: '/admin/clinical-staff',
          icon: '♧',
        },
        {
          label: 'User Management',
          route: '/admin/users',
          icon: '♙',
        },
        {
          label: 'Provider Availability',
          route: '/provider-availability',
          icon: '◷',
        },
        {
          label: 'Provider Time-Off',
          route: '/provider-time-off',
          icon: '◴',
        },
        {
          label: 'Encounters',
          route: '/encounters',
          icon: '▤',
        },
      ],

      provider: [
        {
          label: 'My Appointments',
          route: '/appointments',
          icon: '▤',
        },
        {
          label: 'My Availability',
          route: '/provider-availability',
          icon: '◷',
        },
        {
          label: 'My Time-Off',
          route: '/provider-time-off',
          icon: '◴',
        },
        {
          label: 'Encounters',
          route: '/encounters',
          icon: '▤',
        },
      ],

      clinicalstaff: [
        { label: 'Patients', route: '/patients', icon: '♙' },
        { label: 'Appointments', route: '/appointments', icon: '▤' },
        { label: 'Providers', route: '/providers', icon: '✚' },
        {
          label: 'Provider Availability',
          route: '/provider-availability',
          icon: '◷',
        },
        {
          label: 'Provider Time-Off',
          route: '/provider-time-off',
          icon: '◴',
        },
        {
          label: 'My Profile',
          route: '/clinical-staff/my-profile',
          icon: '♙',
        },
      ],

      patient: [
        {
          label: 'Book Appointment',
          route: '/appointments/book',
          icon: '+',
        },
        {
          label: 'My Appointments',
          route: '/appointments',
          icon: '▤',
        },
        {
          label: 'Providers',
          route: '/providers',
          icon: '✚',
        },
        {
          label: 'My Encounters',
          route: '/encounters',
          icon: '▤',
        },
      ],
    };

    return [...common, ...(roleMenus[this.normalizedRole] || [])];
  }

  goHome(): void {
    this.closeSidebar();
    this.router.navigate(['/dashboard']);
  }

  toggleSidebar(): void {
    this.isSidebarOpen = !this.isSidebarOpen;
  }

  closeSidebar(): void {
    this.isSidebarOpen = false;
  }

  logout(): void {
    this.authService.logout();
  }
}
