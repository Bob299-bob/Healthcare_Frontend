
import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  FormBuilder,
  ReactiveFormsModule,
  Validators,
} from '@angular/forms';
import { Router } from '@angular/router';

import { AuthService } from '../../core/services/auth';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.html',
  styleUrl: './login.css',
})
export class Login {
  private fb = inject(FormBuilder);
  private authService = inject(AuthService);
  private router = inject(Router);

  loading = false;
  errorMessage = '';

  loginForm = this.fb.group({
    email: ['', [Validators.required, Validators.email]],
    password: ['', Validators.required],
  });

  onSubmit(): void {
    if (this.loginForm.invalid || this.loading) {
      this.loginForm.markAllAsTouched();
      return;
    }

    this.loading = true;
    this.errorMessage = '';

    this.authService
      .login({
        email: this.loginForm.value.email!,
        password: this.loginForm.value.password!,
      })
      .subscribe({
        next: async () => {
          const role = this.authService.getRole();

          if (!role) {
            this.loading = false;
            this.errorMessage =
              'Login successful, but your account role could not be identified. Please contact support.';
            return;
          }

          try {
            const navigated = await this.router.navigate(
              ['/dashboard'],
              {
                replaceUrl: true,
              }
            );

            if (!navigated) {
              this.errorMessage =
                'Login successful, but dashboard navigation failed.';
            }
          } catch (error) {
            console.error('Dashboard navigation failed:', error);

            this.errorMessage =
              'Login successful, but dashboard navigation failed.';
          } finally {
            this.loading = false;
          }
        },

        error: (error) => {
          this.loading = false;

          this.errorMessage =
            error.error?.message ||
            error.error?.title ||
            error.message ||
            'Unable to login. Please check your credentials.';
        },
      });
  }
}
