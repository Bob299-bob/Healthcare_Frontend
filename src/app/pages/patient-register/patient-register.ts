import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api';

interface PatientRegistrationRequest {
  fullName: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  phone: string;
  address: string;
}

interface ApiResponse {
  success?: boolean;
  message?: string;
}

@Component({
  selector: 'app-patient-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './patient-register.html',
  styleUrl: './patient-register.css',
})
export class PatientRegister {
  private api = inject(ApiService);
  private router = inject(Router);

  isLoading = false;
  errorMessage = '';
  successMessage = '';

  patient: PatientRegistrationRequest = {
    fullName: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    dateOfBirth: '',
    gender: '',
    bloodGroup: '',
    phone: '',
    address: '',
  };

  registerPatient(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (this.isLoading) return;

    if (
      !this.patient.fullName.trim() ||
      !this.patient.email.trim() ||
      !this.patient.password ||
      !this.patient.firstName.trim() ||
      !this.patient.lastName.trim() ||
      !this.patient.dateOfBirth ||
      !this.patient.gender ||
      !this.patient.phone.trim()
    ) {
      this.errorMessage = 'Please fill in all required fields.';
      return;
    }

    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(this.patient.email.trim())) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }

    if (this.patient.password.length < 8 || this.patient.password.length > 72) {
      this.errorMessage = 'Password must contain 8 to 72 characters.';
      return;
    }

    const phonePattern = /^\+?[0-9\s-]{7,20}$/;

    if (!phonePattern.test(this.patient.phone.trim())) {
      this.errorMessage = 'Please enter a valid phone number.';
      return;
    }

    const selectedDate = new Date(this.patient.dateOfBirth);
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    if (isNaN(selectedDate.getTime()) || selectedDate > today) {
      this.errorMessage = 'Please select a valid date of birth.';
      return;
    }

    const request: PatientRegistrationRequest = {
      ...this.patient,
      fullName: this.patient.fullName.trim(),
      email: this.patient.email.trim(),
      firstName: this.patient.firstName.trim(),
      lastName: this.patient.lastName.trim(),
      phone: this.patient.phone.trim(),
      address: this.patient.address.trim(),
    };

    this.isLoading = true;

    this.api.post<ApiResponse>('Patients/register', request).subscribe({
      next: (response) => {
        this.isLoading = false;
        this.successMessage = response?.message || 'Patient registered successfully.';

        setTimeout(() => {
          this.router.navigate(['/patients']);
        }, 1200);
      },

      error: (error) => {
        console.error('Patient registration error:', error);

        this.errorMessage =
          error.error?.message ||
          error.error?.title ||
          'Unable to register patient. Please try again.';

        this.isLoading = false;
      },
    });
  }
}
