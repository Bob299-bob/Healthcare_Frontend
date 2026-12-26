import { Routes } from '@angular/router';
import { DocBrainComponent } from './features/docbrain/docbrain';
import { Login } from './pages/login/login';
import { Dashboard } from './pages/dashboard/dashboard';

import { Patients } from './pages/patients/patients';
import { PatientRegister } from './pages/patient-register/patient-register';
import { PatientDetails } from './pages/patient-details/patient-details';

import { ClinicalStaffListComponent } from './features/clinical-staff/pages/clinical-staff-list/clinical-staff-list';
import { ClinicalStaffFormComponent } from './features/clinical-staff/pages/clinical-staff-form/clinical-staff-form';
import { ClinicalStaffProfileComponent } from './features/clinical-staff/pages/clinical-staff-profile/clinical-staff-profile';
import { ClinicalStaffDetailsComponent } from './features/clinical-staff/pages/clinical-staff-details/clinical-staff-details';

import { Providers } from './pages/providers/providers';
import { ProviderRegister } from './pages/provider-register/provider-register';
import { ProviderDetails } from './pages/provider-details/provider-details';

import { EncounterEdit } from './features/encounters/encounter-edit';
import { EncounterCreate } from './features/encounters/encounter-create';
import { Encounters } from './features/encounters/encounters';

import { MainLayout } from './layout/main-layout/main-layout';

import { authGuard, roleGuard } from './core/guards/auth-guard';

import { ProviderTimeOff } from './pages/provider-time-off/provider-time-off';
import { ProviderAvailabilityComponent } from './pages/provider-availability/provider-availability';

import { Appointments } from './pages/appointments/appointments';
import { AppointmentBook } from './pages/appointment-book/appointment-book';
import { AppointmentDetails } from './pages/appointment-details/appointment-details';
import { UserDetailsComponent } from './features/user-management/user-details/user-details';
// User Management
import { UserManagement } from './features/user-management/user-management';

export const routes: Routes = [
  // Login
  {
    path: 'login',
    component: Login,
  },

  {
    path: '',
    component: MainLayout,
    canActivate: [authGuard],

    children: [
      // Dashboard - All authenticated roles
      {
        path: 'dashboard',
        component: Dashboard,
      },

      // Patients
      {
        path: 'patients',
        component: Patients,
        canActivate: [roleGuard(['Admin', 'Provider', 'ClinicalStaff'])],
      },
      {
        path: 'patients/register',
        component: PatientRegister,
        canActivate: [roleGuard(['Admin', 'ClinicalStaff'])],
      },
      {
        path: 'patients/:patientId',
        component: PatientDetails,
        canActivate: [roleGuard(['Admin', 'Provider', 'ClinicalStaff'])],
      },

      // Providers
      {
        path: 'providers',
        component: Providers,
        canActivate: [roleGuard(['Admin', 'Provider', 'ClinicalStaff', 'Patient'])],
      },
      {
        path: 'providers/register',
        component: ProviderRegister,
        canActivate: [roleGuard(['Admin'])],
      },
      {
        path: 'providers/:providerId',
        component: ProviderDetails,
        canActivate: [roleGuard(['Admin', 'Provider', 'ClinicalStaff', 'Patient'])],
      },

      // Provider Availability
      {
        path: 'provider-availability',
        component: ProviderAvailabilityComponent,
        canActivate: [roleGuard(['Admin', 'Provider', 'ClinicalStaff', 'Patient'])],
      },

      // Provider Time-Off
      {
        path: 'provider-time-off',
        component: ProviderTimeOff,
        canActivate: [roleGuard(['Admin', 'Provider', 'ClinicalStaff'])],
      },

      // Appointments
      {
        path: 'appointments',
        component: Appointments,
        canActivate: [roleGuard(['Admin', 'Provider', 'ClinicalStaff', 'Patient'])],
      },

      // Book Appointment - Patient and ClinicalStaff only
      {
        path: 'appointments/book',
        component: AppointmentBook,
        canActivate: [roleGuard(['Patient', 'ClinicalStaff'])],
      },

      // Appointment Details - Admin and ClinicalStaff only
      {
        path: 'appointments/:appointmentId',
        component: AppointmentDetails,
        canActivate: [roleGuard(['Admin', 'ClinicalStaff'])],
      },

      // Encounters
      {
        path: 'encounters/create',
        component: EncounterCreate,
        canActivate: [roleGuard(['Provider'])],
      },
      {
        path: 'encounters/edit/:encounterId',
        component: EncounterEdit,
        canActivate: [roleGuard(['Provider'])],
      },
      {
        path: 'encounters',
        component: Encounters,
        canActivate: [roleGuard(['Admin', 'Provider', 'Patient'])],
      },

      // Clinical Staff
      {
        path: 'admin/clinical-staff/:staffId',
        component: ClinicalStaffDetailsComponent,
      },
      {
        path: 'admin/clinical-staff',
        component: ClinicalStaffListComponent,
      },
      {
        path: 'admin/clinical-staff/add',
        component: ClinicalStaffFormComponent,
      },
      {
        path: 'admin/clinical-staff/:staffId',
        component: ClinicalStaffListComponent,
      },
      {
        path: 'clinical-staff/my-profile',
        component: ClinicalStaffProfileComponent,
      },

      // User Management - Admin only
      {
        path: 'admin/users/:userId',
        component: UserDetailsComponent,
        canActivate: [roleGuard(['Admin'])],
      },
      {
        path: 'admin/users',
        component: UserManagement,
        canActivate: [roleGuard(['Admin'])],
      },
      // DocBrain AI Assistant
      {
        path: 'docbrain',
        component: DocBrainComponent,
        canActivate: [roleGuard(['Admin', 'Provider', 'ClinicalStaff', 'Patient'])],
      },

      // Default Route
      {
        path: '',
        redirectTo: 'dashboard',
        pathMatch: 'full',
      },
    ],
  },

  // Unknown routes
  {
    path: '**',
    redirectTo: 'login',
  },
];
