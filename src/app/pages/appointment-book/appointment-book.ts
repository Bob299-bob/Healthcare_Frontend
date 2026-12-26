import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';

import { ApiService } from '../../core/services/api';
import { AuthService } from '../../core/services/auth';

interface Provider {
  providerId: number;
  fullName: string;
  specializationName: string;
  isActive: boolean;
  isAccountActive?: boolean;
}

interface Patient {
  patientId: number;
  firstName: string;
  lastName: string;
  email: string;
  isActive: boolean;
  isAccountActive?: boolean;
}

interface AvailableSlot {
  startDateTime: string;
  endDateTime: string;
  displayTime: string;
  durationMinutes: number;
}

interface CreateAppointmentRequest {
  providerId: number;
  appointmentDateTime: string;
  durationMinutes: number;
  appointmentType: string;
  reasonForVisit: string;
  patientId?: number;
}

@Component({
  selector: 'app-appointment-book',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './appointment-book.html',
  styleUrl: './appointment-book.css',
})
export class AppointmentBook implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);
  private router = inject(Router);

  role = '';

  providers: Provider[] = [];
  patients: Patient[] = [];
  availableSlots: AvailableSlot[] = [];

  isLoadingProviders = false;
  isLoadingPatients = false;
  isLoadingSlots = false;
  isSubmitting = false;

  errorMessage = '';
  successMessage = '';

  providerId = 0;
  patientId = 0;

  appointmentDate = '';
  selectedSlot = '';

  appointmentType = 'Regular';
  reasonForVisit = '';

  minDate = '';

  ngOnInit(): void {
    this.role = this.auth.getRole()?.trim().toLowerCase() ?? '';

    const today = new Date();

    this.minDate = this.formatDate(today);
    this.appointmentDate = this.minDate;

    this.loadProviders();

    if (this.role === 'clinicalstaff') {
      this.loadPatients();
    }
  }

  get isClinicalStaff(): boolean {
    return this.role === 'clinicalstaff';
  }

  private formatDate(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  // Check provider profile and account status
  private isProviderActive(provider: Provider): boolean {
    return provider.isActive === true && provider.isAccountActive !== false;
  }

  // Check patient status
  private isPatientActive(patient: Patient): boolean {
    return patient.isActive === true && patient.isAccountActive !== false;
  }

  // Load only active providers
  loadProviders(): void {
    this.isLoadingProviders = true;
    this.errorMessage = '';

    this.api.get<Provider[]>('Providers').subscribe({
      next: (response) => {
        const allProviders = Array.isArray(response) ? response : [];

        this.providers = allProviders.filter((provider) => this.isProviderActive(provider));

        // Reset selected provider if it is no longer available
        if (
          this.providerId &&
          !this.providers.some((provider) => provider.providerId === Number(this.providerId))
        ) {
          this.providerId = 0;
          this.availableSlots = [];
          this.selectedSlot = '';
        }

        this.isLoadingProviders = false;
      },
      error: (error) => {
        this.isLoadingProviders = false;

        this.errorMessage = error.error?.message || 'Unable to load providers.';
      },
    });
  }

  // Load only active patients for ClinicalStaff
  loadPatients(): void {
    this.isLoadingPatients = true;

    this.api.get<Patient[]>('Patients').subscribe({
      next: (response) => {
        const allPatients = Array.isArray(response) ? response : [];

        this.patients = allPatients.filter((patient) => this.isPatientActive(patient));

        if (
          this.patientId &&
          !this.patients.some((patient) => patient.patientId === Number(this.patientId))
        ) {
          this.patientId = 0;
        }

        this.isLoadingPatients = false;
      },
      error: (error) => {
        this.isLoadingPatients = false;

        this.errorMessage = error.error?.message || 'Unable to load patients.';
      },
    });
  }

  onProviderChange(): void {
    this.availableSlots = [];
    this.selectedSlot = '';

    if (this.providerId && this.appointmentDate) {
      this.loadAvailableSlots();
    }
  }

  onDateChange(): void {
    this.availableSlots = [];
    this.selectedSlot = '';

    if (this.providerId && this.appointmentDate) {
      this.loadAvailableSlots();
    }
  }

  loadAvailableSlots(): void {
    if (!this.providerId || !this.appointmentDate) {
      return;
    }

    this.isLoadingSlots = true;
    this.errorMessage = '';

    this.api
      .get<AvailableSlot[]>('Appointments/available-slots', {
        providerId: this.providerId,
        date: this.appointmentDate,
      })
      .subscribe({
        next: (response) => {
          this.availableSlots = Array.isArray(response) ? response : [];
          this.isLoadingSlots = false;
        },
        error: (error) => {
          this.availableSlots = [];
          this.isLoadingSlots = false;

          this.errorMessage = error.error?.message || 'Unable to load available slots.';
        },
      });
  }

  selectSlot(slot: AvailableSlot): void {
    this.selectedSlot = slot.startDateTime;
  }

  submitAppointment(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.providerId) {
      this.errorMessage = 'Please select a provider.';
      return;
    }

    // Verify selected provider is still in active list
    const selectedProvider = this.providers.find(
      (provider) => provider.providerId === Number(this.providerId),
    );

    if (!selectedProvider || !this.isProviderActive(selectedProvider)) {
      this.errorMessage = 'Selected provider is inactive. Please select another provider.';
      this.providerId = 0;
      this.availableSlots = [];
      this.selectedSlot = '';
      return;
    }

    if (this.isClinicalStaff && !this.patientId) {
      this.errorMessage = 'Please select a patient.';
      return;
    }

    // Verify selected patient is still in active list
    if (this.isClinicalStaff) {
      const selectedPatient = this.patients.find(
        (patient) => patient.patientId === Number(this.patientId),
      );

      if (!selectedPatient || !this.isPatientActive(selectedPatient)) {
        this.errorMessage = 'Selected patient is inactive. Please select another patient.';
        this.patientId = 0;
        return;
      }
    }

    if (!this.selectedSlot) {
      this.errorMessage = 'Please select an available time slot.';
      return;
    }

    if (!this.reasonForVisit.trim() || this.reasonForVisit.trim().length < 5) {
      this.errorMessage = 'Reason must be at least 5 characters.';
      return;
    }

    if (this.reasonForVisit.trim().length > 500) {
      this.errorMessage = 'Reason cannot exceed 500 characters.';
      return;
    }

    const selectedSlot = this.availableSlots.find(
      (slot) => slot.startDateTime === this.selectedSlot,
    );

    if (!selectedSlot) {
      this.errorMessage = 'Selected time slot is no longer available. Please select another slot.';
      return;
    }

    const request: CreateAppointmentRequest = {
      providerId: Number(this.providerId),
      appointmentDateTime: this.selectedSlot,
      durationMinutes: selectedSlot.durationMinutes ?? 30,
      appointmentType: this.appointmentType,
      reasonForVisit: this.reasonForVisit.trim(),
    };

    if (this.isClinicalStaff) {
      request.patientId = Number(this.patientId);
    }

    this.isSubmitting = true;

    this.api.post<any>('Appointments/book', request).subscribe({
      next: (response) => {
        this.isSubmitting = false;

        this.successMessage = response?.message || 'Appointment booked successfully.';

        setTimeout(() => {
          this.router.navigate(['/appointments']);
        }, 1500);
      },

      error: (error) => {
        this.isSubmitting = false;

        this.errorMessage =
          error.error?.message ||
          error.error?.title ||
          'Unable to book appointment. Please try again.';
      },
    });
  }
}
