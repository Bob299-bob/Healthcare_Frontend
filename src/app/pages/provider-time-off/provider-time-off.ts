import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { OverlayModule } from '@angular/cdk/overlay';

import { ApiService } from '../../core/services/api';
import { AuthService } from '../../core/services/auth';

interface ProviderTimeOffRequest {
  providerTimeOffId: number;
  providerId: number;
  startDateTime: string;
  endDateTime: string;
  reason: string | null;
  isApproved: boolean;
  showReviewOptions?: boolean;
}

interface CreateTimeOffRequest {
  startDateTime: string;
  endDateTime: string;
  reason: string | null;
}

@Component({
  selector: 'app-provider-time-off',
  standalone: true,
  imports: [CommonModule, FormsModule, OverlayModule],
  templateUrl: './provider-time-off.html',
  styleUrl: './provider-time-off.css',
})
export class ProviderTimeOff implements OnInit {
  providerId = 1;

  requests: ProviderTimeOffRequest[] = [];

  isLoading = false;
  isUpdating = false;

  successMessage = '';
  errorMessage = '';

  role = '';

  // Create request form
  showRequestForm = false;

  newRequest: CreateTimeOffRequest = {
    startDateTime: '',
    endDateTime: '',
    reason: '',
  };

  showReviewConfirm = false;
  selectedRequest: ProviderTimeOffRequest | null = null;
  pendingApproval: boolean | null = null;

  constructor(
    private api: ApiService,
    private auth: AuthService,
  ) {}

  ngOnInit(): void {
    this.role = (this.auth.getRole() || '').trim().toLowerCase();
    this.loadRequests();
  }

  // Role checks
  get isAdmin(): boolean {
    return this.role === 'admin';
  }

  get isProvider(): boolean {
    return this.role === 'provider';
  }

  get isClinicalStaff(): boolean {
    return this.role === 'clinicalstaff';
  }

  get canViewAnyProviderTimeOff(): boolean {
    return this.isAdmin || this.isClinicalStaff;
  }

  // Load requests according to logged-in user's role
  loadRequests(): void {
    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    let endpoint = '';

    if (this.isProvider) {
      endpoint = 'ProviderAvailability/my-time-off';
    } else if (this.canViewAnyProviderTimeOff) {
      if (!Number.isInteger(this.providerId) || this.providerId < 1) {
        this.isLoading = false;
        this.errorMessage = 'Please enter a valid Provider ID.';
        return;
      }

      endpoint = `ProviderAvailability/provider/${this.providerId}/time-off`;
    } else {
      this.isLoading = false;
      this.requests = [];
      this.errorMessage = 'You do not have permission to view time-off requests.';
      return;
    }

    this.api.get<ProviderTimeOffRequest[]>(endpoint).subscribe({
      next: (response) => {
        this.requests = (response || []).map((request) => ({
          ...request,
          showReviewOptions: false,
        }));

        if (this.isProvider && this.requests.length > 0) {
          this.providerId = this.requests[0].providerId;
        }

        this.isLoading = false;
      },

      error: (error) => {
        this.requests = [];
        this.isLoading = false;

        console.error('Time-off loading error:', error);

        if (error.status === 401) {
          this.errorMessage = 'Your session has expired. Please login again.';
        } else if (error.status === 403) {
          this.errorMessage = 'You are not authorized to view these time-off requests.';
        } else if (error.status === 404) {
          this.errorMessage = error.error?.message || 'Provider profile not found.';
        } else {
          this.errorMessage = error.error?.message || 'Unable to load time-off requests.';
        }
      },
    });
  }

  // Open Provider request form
  openRequestForm(): void {
    if (!this.isProvider || this.isUpdating) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';
    this.showRequestForm = true;
  }

  // Close Provider request form
  closeRequestForm(): void {
    if (this.isUpdating) {
      return;
    }

    this.showRequestForm = false;
    this.resetRequestForm();
  }

  // Reset form fields
  resetRequestForm(): void {
    this.newRequest = {
      startDateTime: '',
      endDateTime: '',
      reason: '',
    };
  }

  // Submit Provider's own time-off request
  submitTimeOffRequest(): void {
    if (!this.isProvider || this.isUpdating) {
      return;
    }

    this.errorMessage = '';
    this.successMessage = '';

    const startDateTime = this.newRequest.startDateTime;
    const endDateTime = this.newRequest.endDateTime;
    const reason = this.newRequest.reason?.trim() || '';

    if (!startDateTime || !endDateTime) {
      this.errorMessage = 'Please select both start and end date/time.';
      return;
    }

    if (new Date(endDateTime).getTime() <= new Date(startDateTime).getTime()) {
      this.errorMessage = 'End date and time must be after the start date and time.';
      return;
    }

    if (reason.length > 500) {
      this.errorMessage = 'Reason cannot exceed 500 characters.';
      return;
    }

    const payload: CreateTimeOffRequest = {
      startDateTime,
      endDateTime,
      reason: reason || null,
    };

    this.isUpdating = true;

    this.api.post<unknown>('ProviderAvailability/my-time-off', payload).subscribe({
      next: () => {
        this.isUpdating = false;
        this.showRequestForm = false;
        this.resetRequestForm();

        this.loadRequests();

        this.successMessage = 'Time-off request submitted successfully.';
      },

      error: (error) => {
        this.isUpdating = false;

        console.error('Time-off submission error:', error);

        this.errorMessage =
          error.error?.message || error.error || 'Unable to submit time-off request.';
      },
    });
  }

  // Open or close review dropdown
  toggleReviewMenu(request: ProviderTimeOffRequest): void {
    if (!this.isAdmin || this.isUpdating || request.isApproved || this.showReviewConfirm) {
      return;
    }

    this.requests.forEach((item) => {
      if (item !== request) {
        item.showReviewOptions = false;
      }
    });

    request.showReviewOptions = !request.showReviewOptions;
  }

  closeReviewMenu(request: ProviderTimeOffRequest): void {
    request.showReviewOptions = false;
  }

  // Open custom confirmation popup
  reviewRequest(request: ProviderTimeOffRequest, isApproved: boolean): void {
    if (!this.isAdmin || this.isUpdating || request.isApproved) {
      return;
    }

    this.closeReviewMenu(request);

    this.selectedRequest = request;
    this.pendingApproval = isApproved;
    this.showReviewConfirm = true;

    this.successMessage = '';
    this.errorMessage = '';
  }

  // Close custom confirmation popup
  closeReviewConfirm(): void {
    if (this.isUpdating) {
      return;
    }

    this.showReviewConfirm = false;
    this.selectedRequest = null;
    this.pendingApproval = null;
  }

  // Confirm approval or rejection
  confirmReview(): void {
    if (
      !this.isAdmin ||
      !this.selectedRequest ||
      this.pendingApproval === null ||
      this.isUpdating
    ) {
      return;
    }

    const request = this.selectedRequest;
    const isApproved = this.pendingApproval;

    this.isUpdating = true;
    this.errorMessage = '';
    this.successMessage = '';

    this.api
      .put(
        `ProviderAvailability/time-off/${request.providerTimeOffId}/review?isApproved=${isApproved}`,
        {},
      )
      .subscribe({
        next: () => {
          this.isUpdating = false;

          request.isApproved = isApproved;
          request.showReviewOptions = false;

          this.showReviewConfirm = false;
          this.selectedRequest = null;
          this.pendingApproval = null;

          if (isApproved) {
            this.successMessage = 'Time-off request approved successfully.';
          } else {
            this.successMessage =
              'Time-off request rejected successfully. You can review it again.';
          }
        },

        error: (error) => {
          this.isUpdating = false;

          console.error('Review error:', error);

          this.errorMessage = error.error?.message || 'Unable to update time-off request.';
        },
      });
  }

  // Summary calculations
  get totalRequests(): number {
    return this.requests.length;
  }

  get pendingCount(): number {
    return this.requests.filter((request) => !request.isApproved).length;
  }

  get approvedCount(): number {
    return this.requests.filter((request) => request.isApproved).length;
  }
}
