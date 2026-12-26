import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterModule } from '@angular/router';
import { ClinicalStaff, ClinicalStaffService } from '../../services/clinical-staff';

@Component({
  selector: 'app-clinical-staff-list',
  standalone: true,
  imports: [CommonModule, RouterModule],
  templateUrl: './clinical-staff-list.html',
  styleUrl: './clinical-staff-list.css',
})
export class ClinicalStaffListComponent implements OnInit {
  private service = inject(ClinicalStaffService);
  private router = inject(Router);

  staff: ClinicalStaff[] = [];
  loading = false;
  errorMessage = '';

  pageNumber = 1;
  pageSize = 10;
  totalPages = 0;
  totalCount = 0;

  ngOnInit(): void {
    this.loadStaff();
  }

  loadStaff(): void {
    this.loading = true;
    this.errorMessage = '';

    this.service.getPaged(this.pageNumber, this.pageSize).subscribe({
      next: (response) => {
        this.staff = response.items ?? [];
        this.pageNumber = response.pageNumber;
        this.pageSize = response.pageSize;
        this.totalPages = response.totalPages;
        this.totalCount = response.totalCount;
        this.loading = false;
      },
      error: (error) => {
        this.loading = false;
        this.errorMessage = error.error?.message || 'Unable to load clinical staff.';
      },
    });
  }

  addStaff(): void {
    this.router.navigate(['/admin/clinical-staff/add']);
  }

  viewStaff(staffId: number): void {
    this.router.navigate(['/admin/clinical-staff', staffId]);
  }

  previousPage(): void {
    if (this.pageNumber > 1) {
      this.pageNumber--;
      this.loadStaff();
    }
  }

  nextPage(): void {
    if (this.pageNumber < this.totalPages) {
      this.pageNumber++;
      this.loadStaff();
    }
  }

  refresh(): void {
    this.loadStaff();
  }
}
