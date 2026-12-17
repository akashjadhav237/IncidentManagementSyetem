import { HttpClient } from '@angular/common/http';
import { Injectable, inject, signal } from '@angular/core';
import { environment } from '../../../environments/environment';

export type ApiStatus = 'checking' | 'online' | 'offline';

/** Tracks whether the API is reachable (top bar indicator). Uses GET /api/hello. */
@Injectable({ providedIn: 'root' })
export class ApiStatusService {
  private readonly http = inject(HttpClient);
  private readonly statusSignal = signal<ApiStatus>('checking');

  readonly status = this.statusSignal.asReadonly();

  check(): void {
    this.statusSignal.set('checking');
    this.http.get<{ message: string; timeUtc: string }>(`${environment.apiBaseUrl}/api/hello`).subscribe({
      error: () => undefined, // the interceptor sets the status
    });
  }

  markOnline(): void {
    this.statusSignal.set('online');
  }

  markOffline(): void {
    this.statusSignal.set('offline');
  }
}
