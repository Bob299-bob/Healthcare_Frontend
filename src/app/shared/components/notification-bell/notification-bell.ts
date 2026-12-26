import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { Router } from '@angular/router';
import { Subscription } from 'rxjs';

import { Notification, NotificationService } from '../../../core/services/notification.service';

import { NotificationSignalRService } from '../../../core/services/notification-signalr.service';

@Component({
  selector: 'app-notification-bell',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './notification-bell.html',
  styleUrl: './notification-bell.css',
})
export class NotificationBellComponent implements OnInit, OnDestroy {
  private notificationService = inject(NotificationService);
  private signalRService = inject(NotificationSignalRService);
  private router = inject(Router);

  notifications: Notification[] = [];
  unreadCount = 0;
  isOpen = false;
  isLoading = false;
  errorMessage = '';

  private subscriptions = new Subscription();

  ngOnInit(): void {
    // Listen for real-time notifications
    this.subscriptions.add(
      this.signalRService.notificationReceived$.subscribe((notification) => {
        const alreadyExists = this.notifications.some(
          (item) => item.notificationId === notification.notificationId,
        );

        if (!alreadyExists && !notification.isRead) {
          this.notifications = [notification, ...this.notifications];

          this.unreadCount++;
        }
      }),
    );

    // Load existing notifications
    this.loadNotifications();

    // Start SignalR connection
    this.signalRService.startConnection();
  }

  ngOnDestroy(): void {
    this.subscriptions.unsubscribe();
  }

  loadNotifications(): void {
    this.isLoading = true;
    this.errorMessage = '';

    const subscription = this.notificationService.getUnreadNotifications().subscribe({
      next: (response) => {
        this.notifications = response || [];
        this.unreadCount = this.notifications.length;
        this.isLoading = false;
      },
      error: (error) => {
        this.errorMessage = error?.error?.message || 'Unable to load notifications.';

        this.isLoading = false;
      },
    });

    this.subscriptions.add(subscription);
  }

  toggleDropdown(): void {
    this.isOpen = !this.isOpen;

    if (this.isOpen) {
      this.loadNotifications();
    }
  }

  markAsRead(notification: Notification): void {
    if (notification.isRead) return;

    const subscription = this.notificationService
      .markAsRead(notification.notificationId)
      .subscribe({
        next: () => {
          notification.isRead = true;

          this.notifications = this.notifications.filter(
            (item) => item.notificationId !== notification.notificationId,
          );

          this.unreadCount = Math.max(0, this.unreadCount - 1);
        },
        error: (error) => {
          this.errorMessage = error?.error?.message || 'Unable to mark notification as read.';
        },
      });

    this.subscriptions.add(subscription);
  }

  markAllAsRead(): void {
    const unread = [...this.notifications];

    unread.forEach((notification) => {
      this.markAsRead(notification);
    });
  }

  openAppointment(notification: Notification): void {
    this.isOpen = false;

    if (notification.appointmentId) {
      this.router.navigate(['/appointments', notification.appointmentId]);
    }
  }

  formatDate(value: string): string {
    return new Date(value).toLocaleString('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  }
}
