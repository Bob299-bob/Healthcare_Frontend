import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { ApiService } from '../../core/services/api';
import { AuthService } from '../../core/services/auth';

interface Encounter {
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

interface UpdateEncounterRequest {
  symptoms: string;
  diagnosis: string;
  clinicalNotes: string;
  treatmentPlan: string;
  followUpDate: string | null;
  status: string;
}

interface UpdateEncounterResponse {
  message: string;
  data: Encounter;
}

@Component({
  selector: 'app-encounter-edit',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './encounter-edit.html',
  styleUrl: './encounter-edit.css',
})
export class EncounterEdit implements OnInit {
  encounterId = 0;

  encounter: Encounter | null = null;

  isLoading = false;
  isSaving = false;
  isProvider = false;

  errorMessage = '';
  successMessage = '';

  form = {
    symptoms: '',
    diagnosis: '',
    clinicalNotes: '',
    treatmentPlan: '',
    followUpDate: '',
    status: 'InProgress',
  };

  // Values used directly in encounter-edit.html
  get appointmentId(): number {
    return this.encounter?.appointmentId ?? 0;
  }

  get patientName(): string {
    return this.encounter?.patientName ?? '';
  }

  get providerName(): string {
    return this.encounter?.providerName ?? '';
  }

  constructor(
    private api: ApiService,
    private authService: AuthService,
    private route: ActivatedRoute,
    private router: Router,
  ) {}

  ngOnInit(): void {
    const role = (this.authService.getRole() || '').toLowerCase();

    this.isProvider = role === 'provider';

    if (!this.isProvider) {
      this.router.navigate(['/encounters']);
      return;
    }

    const id = Number(this.route.snapshot.paramMap.get('encounterId'));

    if (!id || id <= 0) {
      this.errorMessage = 'Invalid encounter ID.';
      return;
    }

    this.encounterId = id;
    this.loadEncounter();
  }

  loadEncounter(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.api.get<Encounter>(`Encounters/${this.encounterId}`).subscribe({
      next: (response) => {
        this.encounter = response;

        this.form = {
          symptoms: response.symptoms || '',
          diagnosis: response.diagnosis || '',
          clinicalNotes: response.clinicalNotes || '',
          treatmentPlan: response.treatmentPlan || '',
          followUpDate: response.followUpDate ? response.followUpDate.substring(0, 10) : '',
          status: response.status || 'InProgress',
        };

        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage =
          error?.error?.message || error?.message || 'Unable to load encounter details.';

        this.isLoading = false;
      },
    });
  }

  updateEncounter(): void {
    this.errorMessage = '';
    this.successMessage = '';

    if (!this.encounterId || !this.encounter) {
      this.errorMessage = 'Encounter details are not available.';
      return;
    }

    const symptoms = this.form.symptoms.trim();
    const diagnosis = this.form.diagnosis.trim();
    const clinicalNotes = this.form.clinicalNotes.trim();
    const treatmentPlan = this.form.treatmentPlan.trim();

    if (symptoms.length < 2 || symptoms.length > 2000) {
      this.errorMessage = 'Symptoms must be between 2 and 2000 characters.';
      return;
    }

    if (diagnosis.length < 2 || diagnosis.length > 2000) {
      this.errorMessage = 'Diagnosis must be between 2 and 2000 characters.';
      return;
    }

    if (clinicalNotes.length < 2 || clinicalNotes.length > 5000) {
      this.errorMessage = 'Clinical notes must be between 2 and 5000 characters.';
      return;
    }

    if (treatmentPlan.length < 2 || treatmentPlan.length > 2000) {
      this.errorMessage = 'Treatment plan must be between 2 and 2000 characters.';
      return;
    }

    if (!['InProgress', 'Completed'].includes(this.form.status)) {
      this.errorMessage = 'Please select a valid encounter status.';
      return;
    }

    const request: UpdateEncounterRequest = {
      symptoms,
      diagnosis,
      clinicalNotes,
      treatmentPlan,
      followUpDate: this.form.followUpDate ? `${this.form.followUpDate}T00:00:00` : null,
      status: this.form.status,
    };

    this.isSaving = true;

    this.api.put<UpdateEncounterResponse>(`Encounters/${this.encounterId}`, request).subscribe({
      next: (response) => {
        this.successMessage = response?.message || 'Encounter updated successfully.';

        if (response?.data) {
          this.encounter = response.data;
        }

        this.isSaving = false;
      },
      error: (error) => {
        this.errorMessage =
          error?.error?.message || error?.message || 'Unable to update encounter.';

        this.isSaving = false;
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/encounters']);
  }
}
