import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api';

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
  selector: 'app-patient-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './patient-details.html',
  styleUrl: './patient-details.css',
})
export class PatientDetails implements OnInit {
  private api = inject(ApiService);
  private route = inject(ActivatedRoute);

  patient: Patient | null = null;
  isLoading = false;
  errorMessage = '';

  ngOnInit(): void {
    const patientId = Number(this.route.snapshot.paramMap.get('patientId'));

    if (!patientId || patientId <= 0) {
      this.errorMessage = 'Invalid patient ID.';
      return;
    }

    this.loadPatient(patientId);
  }

  loadPatient(patientId: number): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.api.get<Patient>(`Patients/${patientId}`).subscribe({
      next: (response) => {
        this.patient = response;
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Patient details error:', error);

        this.errorMessage = error.error?.message || 'Unable to load patient details.';

        this.isLoading = false;
      },
    });
  }

  get fullName(): string {
    if (!this.patient) return '';

    return `${this.patient.firstName} ${this.patient.lastName}`;
  }
}
