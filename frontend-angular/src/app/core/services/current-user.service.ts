import { Injectable, computed, inject, signal } from '@angular/core';
import { User } from '../models/reference.models';
import { ReferenceDataService } from './reference-data.service';

const STORAGE_KEY = 'incidentagent.actingUserId';

/**
 * "Acting as" user chosen in the top bar. This is NOT authentication (the API has none yet):
 * it only fills reporterId / actorUserId on writes and powers "My Incidents".
 */
@Injectable({ providedIn: 'root' })
export class CurrentUserService {
  private readonly referenceData = inject(ReferenceDataService);

  private readonly userId = signal<string | null>(localStorage.getItem(STORAGE_KEY));
  private readonly usersSignal = signal<User[]>([]);

  readonly users = this.usersSignal.asReadonly();
  readonly loadError = signal<string | null>(null);
  readonly currentUserId = this.userId.asReadonly();
  readonly currentUser = computed(() => this.usersSignal().find((u) => u.id === this.userId()) ?? null);

  load(): void {
    this.loadError.set(null);
    this.referenceData.users().subscribe({
      next: (users) => {
        this.usersSignal.set(users);
        // Forget a stored user that no longer exists.
        if (this.userId() && !users.some((u) => u.id === this.userId())) this.select(null);
      },
      error: () => this.loadError.set('Users could not be loaded.'),
    });
  }

  select(userId: string | null): void {
    this.userId.set(userId);
    if (userId) localStorage.setItem(STORAGE_KEY, userId);
    else localStorage.removeItem(STORAGE_KEY);
  }

  /** actorUserId for write requests (omitted when no user is selected). */
  actorId(): string | undefined {
    return this.userId() ?? undefined;
  }
}
