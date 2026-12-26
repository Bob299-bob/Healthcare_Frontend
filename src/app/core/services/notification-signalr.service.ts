import { Injectable, OnDestroy } from '@angular/core';
import { HubConnection, HubConnectionBuilder, HubConnectionState } from '@microsoft/signalr';
import { Subject } from 'rxjs';

import { environment } from '../../../environments/environment';
import { Notification } from './notification.service';

@Injectable({
  providedIn: 'root',
})
export class NotificationSignalRService implements OnDestroy {
  private connection: HubConnection | null = null;

  private notificationSubject = new Subject<Notification>();

  notificationReceived$ = this.notificationSubject.asObservable();

  async startConnection(): Promise<void> {
    if (
      this.connection?.state === HubConnectionState.Connected ||
      this.connection?.state === HubConnectionState.Connecting
    ) {
      return;
    }

    const token = localStorage.getItem('healthcare_token');

    if (!token) {
      console.error('JWT token not found. SignalR connection skipped.');
      return;
    }

    const apiUrl = environment.apiUrl.replace(/\/+$/, '');

    const hubUrl = apiUrl.replace(/\/api$/i, '') + '/hubs/notifications';

    this.connection = new HubConnectionBuilder()
      .withUrl(hubUrl, {
        accessTokenFactory: () => localStorage.getItem('healthcare_token') || '',
      })
      .withAutomaticReconnect()
      .build();

    this.connection.on('ReceiveNotification', (notification: Notification) => {
      this.notificationSubject.next(notification);
    });

    this.connection.onreconnected(() => {
      console.log('Notification SignalR reconnected.');
    });

    this.connection.onclose(() => {
      console.log('Notification SignalR connection closed.');
    });

    try {
      await this.connection.start();
      console.log('Notification SignalR connected.');
    } catch (error) {
      console.error('SignalR connection failed:', error);
    }
  }

  async stopConnection(): Promise<void> {
    if (this.connection) {
      await this.connection.stop();
      this.connection = null;
    }
  }

  ngOnDestroy(): void {
    this.notificationSubject.complete();
  }
}
