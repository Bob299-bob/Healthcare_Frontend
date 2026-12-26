import { Injectable, inject } from '@angular/core';
import { Observable } from 'rxjs';
import { ApiService } from './api';

export interface Notification {
  notificationId: number;
  userId: number;
  appointmentId: number | null;
  title: string;
  message: string;
  notificationType: string;
  isRead: boolean;
  createdAt: string;
  readAt: string | null;
}

export interface NotificationPagedResponse {
  items: Notification[];
  pageNumber: number;
  pageSize: number;
  totalCount: number;
  totalPages: number;
}

@Injectable({
  providedIn: 'root',
})
export class NotificationService {
  private api = inject(ApiService);

  getMyNotifications(): Observable<Notification[]> {
    return this.api.get<Notification[]>('Notifications/my-notifications');
  }

  getUnreadNotifications(): Observable<Notification[]> {
    return this.api.get<Notification[]>('Notifications/unread');
  }

  getPagedNotifications(
    pageNumber: number = 1,
    pageSize: number = 10,
  ): Observable<NotificationPagedResponse> {
    return this.api.get<NotificationPagedResponse>(
      `Notifications/paged?pageNumber=${pageNumber}&pageSize=${pageSize}`,
    );
  }

  markAsRead(notificationId: number): Observable<any> {
    return this.api.put<any>(`Notifications/${notificationId}/mark-as-read`, {});
  }
}
