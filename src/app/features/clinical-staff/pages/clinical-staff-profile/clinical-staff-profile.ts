import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ClinicalStaff, ClinicalStaffService } from '../../services/clinical-staff';

@Component({
  selector: 'app-clinical-staff-profile',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './clinical-staff-profile.html',
  styleUrl: './clinical-staff-profile.css',
})
export class ClinicalStaffProfileComponent implements OnInit {
  private service = inject(ClinicalStaffService);

  staff: ClinicalStaff | null = null;
  loading = false;
  errorMessage = '';

  ngOnInit(): void {
    this.loadProfile();
  }

  loadProfile(): void {
    this.loading = true;
    this.errorMessage = '';

    this.service.getMyProfile().subscribe({
      next: (response) => {
        this.staff = response;
        this.loading = false;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Unable to load your profile.';
        this.loading = false;
      },
    });
  }
}
