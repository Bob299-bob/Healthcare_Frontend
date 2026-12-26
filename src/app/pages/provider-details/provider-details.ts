import { CommonModule } from '@angular/common';
import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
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
}

@Component({
  selector: 'app-provider-details',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './provider-details.html',
  styleUrl: './provider-details.css',
})
export class ProviderDetails implements OnInit {
  provider: Provider | null = null;
  isLoading = true;
  errorMessage = '';

  constructor(
    private route: ActivatedRoute,
    private api: ApiService,
  ) {}

  ngOnInit(): void {
    const providerId = Number(this.route.snapshot.paramMap.get('providerId'));

    if (!providerId || providerId <= 0) {
      this.errorMessage = 'Invalid provider ID.';
      this.isLoading = false;
      return;
    }

    this.loadProvider(providerId);
  }

  loadProvider(providerId: number): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.api.get<Provider>(`Providers/${providerId}`).subscribe({
      next: (response) => {
        this.provider = response;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Unable to load provider details.';
        this.isLoading = false;
      },
    });
  }
}
