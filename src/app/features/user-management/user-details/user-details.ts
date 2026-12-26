import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { ApiService } from '../../../core/services/api';

interface UserDetails {
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  roleName: string;
  isActive: boolean;
  createdAt: string;
}

interface UpdateUserResponse {
  message: string;
  user: UserDetails;
}

@Component({
  selector: 'app-user-details',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './user-details.html',
  styleUrl: './user-details.css',
})
export class UserDetailsComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private api = inject(ApiService);

  user: UserDetails | null = null;

  isLoading = false;
  isSaving = false;
  isEditMode = false;

  errorMessage = '';
  successMessage = '';

  editForm = {
    fullName: '',
    email: '',
    phone: '',
  };

  private userId = 0;

  ngOnInit(): void {
    this.userId = Number(this.route.snapshot.paramMap.get('userId'));

    if (!this.userId || this.userId <= 0) {
      this.errorMessage = 'Invalid user ID.';
      return;
    }

    this.loadUser();
  }

  loadUser(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.api.get<UserDetails>(`UserManagement/${this.userId}`).subscribe({
      next: (response) => {
        this.user = response;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Unable to load user details.';
        this.isLoading = false;
      },
    });
  }

  startEdit(): void {
    if (!this.user) return;

    this.editForm = {
      fullName: this.user.fullName,
      email: this.user.email,
      phone: this.user.phone || '',
    };

    this.errorMessage = '';
    this.successMessage = '';
    this.isEditMode = true;
  }

  cancelEdit(): void {
    if (this.isSaving) return;

    this.isEditMode = false;
    this.errorMessage = '';

    if (this.user) {
      this.editForm = {
        fullName: this.user.fullName,
        email: this.user.email,
        phone: this.user.phone || '',
      };
    }
  }

  updateUser(): void {
    if (!this.user || this.isSaving) return;

    const fullName = this.editForm.fullName.trim();
    const email = this.editForm.email.trim();
    const phone = this.editForm.phone.trim();

    if (!fullName || !email) {
      this.errorMessage = 'Full name and email are required.';
      return;
    }

    this.isSaving = true;
    this.errorMessage = '';
    this.successMessage = '';

    const request = {
      fullName,
      email,
      phone: phone || null,
    };

    this.api.put<UpdateUserResponse>(`UserManagement/${this.userId}`, request).subscribe({
      next: (response) => {
        this.user = response.user;
        this.successMessage = response.message || 'User details updated successfully.';

        this.isEditMode = false;
        this.isSaving = false;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Unable to update user details.';

        this.isSaving = false;
      },
    });
  }
}
