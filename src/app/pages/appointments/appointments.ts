import { CommonModule } from '@angular/common';
import { Component, OnInit, OnDestroy, inject } from '@angular/core';
import { Router } from '@angular/router';

import { ApiService } from '../../core/services/api';
import { AuthService } from '../../core/services/auth';

interface Appointment {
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

interface PagedAppointmentResponse {
  items: Appointment[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

@Component({
  selector: 'app-appointments',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './appointments.html',
  styleUrl: './appointments.css',
})
export class Appointments implements OnInit, OnDestroy {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);

  appointments: Appointment[] = [];

  private allAppointments: Appointment[] = [];
  private isServerPaged = false;

  isLoading = false;
  errorMessage = '';
  successMessage = '';

  pageNumber = 1;
  pageSize = 10;

  totalCount = 0;
  totalPages = 0;

  hasPreviousPage = false;
  hasNextPage = false;

  scheduledCount = 0;
  completedCount = 0;
  cancelledCount = 0;

  // Keeps appointment completion eligibility updated while page is open.
  private currentTime = Date.now();
  private completionTimer: ReturnType<typeof setInterval> | null = null;

  // Complete appointment modal
  isCompleteModalOpen = false;
  selectedAppointment: Appointment | null = null;
  isCompleting = false;
  completionErrorMessage = '';

  ngOnInit(): void {
    this.loadAppointments();

    // Recheck appointment end times every 15 seconds.
    this.completionTimer = setInterval(() => {
      this.currentTime = Date.now();
    }, 15000);
  }

  ngOnDestroy(): void {
    if (this.completionTimer !== null) {
      clearInterval(this.completionTimer);
      this.completionTimer = null;
    }
  }

  getCurrentRole(): string {
    return this.auth.getRole()?.trim().toLowerCase() ?? '';
  }

  canBookAppointment(): boolean {
    const role = this.getCurrentRole();
    return role === 'patient' || role === 'clinicalstaff';
  }

  canViewDetails(): boolean {
    const role = this.getCurrentRole();
    return role === 'admin' || role === 'clinicalstaff';
  }

  isProvider(): boolean {
    return this.getCurrentRole() === 'provider';
  }

  addAppointment(): void {
    if (!this.canBookAppointment()) {
      return;
    }

    this.router.navigate(['/appointments/book']);
  }

  loadAppointments(): void {
    const role = this.getCurrentRole();

    this.isLoading = true;
    this.errorMessage = '';

    if (!role) {
      this.isLoading = false;
      this.errorMessage = 'Unable to identify your user role. Please log in again.';
      return;
    }

    if (role === 'admin' || role === 'clinicalstaff') {
      this.loadPagedAppointments();
      return;
    }

    if (role === 'provider') {
      this.loadUserAppointments('Appointments/provider-appointments');
      return;
    }

    if (role === 'patient') {
      this.loadUserAppointments('Appointments/my-appointments');
      return;
    }

    this.isLoading = false;
    this.errorMessage = 'Unsupported user role.';
  }

  private loadPagedAppointments(): void {
    this.isServerPaged = true;

    this.api
      .get<PagedAppointmentResponse>(
        `Appointments/paged?pageNumber=${this.pageNumber}&pageSize=${this.pageSize}`,
      )
      .subscribe({
        next: (response) => {
          this.appointments = response?.items ?? [];
          this.allAppointments = [...this.appointments];

          this.pageNumber = response.pageNumber;
          this.pageSize = response.pageSize;

          this.totalCount = response.totalCount;
          this.totalPages = response.totalPages;

          this.hasPreviousPage = response.hasPreviousPage;
          this.hasNextPage = response.hasNextPage;

          this.updateCounts(this.appointments);
          this.isLoading = false;
        },
        error: (error) => this.handleApiError(error),
      });
  }

  private loadUserAppointments(endpoint: string): void {
    this.isServerPaged = false;

    this.api.get<any>(endpoint).subscribe({
      next: (response) => {
        this.allAppointments = this.extractAppointments(response);

        this.pageNumber = 1;

        this.totalCount = this.allAppointments.length;
        this.totalPages = Math.ceil(this.totalCount / this.pageSize);

        this.updateLocalPagination();
        this.updateCounts(this.allAppointments);

        this.isLoading = false;
      },
      error: (error) => this.handleApiError(error),
    });
  }

  private extractAppointments(response: any): Appointment[] {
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

    if (Array.isArray(response?.result)) {
      return response.result;
    }

    if (Array.isArray(response?.result?.items)) {
      return response.result.items;
    }

    return [];
  }

  private updateLocalPagination(): void {
    this.totalCount = this.allAppointments.length;
    this.totalPages = Math.ceil(this.totalCount / this.pageSize);

    const startIndex = (this.pageNumber - 1) * this.pageSize;

    this.appointments = this.allAppointments.slice(startIndex, startIndex + this.pageSize);

    this.hasPreviousPage = this.pageNumber > 1;
    this.hasNextPage = this.pageNumber < this.totalPages;
  }

  private updateCounts(list: Appointment[]): void {
    this.scheduledCount = list.filter(
      (a) => String(a.status ?? '').toLowerCase() === 'scheduled',
    ).length;

    this.completedCount = list.filter(
      (a) => String(a.status ?? '').toLowerCase() === 'completed',
    ).length;

    this.cancelledCount = list.filter(
      (a) => String(a.status ?? '').toLowerCase() === 'cancelled',
    ).length;
  }

  private handleApiError(error: any): void {
    this.isLoading = false;

    console.error('Appointments API error:', error);

    if (error.status === 401) {
      this.errorMessage = 'Your session has expired. Please log in again.';
      return;
    }

    if (error.status === 403) {
      this.errorMessage = 'You do not have permission to view these appointments.';
      return;
    }

    this.errorMessage =
      error.error?.message ||
      error.error?.title ||
      'Unable to load appointments. Please try again.';
  }

  refreshAppointments(): void {
    this.loadAppointments();
  }

  changePageSize(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;

    this.pageSize = Number(value);
    this.pageNumber = 1;

    if (this.isServerPaged) {
      this.loadAppointments();
    } else {
      this.updateLocalPagination();
    }
  }

  previousPage(): void {
    if (!this.hasPreviousPage || this.isLoading) {
      return;
    }

    this.pageNumber--;

    if (this.isServerPaged) {
      this.loadAppointments();
    } else {
      this.updateLocalPagination();
    }
  }

  nextPage(): void {
    if (!this.hasNextPage || this.isLoading) {
      return;
    }

    this.pageNumber++;

    if (this.isServerPaged) {
      this.loadAppointments();
    } else {
      this.updateLocalPagination();
    }
  }

  viewAppointment(appointmentId: number): void {
    if (!this.canViewDetails()) {
      return;
    }

    this.router.navigate(['/appointments', appointmentId]);
  }

  // Parse API datetime consistently as UTC.
  private parseAppointmentDate(value: string): Date | null {
    if (!value) {
      return null;
    }

    const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);

    const date = new Date(hasTimezone ? value : `${value}Z`);

    return Number.isNaN(date.getTime()) ? null : date;
  }

  // Display appointment date in IST.
  formatIstDate(value: string): string {
    const date = this.parseAppointmentDate(value);

    if (!date) {
      return '';
    }

    return date.toLocaleDateString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  }

  // Display appointment time in IST.
  formatIstTime(value: string): string {
    const date = this.parseAppointmentDate(value);

    if (!date) {
      return '';
    }

    return date.toLocaleTimeString('en-IN', {
      timeZone: 'Asia/Kolkata',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }

  // Display appointment start and end time in IST.
  formatAppointmentTime(appointment: Appointment): string {
    const start = this.formatIstTime(appointment.appointmentDateTime);
    const end = this.formatIstTime(appointment.appointmentEndDateTime);

    if (!start || !end) {
      return '';
    }

    return `${start} - ${end}`;
  }

  // Provider can complete only a scheduled appointment
  // after its scheduled end time.
  canCompleteAppointment(appointment: Appointment): boolean {
    if (!this.isProvider()) {
      return false;
    }

    if (String(appointment.status ?? '').toLowerCase() !== 'scheduled') {
      return false;
    }

    const endTime = this.parseAppointmentDate(appointment.appointmentEndDateTime);

    return !!endTime && this.currentTime >= endTime.getTime();
  }

  openCompleteModal(appointment: Appointment): void {
    // Recheck eligibility before opening the modal.
    this.currentTime = Date.now();

    if (!this.canCompleteAppointment(appointment)) {
      return;
    }

    this.selectedAppointment = appointment;
    this.completionErrorMessage = '';
    this.isCompleteModalOpen = true;
  }

  closeCompleteModal(): void {
    if (this.isCompleting) {
      return;
    }

    this.isCompleteModalOpen = false;
    this.selectedAppointment = null;
    this.completionErrorMessage = '';
  }

  confirmCompleteAppointment(): void {
    if (!this.selectedAppointment || this.isCompleting) {
      return;
    }

    // Recheck end time before calling the API.
    this.currentTime = Date.now();

    if (!this.canCompleteAppointment(this.selectedAppointment)) {
      this.completionErrorMessage =
        'This appointment cannot be completed before its scheduled end time.';
      return;
    }

    const appointmentId = this.selectedAppointment.appointmentId;

    this.isCompleting = true;
    this.completionErrorMessage = '';

    this.api.put<any>(`Appointments/${appointmentId}/complete`, {}).subscribe({
      next: (response) => {
        this.isCompleting = false;
        this.isCompleteModalOpen = false;
        this.selectedAppointment = null;

        this.successMessage = response?.message || 'Appointment completed successfully.';

        this.loadAppointments();
      },
      error: (error) => {
        this.isCompleting = false;

        this.completionErrorMessage =
          error.error?.message ||
          error.error?.title ||
          'Unable to complete appointment. Please try again.';
      },
    });
  }

  getStatusClass(status: string): string {
    switch (String(status ?? '').toLowerCase()) {
      case 'scheduled':
        return 'scheduled';

      case 'completed':
        return 'completed';

      case 'cancelled':
        return 'cancelled';

      default:
        return 'default';
    }
  }
}
