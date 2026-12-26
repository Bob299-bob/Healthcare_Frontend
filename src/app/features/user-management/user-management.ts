import { CommonModule } from '@angular/common';
import { Component, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { ApiService } from '../../core/services/api';

interface User {
  userId: number;
  fullName: string;
  email: string;
  phone: string;
  roleName: string;
  isActive: boolean;
  createdAt: string;
}

interface PagedResponse<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

@Component({
  selector: 'app-user-management',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './user-management.html',
  styleUrl: './user-management.css',
})
export class UserManagement implements OnInit {
  private api = inject(ApiService);
  private router = inject(Router);

  users: User[] = [];

  isLoading = false;
  errorMessage = '';
  successMessage = '';

  pageNumber = 1;
  pageSize = 10;
  totalCount = 0;
  totalPages = 0;

  showStatusModal = false;
  selectedUser: User | null = null;
  isUpdating = false;

  ngOnInit(): void {
    this.loadUsers();
  }

  loadUsers(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.api
      .get<PagedResponse<User>>('UserManagement/paged', {
        pageNumber: this.pageNumber,
        pageSize: this.pageSize,
      })
      .subscribe({
        next: (response) => {
          this.users = response.items ?? [];
          this.pageNumber = response.pageNumber;
          this.totalCount = response.totalCount;
          this.totalPages = response.totalPages;
          this.isLoading = false;
        },
        error: (error) => {
          this.errorMessage = error.error?.message || 'Unable to load users.';
          this.isLoading = false;
        },
      });
  }

  viewUser(user: User): void {
    this.router.navigate(['/admin/users', user.userId]);
  }

  openStatusModal(user: User): void {
    this.selectedUser = user;
    this.showStatusModal = true;
    this.successMessage = '';
    this.errorMessage = '';
  }

  closeStatusModal(): void {
    if (this.isUpdating) return;

    this.showStatusModal = false;
    this.selectedUser = null;
  }

  confirmStatusChange(): void {
    if (!this.selectedUser || this.isUpdating) return;

    const user = this.selectedUser;
    const newStatus = !user.isActive;

    this.isUpdating = true;
    this.errorMessage = '';

    this.api.put<any>(`UserManagement/${user.userId}/status?isActive=${newStatus}`, {}).subscribe({
      next: (response) => {
        user.isActive = newStatus;
        this.successMessage = response.message || 'User status updated successfully.';

        this.isUpdating = false;
        this.showStatusModal = false;
        this.selectedUser = null;
      },
      error: (error) => {
        this.errorMessage = error.error?.message || 'Unable to update user status.';
        this.isUpdating = false;
        this.showStatusModal = false;
        this.selectedUser = null;
      },
    });
  }

  previousPage(): void {
    if (this.pageNumber <= 1) return;

    this.pageNumber--;
    this.loadUsers();
  }

  nextPage(): void {
    if (this.pageNumber >= this.totalPages) return;

    this.pageNumber++;
    this.loadUsers();
  }

  getStatusAction(): string {
    return this.selectedUser?.isActive ? 'Deactivate' : 'Activate';
  }

  getStatusMessage(): string {
    return this.selectedUser?.isActive
      ? 'Are you sure you want to deactivate this user?'
      : 'Are you sure you want to activate this user?';
  }
}
