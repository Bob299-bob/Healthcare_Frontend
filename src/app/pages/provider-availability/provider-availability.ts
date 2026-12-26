import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../core/services/api';
import { AuthService } from '../../core/services/auth';

interface ProviderAvailability {
  providerAvailabilityId: number;
  providerId: number;
  dayOfWeek: number;
  dayName: string;
  startTime: string;
  endTime: string;
  slotDurationMinutes: number;
  isActive: boolean;
}

@Component({
  selector: 'app-provider-availability',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './provider-availability.html',
  styleUrl: './provider-availability.css',
})
export class ProviderAvailabilityComponent implements OnInit {
  providerId = 1;

  schedules: ProviderAvailability[] = [];

  isLoading = false;
  isSaving = false;
  showForm = false;

  editingAvailabilityId: number | null = null;

  errorMessage = '';
  successMessage = '';

  role = '';

  days = [
    { value: 1, name: 'Monday' },
    { value: 2, name: 'Tuesday' },
    { value: 3, name: 'Wednesday' },
    { value: 4, name: 'Thursday' },
    { value: 5, name: 'Friday' },
    { value: 6, name: 'Saturday' },
    { value: 7, name: 'Sunday' },
  ];

  form = {
    dayOfWeek: 1,
    startTime: '09:00',
    endTime: '13:00',
    slotDurationMinutes: 30,
  };

  constructor(
    private api: ApiService,
    private auth: AuthService,
  ) {}

  ngOnInit(): void {
    this.role = (this.auth.getRole() || '').trim().toLowerCase();
    this.loadSchedules();
  }

  get isAdmin(): boolean {
    return this.role === 'admin';
  }

  get canViewAnyProviderSchedule(): boolean {
    return this.role === 'admin' || this.role === 'clinicalstaff';
  }

  get canManageAvailability(): boolean {
    return this.isAdmin;
  }

  loadSchedules(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    let endpoint = '';

    if (this.role === 'provider') {
      endpoint = 'ProviderAvailability/my-schedule';
    } else if (this.canViewAnyProviderSchedule) {
      if (!Number.isInteger(this.providerId) || this.providerId < 1) {
        this.isLoading = false;
        this.errorMessage = 'Please enter a valid provider ID.';
        return;
      }

      endpoint = `ProviderAvailability/provider/${this.providerId}`;
    } else {
      this.isLoading = false;
      this.schedules = [];
      this.errorMessage = 'You do not have permission to view provider availability.';
      return;
    }

    this.api.get<ProviderAvailability[]>(endpoint).subscribe({
      next: (response) => {
        this.schedules = response || [];

        // For Provider, get the actual Provider ID from the returned schedule.
        if (this.role === 'provider' && this.schedules.length > 0) {
          this.providerId = this.schedules[0].providerId;
        }

        this.isLoading = false;
      },
      error: (error) => {
        console.error('Schedule loading error:', error);

        this.schedules = [];
        this.isLoading = false;

        if (error.status === 401) {
          this.errorMessage = 'Your session has expired. Please login again.';
        } else if (error.status === 403) {
          this.errorMessage = 'You are not authorized to view this schedule.';
        } else if (error.status === 404) {
          this.errorMessage = error.error?.message || 'Provider profile not found.';
        } else {
          this.errorMessage = error.error?.message || 'Unable to load provider schedule.';
        }
      },
    });
  }

  openForm(): void {
    if (!this.canManageAvailability) {
      this.errorMessage = 'Only Admin can manage provider availability.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.editingAvailabilityId = null;
    this.resetForm();
    this.showForm = true;
  }

  editSchedule(schedule: ProviderAvailability): void {
    if (!this.canManageAvailability) {
      this.errorMessage = 'Only Admin can edit provider availability.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    this.editingAvailabilityId = schedule.providerAvailabilityId;
    this.providerId = schedule.providerId;

    this.form = {
      dayOfWeek: schedule.dayOfWeek,
      startTime: schedule.startTime.substring(0, 5),
      endTime: schedule.endTime.substring(0, 5),
      slotDurationMinutes: schedule.slotDurationMinutes,
    };

    this.showForm = true;
  }

  closeForm(): void {
    this.showForm = false;
    this.editingAvailabilityId = null;
    this.resetForm();
  }

  saveSchedule(): void {
    if (!this.canManageAvailability) {
      this.errorMessage = 'Only Admin can manage provider availability.';
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    if (!Number.isInteger(this.providerId) || this.providerId < 1) {
      this.errorMessage = 'Please enter a valid provider ID.';
      return;
    }

    if (
      !Number.isInteger(this.form.dayOfWeek) ||
      this.form.dayOfWeek < 1 ||
      this.form.dayOfWeek > 7
    ) {
      this.errorMessage = 'Please select a valid day.';
      return;
    }

    if (!this.form.startTime || !this.form.endTime) {
      this.errorMessage = 'Start time and end time are required.';
      return;
    }

    if (this.form.startTime >= this.form.endTime) {
      this.errorMessage = 'End time must be later than start time.';
      return;
    }

    if (
      !Number.isInteger(this.form.slotDurationMinutes) ||
      this.form.slotDurationMinutes < 1 ||
      this.form.slotDurationMinutes > 480
    ) {
      this.errorMessage = 'Slot duration must be between 1 and 480 minutes.';
      return;
    }

    const request = {
      providerId: this.providerId,
      dayOfWeek: this.form.dayOfWeek,
      startTime: `${this.form.startTime}:00`,
      endTime: `${this.form.endTime}:00`,
      slotDurationMinutes: this.form.slotDurationMinutes,
    };

    this.isSaving = true;

    if (this.editingAvailabilityId !== null) {
      this.api.put(`ProviderAvailability/${this.editingAvailabilityId}`, request).subscribe({
        next: () => {
          this.isSaving = false;
          this.successMessage = 'Provider schedule updated successfully.';
          this.showForm = false;
          this.editingAvailabilityId = null;
          this.resetForm();
          this.loadSchedules();
        },
        error: (error) => {
          console.error('Schedule update error:', error);
          this.isSaving = false;
          this.errorMessage =
            error.error?.message ||
            error.error?.title ||
            'Unable to update schedule. Please check the entered details.';
        },
      });

      return;
    }

    this.api.post('ProviderAvailability', request).subscribe({
      next: () => {
        this.isSaving = false;
        this.successMessage = 'Provider schedule added successfully.';
        this.showForm = false;
        this.resetForm();
        this.loadSchedules();
      },
      error: (error) => {
        console.error('Schedule creation error:', error);
        this.isSaving = false;
        this.errorMessage =
          error.error?.message ||
          error.error?.title ||
          'Unable to add schedule. Please check the entered details.';
      },
    });
  }

  resetForm(): void {
    this.form = {
      dayOfWeek: 1,
      startTime: '09:00',
      endTime: '13:00',
      slotDurationMinutes: 30,
    };
  }

  get activeSchedules(): number {
    return this.schedules.filter((schedule) => schedule.isActive).length;
  }

  get inactiveSchedules(): number {
    return this.schedules.filter((schedule) => !schedule.isActive).length;
  }

  getDayName(dayOfWeek: number): string {
    return this.days.find((day) => day.value === dayOfWeek)?.name || 'Unknown';
  }

  formatTime(time: string): string {
    if (!time) return '';

    const parts = time.split(':');
    const hours = Number(parts[0]);
    const minutes = Number(parts[1] || '00');

    const date = new Date();
    date.setHours(hours, minutes, 0, 0);

    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
    });
  }
}
