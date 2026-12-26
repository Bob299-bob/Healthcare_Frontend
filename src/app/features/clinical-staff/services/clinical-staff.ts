import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../../environments/environment';

export interface ClinicalStaff {
  staffId: number;
  userId: number;
  fullName: string;
  email: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  department: string | null;
  phone: string | null;
  isActive: boolean;
}

export interface CreateClinicalStaffRequest {
  fullName: string;
  email: string;
  password: string;
  firstName: string;
  lastName: string;
  employeeCode: string;
  department: string | null;
  phone: string | null;
}

export interface PagedResponse<T> {
  items: T[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

@Injectable({
  providedIn: 'root',
})
export class ClinicalStaffService {
  private http = inject(HttpClient);
  private baseUrl = `${environment.apiUrl}/ClinicalStaff`;

  getAll(): Observable<ClinicalStaff[]> {
    return this.http.get<ClinicalStaff[]>(this.baseUrl);
  }

  getById(staffId: number): Observable<ClinicalStaff> {
    return this.http.get<ClinicalStaff>(`${this.baseUrl}/${staffId}`);
  }

  getMyProfile(): Observable<ClinicalStaff> {
    return this.http.get<ClinicalStaff>(`${this.baseUrl}/my-profile`);
  }

  create(request: CreateClinicalStaffRequest): Observable<ClinicalStaff> {
    return this.http.post<ClinicalStaff>(`${this.baseUrl}/register`, request);
  }

  getPaged(pageNumber: number, pageSize: number): Observable<PagedResponse<ClinicalStaff>> {
    const params = new HttpParams().set('pageNumber', pageNumber).set('pageSize', pageSize);

    return this.http.get<PagedResponse<ClinicalStaff>>(`${this.baseUrl}/paged`, { params });
  }
}
