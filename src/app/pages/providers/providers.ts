import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api';

interface Provider {
  providerId: number;
  userId: number;
  fullName: string;
  email: string;
  firstName: string;
  lastName: string;
  specializationId: number;
  specializationName: string;
  licenseNumber: string;
  phone: string;
  isActive: boolean;
  isAccountActive: boolean;
}

@Component({
  selector: 'app-providers',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './providers.html',
  styleUrl: './providers.css',
})
export class Providers implements OnInit {
  providers: Provider[] = [];
  filteredProviders: Provider[] = [];

  isLoading = false;
  errorMessage = '';

  searchTerm = '';
  selectedSpecialization = '';

  // Default: Show only active providers
  selectedStatus = 'Active';

  specializations: string[] = [];

  constructor(private api: ApiService) {}

  ngOnInit(): void {
    this.loadProviders();
  }

  // Provider is active only when both profile and user account are active.
  isProviderActive(provider: Provider): boolean {
    return provider.isActive === true && provider.isAccountActive === true;
  }

  // Total active providers
  get activeProviders(): number {
    return this.providers.filter((provider) => this.isProviderActive(provider)).length;
  }

  // Total inactive providers
  get inactiveProviders(): number {
    return this.providers.filter((provider) => !this.isProviderActive(provider)).length;
  }

  // Load providers
  loadProviders(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.api.get<Provider[]>('Providers').subscribe({
      next: (response) => {
        this.providers = response || [];

        // Get unique specializations
        this.specializations = [
          ...new Set(
            this.providers
              .map((provider) => provider.specializationName)
              .filter((name): name is string => !!name),
          ),
        ];

        this.applyFilters();
        this.isLoading = false;
      },

      error: (error) => {
        console.error('Provider loading error:', error);

        this.errorMessage = error.error?.message || 'Unable to load providers. Please try again.';

        this.isLoading = false;
      },
    });
  }

  // Apply search, specialization and status filters
  applyFilters(): void {
    const search = this.searchTerm.toLowerCase().trim();

    this.filteredProviders = this.providers.filter((provider) => {
      const matchesSearch =
        !search ||
        provider.fullName?.toLowerCase().includes(search) ||
        provider.email?.toLowerCase().includes(search) ||
        provider.phone?.toLowerCase().includes(search) ||
        provider.licenseNumber?.toLowerCase().includes(search) ||
        provider.specializationName?.toLowerCase().includes(search);

      const matchesSpecialization =
        !this.selectedSpecialization || provider.specializationName === this.selectedSpecialization;

      const isActive = this.isProviderActive(provider);

      const matchesStatus =
        this.selectedStatus === 'Active'
          ? isActive
          : this.selectedStatus === 'Inactive'
            ? !isActive
            : true;

      return matchesSearch && matchesSpecialization && matchesStatus;
    });
  }

  // Clear all filters and show active providers
  clearFilters(): void {
    this.searchTerm = '';
    this.selectedSpecialization = '';
    this.selectedStatus = 'Active';

    this.applyFilters();
  }
}
