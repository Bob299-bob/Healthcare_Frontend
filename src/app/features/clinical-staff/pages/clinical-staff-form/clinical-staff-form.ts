import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { ClinicalStaffService } from '../../services/clinical-staff';

@Component({
  selector: 'app-clinical-staff-form',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './clinical-staff-form.html',
  styleUrl: './clinical-staff-form.css',
})
export class ClinicalStaffFormComponent {
  private fb = inject(FormBuilder);
  private service = inject(ClinicalStaffService);
  private router = inject(Router);

  loading = false;
  successMessage = '';
  errorMessage = '';
  showPassword = false;

  staffForm = this.fb.group({
    fullName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(150)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(150)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(72)]],
    firstName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(75)]],
    lastName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(75)]],
    employeeCode: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(30)]],
    department: ['', Validators.maxLength(100)],
    phone: ['', Validators.maxLength(20)],
  });

  get f() {
    return this.staffForm.controls;
  }

  submit(): void {
    this.successMessage = '';
    this.errorMessage = '';

    if (this.staffForm.invalid) {
      this.staffForm.markAllAsTouched();
      return;
    }

    this.loading = true;

    const value = this.staffForm.getRawValue();

    this.service
      .create({
        fullName: value.fullName!.trim(),
        email: value.email!.trim(),
        password: value.password!,
        firstName: value.firstName!.trim(),
        lastName: value.lastName!.trim(),
        employeeCode: value.employeeCode!.trim(),
        department: value.department?.trim() || null,
        phone: value.phone?.trim() || null,
      })
      .subscribe({
        next: () => {
          this.loading = false;
          this.successMessage = 'Clinical staff account created successfully.';
          this.staffForm.reset();

          setTimeout(() => {
            this.router.navigate(['/admin/clinical-staff']);
          }, 1200);
        },
        error: (error) => {
          this.loading = false;
          this.errorMessage = error.error?.message || 'Unable to create clinical staff account.';
        },
      });
  }

  cancel(): void {
    this.router.navigate(['/admin/clinical-staff']);
  }
}
