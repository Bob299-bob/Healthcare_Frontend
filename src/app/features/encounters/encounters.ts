import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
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

interface PagedResponse<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
  hasPreviousPage: boolean;
  hasNextPage: boolean;
}

@Component({
  selector: 'app-encounters',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './encounters.html',
  styleUrl: './encounters.css',
})
export class Encounters implements OnInit {
  encounters: Encounter[] = [];
  filteredEncounters: Encounter[] = [];

  isLoading = false;
  errorMessage = '';
  successMessage = '';

  searchText = '';

  currentPage = 1;
  pageSize = 10;
  totalCount = 0;
  totalPages = 0;

  hasPreviousPage = false;
  hasNextPage = false;

  showDetailsModal = false;
  selectedEncounter: Encounter | null = null;

  isProvider = false;

  constructor(
    private api: ApiService,
    private authService: AuthService,
  ) {
    this.isProvider = (this.authService.getRole() || '').toLowerCase() === 'provider';
  }

  ngOnInit(): void {
    this.loadEncounters();
  }

  loadEncounters(): void {
    this.isLoading = true;
    this.errorMessage = '';

    const endpoint =
      `Encounters/paged?pageNumber=${this.currentPage}` + `&pageSize=${this.pageSize}`;

    this.api.get<PagedResponse<Encounter>>(endpoint).subscribe({
      next: (response) => {
        this.encounters = response.items || [];

        this.totalCount = response.totalCount || 0;
        this.totalPages = response.totalPages || 0;

        this.currentPage = response.pageNumber || this.currentPage;
        this.pageSize = response.pageSize || this.pageSize;

        this.hasPreviousPage = response.hasPreviousPage;
        this.hasNextPage = response.hasNextPage;

        this.applySearch();
        this.isLoading = false;
      },
      error: (error) => {
        console.error('Encounter loading error:', error);

        this.encounters = [];
        this.filteredEncounters = [];

        this.isLoading = false;

        this.errorMessage = error.error?.message || 'Unable to load encounters. Please try again.';
      },
    });
  }

  applySearch(): void {
    const search = this.searchText.trim().toLowerCase();

    if (!search) {
      this.filteredEncounters = [...this.encounters];
      return;
    }

    this.filteredEncounters = this.encounters.filter((encounter) => {
      return (
        encounter.encounterId.toString().includes(search) ||
        encounter.appointmentId.toString().includes(search) ||
        encounter.patientName.toLowerCase().includes(search) ||
        encounter.providerName.toLowerCase().includes(search) ||
        encounter.diagnosis.toLowerCase().includes(search) ||
        encounter.status.toLowerCase().includes(search)
      );
    });
  }

  onSearchChange(): void {
    this.applySearch();
  }

  goToPreviousPage(): void {
    if (!this.hasPreviousPage || this.isLoading) return;

    this.currentPage--;
    this.loadEncounters();
  }

  goToNextPage(): void {
    if (!this.hasNextPage || this.isLoading) return;

    this.currentPage++;
    this.loadEncounters();
  }

  changePageSize(): void {
    this.currentPage = 1;
    this.loadEncounters();
  }

  refresh(): void {
    this.searchText = '';
    this.currentPage = 1;
    this.loadEncounters();
  }

  openDetails(encounter: Encounter): void {
    this.selectedEncounter = encounter;
    this.showDetailsModal = true;
  }

  closeDetails(): void {
    this.showDetailsModal = false;
    this.selectedEncounter = null;
  }

  get completedCount(): number {
    return this.encounters.filter((item) => item.status.toLowerCase() === 'completed').length;
  }

  get inProgressCount(): number {
    return this.encounters.filter((item) => item.status.toLowerCase() === 'inprogress').length;
  }

  formatDate(date: string | null): string {
    if (!date) return 'Not scheduled';

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) return 'Not available';

    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      timeZone: 'Asia/Kolkata',
    }).format(parsedDate);
  }

  formatDateTime(date: string): string {
    if (!date) return 'Not available';

    const parsedDate = new Date(date);

    if (isNaN(parsedDate.getTime())) return 'Not available';

    return new Intl.DateTimeFormat('en-IN', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
      timeZone: 'Asia/Kolkata',
    }).format(parsedDate);
  }

  getStatusClass(status: string): string {
    switch (status.toLowerCase()) {
      case 'completed':
        return 'completed';

      case 'inprogress':
        return 'in-progress';

      default:
        return 'default-status';
    }
  }
}
