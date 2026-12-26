import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { ApiService } from '../../core/services/api';

interface ProviderAppointment {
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

interface ExistingEncounter {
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

interface CreateEncounterRequest {
  appointmentId: number;
  symptoms: string;
  diagnosis: string;
  clinicalNotes: string;
  treatmentPlan: string;
  followUpDate: string | null;
}

interface EncounterResponse {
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

@Component({
  selector: 'app-encounter-create',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './encounter-create.html',
  styleUrl: './encounter-create.css',
})
export class EncounterCreate implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);

  appointments: ProviderAppointment[] = [];
  availableAppointments: ProviderAppointment[] = [];

  isLoading = false;
  isSubmitting = false;

  errorMessage = '';
  successMessage = '';

  selectedAppointmentId = '';

  symptoms = '';
  diagnosis = '';
  clinicalNotes = '';
  treatmentPlan = '';
  followUpDate = '';

  ngOnInit(): void {
    this.loadAppointments();
  }

  loadAppointments(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.api.get<ProviderAppointment[]>('Appointments/provider-appointments').subscribe({
      next: (appointments) => {
        this.appointments = appointments ?? [];
        this.loadExistingEncounters();
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage = error?.error?.message || 'Unable to load provider appointments.';
      },
    });
  }

  private loadExistingEncounters(): void {
    this.api.get<ExistingEncounter[]>('Encounters/my-encounters').subscribe({
      next: (encounters) => {
        const existingAppointmentIds = new Set(
          (encounters ?? []).map((item) => item.appointmentId),
        );

        this.availableAppointments = this.appointments.filter(
          (appointment) =>
            appointment.status?.toLowerCase() === 'completed' &&
            !existingAppointmentIds.has(appointment.appointmentId),
        );

        this.isLoading = false;
      },
      error: (error) => {
        this.isLoading = false;
        this.errorMessage =
          error?.error?.message ||
          'Unable to check existing encounters. Please refresh and try again.';
      },
    });
  }

  get selectedAppointment(): ProviderAppointment | undefined {
    return this.availableAppointments.find(
      (appointment) => appointment.appointmentId === Number(this.selectedAppointmentId),
    );
  }

  submitEncounter(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.selectedAppointmentId) {
      this.errorMessage = 'Please select an appointment.';
      return;
    }

    if (this.symptoms.trim().length < 2 || this.symptoms.trim().length > 2000) {
      this.errorMessage = 'Symptoms must be between 2 and 2000 characters.';
      return;
    }

    if (this.diagnosis.trim().length < 2 || this.diagnosis.trim().length > 2000) {
      this.errorMessage = 'Diagnosis must be between 2 and 2000 characters.';
      return;
    }

    if (this.clinicalNotes.trim().length < 2 || this.clinicalNotes.trim().length > 5000) {
      this.errorMessage = 'Clinical notes must be between 2 and 5000 characters.';
      return;
    }

    if (this.treatmentPlan.trim().length < 2 || this.treatmentPlan.trim().length > 2000) {
      this.errorMessage = 'Treatment plan must be between 2 and 2000 characters.';
      return;
    }

    if (this.followUpDate) {
      const selectedDate = new Date(`${this.followUpDate}T00:00:00`);
      if (Number.isNaN(selectedDate.getTime())) {
        this.errorMessage = 'Please select a valid follow-up date.';
        return;
      }
    }

    const request: CreateEncounterRequest = {
      appointmentId: Number(this.selectedAppointmentId),
      symptoms: this.symptoms.trim(),
      diagnosis: this.diagnosis.trim(),
      clinicalNotes: this.clinicalNotes.trim(),
      treatmentPlan: this.treatmentPlan.trim(),
      followUpDate: this.followUpDate ? `${this.followUpDate}T00:00:00` : null,
    };

    this.isSubmitting = true;

    this.api.post<EncounterResponse>('Encounters', request).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.successMessage = 'Encounter created successfully.';

        setTimeout(() => {
          this.router.navigate(['/encounters']);
        }, 1000);
      },
      error: (error) => {
        this.isSubmitting = false;
        this.errorMessage =
          error?.error?.message || 'Unable to create encounter. Please try again.';
      },
    });
  }

  resetForm(): void {
    this.selectedAppointmentId = '';
    this.symptoms = '';
    this.diagnosis = '';
    this.clinicalNotes = '';
    this.treatmentPlan = '';
    this.followUpDate = '';

    this.errorMessage = '';
    this.successMessage = '';
  }

  goBack(): void {
    this.router.navigate(['/encounters']);
  }

  formatDate(date: string): string {
    return new Date(date).toLocaleString('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      timeZone: 'Asia/Kolkata',
    });
  }
}
