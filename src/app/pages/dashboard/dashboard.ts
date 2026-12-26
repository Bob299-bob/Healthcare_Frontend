import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { forkJoin, of } from 'rxjs';
import { catchError } from 'rxjs/operators';

import { ApiService } from '../../core/services/api';
import { AuthService } from '../../core/services/auth';

interface DashboardSummary {
  totalPatients: number;
  totalProviders: number;
  totalClinicalStaff: number;
  totalAppointments: number;
  todayAppointments: number;
  scheduledAppointments: number;
  completedAppointments: number;
  cancelledAppointments: number;
}

interface DashboardResponse {
  success: boolean;
  message: string;
  data: DashboardSummary;
}

interface DashboardCard {
  title: string;
  value: number;
  icon: string;
  route?: string;
  status?: string;
}

interface QuickAction {
  label: string;
  route: string;
  icon: string;
}

interface AppointmentItem {
  appointmentId: number;
  patientId: number;
  providerId: number;
  patientName: string;
  providerName: string;
  appointmentDateTime: string;
  appointmentEndDateTime: string;
  appointmentType: string;
  status: string;
  reasonForVisit: string;
  createdAt: string;
}

interface EncounterItem {
  encounterId: number;
  appointmentId: number;
  patientId: number;
  patientName: string;
  providerId: number;
  providerName: string;
  symptoms: string;
  diagnosis: string;
  clinicalNotes: string;
  treatmentPlan: string;
  followUpDate: string | null;
  status: string;
  createdAt: string;
}

interface ChartSegment {
  label: string;
  key: string;
  count: number;
  percentage: number;
  color: string;
}

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css',
})
export class Dashboard implements OnInit {
  private api = inject(ApiService);
  private authService = inject(AuthService);
  private router = inject(Router);

  role = this.authService.getRole() || 'User';

  isLoading = false;
  errorMessage = '';

  cards: DashboardCard[] = [];
  quickActions: QuickAction[] = [];

  summary: DashboardSummary = {
    totalPatients: 0,
    totalProviders: 0,
    totalClinicalStaff: 0,
    totalAppointments: 0,
    todayAppointments: 0,
    scheduledAppointments: 0,
    completedAppointments: 0,
    cancelledAppointments: 0,
  };

  appointments: AppointmentItem[] = [];
  upcomingAppointment: AppointmentItem | null = null;
  recentEncounters: EncounterItem[] = [];

  // Chart filtering
  chartSegments: ChartSegment[] = [];
  selectedChartStatus = 'all';

  // Overview filtering
  selectedOverviewStatus = 'all';

  ngOnInit(): void {
    this.loadDashboard();
  }

  loadDashboard(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.cards = [];
    this.appointments = [];
    this.upcomingAppointment = null;
    this.recentEncounters = [];
    this.chartSegments = [];
    this.quickActions = [];

    this.selectedChartStatus = 'all';
    this.selectedOverviewStatus = 'all';

    switch (this.role.toLowerCase()) {
      case 'admin':
        this.loadAdminDashboard();
        break;

      case 'clinicalstaff':
        this.loadClinicalStaffDashboard();
        break;

      case 'provider':
        this.loadPersonalDashboard('provider');
        break;

      case 'patient':
        this.loadPersonalDashboard('patient');
        break;

      default:
        this.isLoading = false;
        this.errorMessage = 'Your role does not have dashboard access.';
        break;
    }
  }

  // ADMIN DASHBOARD

  private loadAdminDashboard(): void {
    this.api.get<DashboardResponse>('Dashboard/summary').subscribe({
      next: (response) => {
        const data = response?.data;

        if (!data) {
          this.errorMessage = 'Dashboard data is not available.';
          this.isLoading = false;
          return;
        }

        this.summary = {
          totalPatients: data.totalPatients ?? 0,
          totalProviders: data.totalProviders ?? 0,
          totalClinicalStaff: data.totalClinicalStaff ?? 0,
          totalAppointments: data.totalAppointments ?? 0,
          todayAppointments: data.todayAppointments ?? 0,
          scheduledAppointments: data.scheduledAppointments ?? 0,
          completedAppointments: data.completedAppointments ?? 0,
          cancelledAppointments: data.cancelledAppointments ?? 0,
        };

        this.cards = [
          {
            title: 'Total Patients',
            value: this.summary.totalPatients,
            icon: 'PT',
            route: '/patients',
          },
          {
            title: 'Total Providers',
            value: this.summary.totalProviders,
            icon: 'PR',
            route: '/providers',
          },
          {
            title: 'Clinical Staff',
            value: this.summary.totalClinicalStaff,
            icon: 'CS',
            route: '/clinical-staff',
          },
          {
            title: 'Total Appointments',
            value: this.summary.totalAppointments,
            icon: 'AP',
            route: '/appointments',
          },
          {
            title: "Today's Appointments",
            value: this.summary.todayAppointments,
            icon: 'TD',
            route: '/appointments',
          },
          {
            title: 'Scheduled',
            value: this.summary.scheduledAppointments,
            icon: 'SC',
            status: 'scheduled',
          },
          {
            title: 'Completed',
            value: this.summary.completedAppointments,
            icon: 'CO',
            status: 'completed',
          },
          {
            title: 'Cancelled',
            value: this.summary.cancelledAppointments,
            icon: 'CA',
            status: 'cancelled',
          },
        ];

        this.buildStatusChart();
        this.setAdminQuickActions();

        this.isLoading = false;
      },
      error: (error) => {
        console.error('Admin dashboard error:', error);
        this.errorMessage = 'Unable to load dashboard. Please try again.';
        this.isLoading = false;
      },
    });
  }

  // CLINICAL STAFF DASHBOARD

  private loadClinicalStaffDashboard(): void {
    this.api
      .get<any>('Appointments/paged', {
        pageNumber: 1,
        pageSize: 100,
      })
      .subscribe({
        next: (response) => {
          const items = this.extractItems<AppointmentItem>(response);

          this.appointments = items;

          this.buildStatusChart(items);

          const todayCount = items.filter((item) =>
            this.isSameDate(item.appointmentDateTime),
          ).length;

          this.cards = [
            {
              title: 'Total Appointments',
              value: items.length,
              icon: 'AP',
              route: '/appointments',
            },
            {
              title: "Today's Appointments",
              value: todayCount,
              icon: 'TD',
              route: '/appointments',
            },
            {
              title: 'Scheduled',
              value: this.countStatus(items, 'scheduled'),
              icon: 'SC',
              status: 'scheduled',
            },
            {
              title: 'Completed',
              value: this.countStatus(items, 'completed'),
              icon: 'CO',
              status: 'completed',
            },
            {
              title: 'Cancelled',
              value: this.countStatus(items, 'cancelled'),
              icon: 'CA',
              status: 'cancelled',
            },
          ];

          this.upcomingAppointment = this.getUpcomingAppointment(items);

          this.setClinicalStaffQuickActions();

          this.isLoading = false;
        },
        error: (error) => {
          console.error('Clinical staff dashboard error:', error);
          this.errorMessage = 'Unable to load dashboard. Please try again.';
          this.isLoading = false;
        },
      });
  }

  // PROVIDER AND PATIENT DASHBOARD

  private loadPersonalDashboard(type: 'provider' | 'patient'): void {
    const appointmentEndpoint =
      type === 'provider' ? 'Appointments/provider-appointments' : 'Appointments/my-appointments';

    forkJoin({
      appointments: this.api.get<any>(appointmentEndpoint).pipe(
        catchError((error) => {
          console.error('Appointments loading error:', error);
          return of([]);
        }),
      ),

      encounters: this.api.get<any>('Encounters/my-encounters').pipe(
        catchError((error) => {
          console.error('Encounters loading error:', error);
          return of([]);
        }),
      ),
    }).subscribe({
      next: (response) => {
        const appointments = this.extractItems<AppointmentItem>(response.appointments);

        const encounters = this.extractItems<EncounterItem>(response.encounters);

        this.appointments = appointments;

        this.recentEncounters = encounters
          .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
          .slice(0, 5);

        this.buildPersonalCards(type, appointments, encounters);

        this.buildStatusChart(appointments);

        this.upcomingAppointment =
          type === 'patient' ? this.getUpcomingAppointment(appointments) : null;

        this.setPersonalQuickActions(type);

        this.isLoading = false;
      },
      error: (error) => {
        console.error('Personal dashboard error:', error);
        this.errorMessage = 'Unable to load dashboard. Please try again.';
        this.isLoading = false;
      },
    });
  }

  // PERSONAL DASHBOARD CARDS

  private buildPersonalCards(
    type: 'provider' | 'patient',
    appointments: AppointmentItem[],
    encounters: EncounterItem[],
  ): void {
    const todayCount = appointments.filter((item) =>
      this.isSameDate(item.appointmentDateTime),
    ).length;

    this.cards = [
      {
        title: 'My Appointments',
        value: appointments.length,
        icon: 'AP',
        route: '/appointments',
      },
      {
        title: "Today's Appointments",
        value: todayCount,
        icon: 'TD',
        route: '/appointments',
      },
      {
        title: 'Scheduled',
        value: this.countStatus(appointments, 'scheduled'),
        icon: 'SC',
        status: 'scheduled',
      },
      {
        title: 'Completed',
        value: this.countStatus(appointments, 'completed'),
        icon: 'CO',
        status: 'completed',
      },
      {
        title: 'Cancelled',
        value: this.countStatus(appointments, 'cancelled'),
        icon: 'CA',
        status: 'cancelled',
      },
      {
        title: 'My Encounters',
        value: encounters.length,
        icon: 'EN',
        route: '/encounters',
      },
    ];

    if (type === 'patient') {
      this.cards.unshift({
        title: 'Upcoming Appointments',
        value: appointments.filter(
          (item) =>
            this.isScheduled(item.status) &&
            new Date(item.appointmentDateTime).getTime() >= Date.now(),
        ).length,
        icon: 'UP',
        route: '/appointments',
      });
    }
  }

  // APPOINTMENT ANALYTICS CHART

  private buildStatusChart(items?: AppointmentItem[]): void {
    const scheduled = items
      ? this.countStatus(items, 'scheduled')
      : this.summary.scheduledAppointments;

    const completed = items
      ? this.countStatus(items, 'completed')
      : this.summary.completedAppointments;

    const cancelled = items
      ? this.countStatus(items, 'cancelled')
      : this.summary.cancelledAppointments;

    const total = scheduled + completed + cancelled;

    const segments = [
      {
        label: 'Scheduled',
        key: 'scheduled',
        count: scheduled,
        color: '#477FC1',
      },
      {
        label: 'Completed',
        key: 'completed',
        count: completed,
        color: '#299B83',
      },
      {
        label: 'Cancelled',
        key: 'cancelled',
        count: cancelled,
        color: '#D69A45',
      },
    ];

    this.chartSegments = segments.map((segment) => ({
      ...segment,
      percentage: total > 0 ? (segment.count / total) * 100 : 0,
    }));
  }

  get chartTotal(): number {
    return this.chartSegments.reduce((total, segment) => total + segment.count, 0);
  }

  get chartCenterValue(): number {
    if (this.selectedChartStatus === 'all') {
      return this.chartTotal;
    }

    return (
      this.chartSegments.find((segment) => segment.key === this.selectedChartStatus)?.count ?? 0
    );
  }

  get chartCenterLabel(): string {
    if (this.selectedChartStatus === 'all') {
      return 'Total';
    }

    return (
      this.chartSegments.find((segment) => segment.key === this.selectedChartStatus)?.label ??
      'Total'
    );
  }

  get chartBackground(): string {
    if (!this.chartTotal) {
      return 'conic-gradient(#e7edf4 0% 100%)';
    }

    if (this.selectedChartStatus !== 'all') {
      const selected = this.chartSegments.find(
        (segment) => segment.key === this.selectedChartStatus,
      );

      if (!selected || selected.count === 0) {
        return 'conic-gradient(#e7edf4 0% 100%)';
      }

      return `conic-gradient(${selected.color} 0% 100%)`;
    }

    let current = 0;

    const stops = this.chartSegments.map((segment) => {
      const start = current;
      current += segment.percentage;

      return `${segment.color} ${start}% ${current}%`;
    });

    return `conic-gradient(${stops.join(', ')})`;
  }

  selectChartStatus(status: string): void {
    this.selectedChartStatus = this.selectedChartStatus === status ? 'all' : status;
  }

  // OVERVIEW FILTERING

  get visibleCards(): DashboardCard[] {
    if (this.selectedOverviewStatus === 'all') {
      return this.cards;
    }

    return this.cards.filter((card) => card.status === this.selectedOverviewStatus);
  }

  selectOverviewStatus(status: string): void {
    this.selectedOverviewStatus = this.selectedOverviewStatus === status ? 'all' : status;
  }

  onCardClick(card: DashboardCard): void {
    if (card.status) {
      this.selectOverviewStatus(card.status);
      return;
    }

    if (card.route) {
      this.router.navigate([card.route]);
    }
  }

  // QUICK ACTIONS

  private setAdminQuickActions(): void {
    this.quickActions = [
      { label: 'View Patients', route: '/patients', icon: 'PT' },
      { label: 'View Providers', route: '/providers', icon: 'PR' },
      { label: 'Appointments', route: '/appointments', icon: 'AP' },
      { label: 'Encounters', route: '/encounters', icon: 'EN' },
    ];
  }

  private setClinicalStaffQuickActions(): void {
    this.quickActions = [
      { label: 'Patients', route: '/patients', icon: 'PT' },
      { label: 'Appointments', route: '/appointments', icon: 'AP' },
      { label: 'Encounters', route: '/encounters', icon: 'EN' },
    ];
  }

  private setPersonalQuickActions(type: 'provider' | 'patient'): void {
    if (type === 'provider') {
      this.quickActions = [
        {
          label: 'My Appointments',
          route: '/appointments',
          icon: 'AP',
        },
        {
          label: 'My Availability',
          route: '/provider-availability',
          icon: 'AV',
        },
        {
          label: 'My Time-Off',
          route: '/provider-time-off',
          icon: 'TO',
        },
        {
          label: 'My Encounters',
          route: '/encounters',
          icon: 'EN',
        },
      ];
    } else {
      this.quickActions = [
        {
          label: 'Book Appointment',
          route: '/appointments',
          icon: 'BK',
        },
        {
          label: 'My Appointments',
          route: '/appointments',
          icon: 'AP',
        },
        {
          label: 'View Providers',
          route: '/providers',
          icon: 'PR',
        },
        {
          label: 'My Encounters',
          route: '/encounters',
          icon: 'EN',
        },
      ];
    }
  }

  // RESPONSE DATA EXTRACTION

  private extractItems<T>(response: any): T[] {
    if (Array.isArray(response)) {
      return response;
    }

    if (Array.isArray(response?.items)) {
      return response.items;
    }

    if (Array.isArray(response?.data)) {
      return response.data;
    }

    if (Array.isArray(response?.data?.items)) {
      return response.data.items;
    }

    if (Array.isArray(response?.data?.data)) {
      return response.data.data;
    }

    return [];
  }

  // APPOINTMENT HELPERS

  private countStatus(items: AppointmentItem[], status: string): number {
    return items.filter((item) => this.normalizeStatus(item.status) === status).length;
  }

  private normalizeStatus(status: string | null | undefined): string {
    return (status || '').trim().toLowerCase();
  }

  private isScheduled(status: string): boolean {
    return this.normalizeStatus(status) === 'scheduled';
  }

  private isSameDate(dateValue: string): boolean {
    if (!dateValue) {
      return false;
    }

    const appointmentDate = new Date(dateValue);
    const today = new Date();

    return (
      appointmentDate.getFullYear() === today.getFullYear() &&
      appointmentDate.getMonth() === today.getMonth() &&
      appointmentDate.getDate() === today.getDate()
    );
  }

  private getUpcomingAppointment(items: AppointmentItem[]): AppointmentItem | null {
    const now = Date.now();

    return (
      items
        .filter(
          (item) =>
            this.isScheduled(item.status) && new Date(item.appointmentDateTime).getTime() >= now,
        )
        .sort(
          (a, b) =>
            new Date(a.appointmentDateTime).getTime() - new Date(b.appointmentDateTime).getTime(),
        )[0] ?? null
    );
  }

  // DASHBOARD WELCOME

  get welcomeTitle(): string {
    switch (this.role.toLowerCase()) {
      case 'admin':
        return 'Admin Dashboard';

      case 'clinicalstaff':
        return 'Clinical Staff Dashboard';

      case 'provider':
        return 'Provider Dashboard';

      case 'patient':
        return 'Patient Dashboard';

      default:
        return 'Dashboard';
    }
  }

  get welcomeMessage(): string {
    return `Welcome back! Here is your ${this.role.toLowerCase()} overview.`;
  }

  // DATE FORMATTING

  formatDate(dateValue: string | null | undefined): string {
    if (!dateValue) {
      return 'Not available';
    }

    const date = new Date(dateValue);

    if (Number.isNaN(date.getTime())) {
      return 'Not available';
    }

    return date.toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
