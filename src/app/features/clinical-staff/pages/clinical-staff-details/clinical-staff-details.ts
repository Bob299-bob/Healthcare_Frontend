import { Component, inject, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router } from '@angular/router';

import { ClinicalStaff, ClinicalStaffService } from '../../services/clinical-staff';

@Component({
  selector: 'app-clinical-staff-details',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './clinical-staff-details.html',
  styleUrl: './clinical-staff-details.css',
})
export class ClinicalStaffDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private router = inject(Router);
  private staffService = inject(ClinicalStaffService);

  staff: ClinicalStaff | null = null;
  isLoading = true;
  errorMessage = '';

  ngOnInit(): void {
    const staffId = Number(this.route.snapshot.paramMap.get('staffId'));

    if (!Number.isInteger(staffId) || staffId <= 0) {
      this.errorMessage = 'Invalid clinical staff ID.';
      this.isLoading = false;
      return;
    }

    this.loadStaffDetails(staffId);
  }

  private loadStaffDetails(staffId: number): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.staffService.getById(staffId).subscribe({
      next: (response) => {
        this.staff = response;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage =
          error?.error?.message ||
          error?.error?.title ||
          'Unable to load clinical staff details. Please try again.';

        this.isLoading = false;
      },
    });
  }

  goBack(): void {
    this.router.navigate(['/admin/clinical-staff']);
  }
}
