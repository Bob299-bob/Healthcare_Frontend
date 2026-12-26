import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';

import { ApiService } from '../../core/services/api';
import { AuthService } from '../../core/services/auth';

interface Patient {
  patientId: number;
  userId: number;
  firstName: string;
  lastName: string;
  dateOfBirth: string;
  gender: string;
  bloodGroup: string;
  phone: string;
  email: string;
  address: string;
  isActive: boolean;
}

@Component({
  selector: 'app-patients',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './patients.html',
  styleUrl: './patients.css',
})
export class Patients implements OnInit {
  private api = inject(ApiService);
  private auth = inject(AuthService);

  patients: Patient[] = [];
  filteredPatients: Patient[] = [];

  searchTerm = '';
  isLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadPatients();
  }

  // Check Admin and ClinicalStaff permission
  canViewPatients(): boolean {
    const role = this.auth.getRole()?.trim().toLowerCase();

    return role === 'admin' || role === 'clinicalstaff';
  }

  // Load patients according to logged-in role
  loadPatients(): void {
    this.isLoading = true;
    this.errorMessage = '';

    const role = this.auth.getRole()?.trim().toLowerCase();

    if (!role) {
      this.patients = [];
      this.filteredPatients = [];
      this.isLoading = false;
      this.errorMessage = 'Unable to identify your user role. Please log in again.';
      return;
    }

    // Admin and ClinicalStaff
    if (role === 'admin' || role === 'clinicalstaff') {
      this.loadAllPatients();
      return;
    }

    // Patient - Own Profile
    if (role === 'patient') {
      this.loadMyProfile();
      return;
    }

    // Provider - Not Authorized
    if (role === 'provider') {
      this.patients = [];
      this.filteredPatients = [];
      this.isLoading = false;
      this.errorMessage = 'You do not have permission to access the patients list.';
      return;
    }

    this.patients = [];
    this.filteredPatients = [];
    this.isLoading = false;
    this.errorMessage = `Unsupported user role: ${role}`;
  }

  // Admin and ClinicalStaff: Get Active Patients
  private loadAllPatients(): void {
    this.api.get<Patient[]>('Patients').subscribe({
      next: (response) => {
        const allPatients = Array.isArray(response) ? response : [];

        // Show only active patients
        this.patients = allPatients.filter((patient) => patient.isActive === true);

        this.applySearch();
        this.isLoading = false;
      },
      error: (error) => {
        this.handleApiError(error);
      },
    });
  }

  // Patient: Get Own Profile
  private loadMyProfile(): void {
    this.api.get<Patient>('Patients/my-profile').subscribe({
      next: (response) => {
        // Show profile only if active
        this.patients = response && response.isActive === true ? [response] : [];

        this.applySearch();
        this.isLoading = false;

        if (response && response.isActive !== true) {
          this.errorMessage = 'Your patient account is currently inactive.';
        }
      },
      error: (error) => {
        this.handleApiError(error);
      },
    });
  }

  // API Error Handling
  private handleApiError(error: any): void {
    console.error('Patients API Error:', error);

    this.patients = [];
    this.filteredPatients = [];

    if (error.status === 0) {
      this.errorMessage = 'Unable to connect to the server. Please check your internet connection.';
    } else if (error.status === 401) {
      this.errorMessage = 'Your session has expired. Please log in again.';
    } else if (error.status === 403) {
      this.errorMessage = 'You do not have permission to access this information.';
    } else if (error.status === 404) {
      this.errorMessage = error.error?.message || 'Patient profile not found.';
    } else {
      this.errorMessage =
        error.error?.message || error.error?.title || 'Unable to load patients. Please try again.';
    }

    this.isLoading = false;
  }

  // Search Input
  onSearch(event: Event): void {
    const input = event.target as HTMLInputElement;

    this.searchTerm = input.value;
    this.applySearch();
  }

  // Filter Active Patients
  applySearch(): void {
    const term = this.searchTerm.trim().toLowerCase();

    this.filteredPatients = this.patients.filter((patient) => {
      // Inactive patients are never displayed
      if (patient.isActive !== true) {
        return false;
      }

      if (!term) {
        return true;
      }

      const fullName = `${patient.firstName ?? ''} ${patient.lastName ?? ''}`.toLowerCase();

      return (
        fullName.includes(term) ||
        (patient.email ?? '').toLowerCase().includes(term) ||
        (patient.phone ?? '').includes(term) ||
        (patient.bloodGroup ?? '').toLowerCase().includes(term) ||
        (patient.gender ?? '').toLowerCase().includes(term) ||
        String(patient.patientId).includes(term)
      );
    });
  }

  // Get Full Name
  getFullName(patient: Patient): string {
    return `${patient.firstName ?? ''} ${patient.lastName ?? ''}`.trim();
  }

  // Get Active Patients Count
  getActivePatientCount(): number {
    return this.patients.filter((patient) => patient.isActive === true).length;
  }

  // Get Patient Initial
  getPatientInitial(patient: Patient): string {
    return patient.firstName?.charAt(0)?.toUpperCase() || 'P';
  }
}
