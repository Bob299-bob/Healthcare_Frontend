import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { ApiService } from '../../core/services/api';

@Component({
  selector: 'app-provider-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './provider-register.html',
  styleUrl: './provider-register.css',
})
export class ProviderRegister {
  isLoading = false;
  errorMessage = '';
  successMessage = '';

  provider = {
    fullName: '',
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    specializationId: 0,
    licenseNumber: '',
    phone: '',
  };

  constructor(
    private api: ApiService,
    private router: Router,
  ) {}

  registerProvider(): void {
    this.errorMessage = '';
    this.successMessage = '';

    // Required field validation
    if (
      !this.provider.fullName.trim() ||
      !this.provider.email.trim() ||
      !this.provider.password ||
      !this.provider.firstName.trim() ||
      !this.provider.lastName.trim() ||
      !this.provider.licenseNumber.trim()
    ) {
      this.errorMessage = 'Please fill in all required fields.';
      return;
    }

    // Full Name validation
    if (this.provider.fullName.trim().length < 2 || this.provider.fullName.trim().length > 150) {
      this.errorMessage = 'Full name must be between 2 and 150 characters.';
      return;
    }

    // Email validation
    const emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

    if (!emailPattern.test(this.provider.email.trim())) {
      this.errorMessage = 'Please enter a valid email address.';
      return;
    }

    // Password validation
    if (this.provider.password.length < 8 || this.provider.password.length > 72) {
      this.errorMessage = 'Password must be between 8 and 72 characters.';
      return;
    }

    // First Name validation
    if (this.provider.firstName.trim().length < 2 || this.provider.firstName.trim().length > 75) {
      this.errorMessage = 'First name must be between 2 and 75 characters.';
      return;
    }

    // Last Name validation
    if (this.provider.lastName.trim().length < 2 || this.provider.lastName.trim().length > 75) {
      this.errorMessage = 'Last name must be between 2 and 75 characters.';
      return;
    }

    // Specialization validation
    if (!Number.isInteger(this.provider.specializationId) || this.provider.specializationId < 1) {
      this.errorMessage = 'Please enter a valid specialization ID.';
      return;
    }

    // License validation
    if (
      this.provider.licenseNumber.trim().length < 3 ||
      this.provider.licenseNumber.trim().length > 50
    ) {
      this.errorMessage = 'License number must be between 3 and 50 characters.';
      return;
    }

    // Phone validation (optional)
    if (
      this.provider.phone.trim().length > 20 ||
      (this.provider.phone.trim() && !/^[+0-9()\s-]+$/.test(this.provider.phone.trim()))
    ) {
      this.errorMessage = 'Please enter a valid phone number.';
      return;
    }

    // Request matching backend DTO
    const request = {
      fullName: this.provider.fullName.trim(),
      email: this.provider.email.trim(),
      password: this.provider.password,
      firstName: this.provider.firstName.trim(),
      lastName: this.provider.lastName.trim(),
      specializationId: this.provider.specializationId,
      licenseNumber: this.provider.licenseNumber.trim(),
      phone: this.provider.phone.trim() || null,
    };

    this.isLoading = true;

    this.api.post('Providers/register', request).subscribe({
      next: () => {
        this.isLoading = false;
        this.successMessage = 'Provider registered successfully.';

        setTimeout(() => {
          this.router.navigate(['/providers']);
        }, 1200);
      },

      error: (error) => {
        console.error('Provider registration error:', error);

        this.isLoading = false;

        this.errorMessage =
          error.error?.message ||
          error.error?.title ||
          'Unable to register provider. Please try again.';
      },
    });
  }

  resetForm(): void {
    this.provider = {
      fullName: '',
      email: '',
      password: '',
      firstName: '',
      lastName: '',
      specializationId: 0,
      licenseNumber: '',
      phone: '',
    };

    this.errorMessage = '';
    this.successMessage = '';
  }
}
