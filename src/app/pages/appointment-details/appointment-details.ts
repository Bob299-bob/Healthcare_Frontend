import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { ApiService } from '../../core/services/api';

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

interface RescheduleRequest {
  newAppointmentDateTime: string;
  reason: string | null;
}

interface AvailableSlot {
  startDateTime: string;
  endDateTime: string;
  displayTime: string;
  durationMinutes: number;
}

@Component({
  selector: 'app-appointment-details',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './appointment-details.html',
  styleUrl: './appointment-details.css',
})
export class AppointmentDetails implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);
  private router = inject(Router);

  appointment: Appointment | null = null;

  isLoading = false;
  isSubmitting = false;

  errorMessage = '';
  successMessage = '';

  showCancelForm = false;
  showRescheduleForm = false;

  cancellationReason = '';
  rescheduleReason = '';

  selectedDate = '';

  availableSlots: AvailableSlot[] = [];
  selectedSlot: AvailableSlot | null = null;

  isLoadingSlots = false;
  slotErrorMessage = '';

  ngOnInit(): void {
    this.route.paramMap.subscribe((params) => {
      const id = Number(params.get('appointmentId'));

      if (!Number.isInteger(id) || id <= 0) {
        this.errorMessage = 'Invalid appointment ID.';
        return;
      }

      this.loadAppointment(id);
    });
  }

  // Load appointment details.
  loadAppointment(id: number): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.api.get<Appointment>(`Appointments/${id}`).subscribe({
      next: (response) => {
        this.appointment = response;
        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;

        this.errorMessage = error.error?.message || 'Unable to load appointment details.';
      },
    });
  }

  // Check whether appointment can be modified.
  get canModifyAppointment(): boolean {
    return this.appointment?.status?.toLowerCase() === 'scheduled';
  }

  // Parse API datetime consistently as UTC.
  private parseApiUtcDate(value: string): Date | null {
    if (!value) {
      return null;
    }

    const hasTimezone = /(?:Z|[+-]\d{2}:\d{2})$/i.test(value);

    const date = new Date(hasTimezone ? value : `${value}Z`);

    return Number.isNaN(date.getTime()) ? null : date;
  }

  // Format date in IST.
  formatIstDate(value: string): string {
    const date = this.parseApiUtcDate(value);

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

  // Format time in IST.
  formatIstTime(value: string): string {
    const date = this.parseApiUtcDate(value);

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

  // Format appointment start and end time in IST.
  formatAppointmentTime(): string {
    if (!this.appointment) {
      return '';
    }

    const start = this.formatIstTime(this.appointment.appointmentDateTime);

    const end = this.formatIstTime(this.appointment.appointmentEndDateTime);

    if (!start || !end) {
      return '';
    }

    return `${start} - ${end}`;
  }

  // Open custom cancellation popup.
  openCancelForm(): void {
    if (!this.appointment || !this.canModifyAppointment || this.isSubmitting) {
      return;
    }

    this.showCancelForm = true;
    this.showRescheduleForm = false;

    this.cancellationReason = '';

    this.errorMessage = '';
    this.successMessage = '';
  }

  // Open custom reschedule popup.
  openRescheduleForm(): void {
    if (!this.appointment || !this.canModifyAppointment || this.isSubmitting) {
      return;
    }

    this.showRescheduleForm = true;
    this.showCancelForm = false;

    this.selectedDate = this.toDateTimeLocal(this.appointment.appointmentDateTime).slice(0, 10);

    this.availableSlots = [];
    this.selectedSlot = null;

    this.rescheduleReason = '';

    this.errorMessage = '';
    this.successMessage = '';
    this.slotErrorMessage = '';

    this.loadAvailableSlots();
  }

  // Date changed.
  onDateChange(): void {
    this.selectedSlot = null;
    this.availableSlots = [];
    this.slotErrorMessage = '';

    if (this.selectedDate) {
      this.loadAvailableSlots();
    }
  }

  // Load available slots.
  loadAvailableSlots(): void {
    if (!this.appointment || !this.selectedDate) {
      return;
    }

    const providerId = this.appointment.providerId;
    const appointmentId = this.appointment.appointmentId;

    const endpoint =
      `Appointments/available-slots` +
      `?providerId=${providerId}` +
      `&date=${this.selectedDate}` +
      `&excludeAppointmentId=${appointmentId}`;

    this.isLoadingSlots = true;
    this.slotErrorMessage = '';

    this.availableSlots = [];
    this.selectedSlot = null;

    this.api.get<AvailableSlot[]>(endpoint).subscribe({
      next: (response) => {
        this.availableSlots = response || [];
        this.isLoadingSlots = false;

        if (this.availableSlots.length === 0) {
          this.slotErrorMessage = 'No available slots for this date. Please select another date.';
        }
      },
      error: (error) => {
        this.isLoadingSlots = false;

        this.slotErrorMessage = error.error?.message || 'Unable to load available slots.';
      },
    });
  }

  // Select available slot.
  selectSlot(slot: AvailableSlot): void {
    this.selectedSlot = slot;
    this.errorMessage = '';
  }

  // Display slot time in IST.
  formatSlot(slot: AvailableSlot): string {
    if (slot.displayTime) {
      return slot.displayTime;
    }

    return this.formatIstTime(slot.startDateTime) + ' - ' + this.formatIstTime(slot.endDateTime);
  }

  // Cancel appointment using custom popup.
  cancelAppointment(): void {
    if (!this.appointment || this.isSubmitting) {
      return;
    }

    const reason = this.cancellationReason.trim();

    if (reason.length < 5 || reason.length > 500) {
      this.errorMessage = 'Cancellation reason must be between 5 and 500 characters.';
      return;
    }

    const id = this.appointment.appointmentId;

    this.isSubmitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.api
      .put(`Appointments/${id}/cancel`, {
        cancellationReason: reason,
      })
      .subscribe({
        next: () => {
          this.isSubmitting = false;

          this.showCancelForm = false;
          this.cancellationReason = '';

          this.successMessage = 'Appointment cancelled successfully.';

          this.loadAppointment(id);
        },
        error: (error) => {
          this.isSubmitting = false;

          this.errorMessage = error.error?.message || 'Unable to cancel appointment.';
        },
      });
  }

  // Reschedule appointment.
  rescheduleAppointment(): void {
    if (!this.appointment || this.isSubmitting) {
      return;
    }

    if (!this.selectedDate) {
      this.errorMessage = 'Please select an appointment date.';
      return;
    }

    if (!this.selectedSlot) {
      this.errorMessage = 'Please select an available time slot.';
      return;
    }

    const utcDateTime = this.selectedSlot.startDateTime;
    const selectedUtcDate = new Date(utcDateTime);

    if (Number.isNaN(selectedUtcDate.getTime()) || selectedUtcDate.getTime() <= Date.now()) {
      this.errorMessage = 'Please select a future appointment slot.';
      return;
    }

    const id = this.appointment.appointmentId;

    const request: RescheduleRequest = {
      newAppointmentDateTime: utcDateTime,
      reason: this.rescheduleReason.trim() || null,
    };

    this.isSubmitting = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.api.put(`Appointments/${id}/reschedule`, request).subscribe({
      next: () => {
        this.isSubmitting = false;

        this.showRescheduleForm = false;

        this.selectedSlot = null;
        this.availableSlots = [];
        this.selectedDate = '';
        this.rescheduleReason = '';

        this.successMessage = 'Appointment rescheduled successfully.';

        this.loadAppointment(id);
      },
      error: (error) => {
        this.isSubmitting = false;

        this.errorMessage = error.error?.message || 'Unable to reschedule appointment.';
      },
    });
  }

  // API UTC datetime -> IST datetime-local.
  private toDateTimeLocal(value: string): string {
    const date = this.parseApiUtcDate(value);

    if (!date) {
      return '';
    }

    const istMilliseconds = date.getTime() + 330 * 60 * 1000;

    return new Date(istMilliseconds).toISOString().slice(0, 16);
  }

  // Minimum selectable date in IST.
  get minimumDate(): string {
    const now = new Date();

    const istDate = new Date(now.getTime() + 330 * 60 * 1000);

    return istDate.toISOString().slice(0, 10);
  }

  // Close custom popups.
  closeForms(): void {
    if (this.isSubmitting) {
      return;
    }

    this.showCancelForm = false;
    this.showRescheduleForm = false;

    this.errorMessage = '';
    this.slotErrorMessage = '';
  }

  // Navigate back.
  goBack(): void {
    this.router.navigate(['/appointments']);
  }
}
