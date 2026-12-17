import { ChangeDetectionStrategy, Component, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { errorMessage } from '../../core/models/api-error';
import { ApplicationService } from '../../core/models/reference.models';
import { ReferenceDataService } from '../../core/services/reference-data.service';
import { StateMessage } from '../../shared/components/state-message';

/** Read-only: the API exposes GET /api/services only. */
@Component({
  selector: 'app-services',
  imports: [RouterLink, StateMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header">
      <div>
        <h1>Application Services</h1>
        <p class="muted">Read-only. The API has no endpoints to add or change services.</p>
      </div>
    </div>

    <section class="card">
      @if (loading()) {
        <app-state-message kind="loading" message="Loading services…" />
      } @else if (error(); as message) {
        <app-state-message kind="error" [message]="message" (retry)="load()" />
      } @else if (items().length === 0) {
        <app-state-message kind="empty" message="No services found." />
      } @else {
        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th scope="col">Name</th><th scope="col">Owner team</th><th scope="col">Description</th>
                <th scope="col"><span class="visually-hidden">Incidents</span></th>
              </tr>
            </thead>
            <tbody>
              @for (service of items(); track service.id) {
                <tr>
                  <td data-label="Name"><strong>{{ service.name }}</strong></td>
                  <td data-label="Owner team">{{ service.ownerTeam ?? '—' }}</td>
                  <td data-label="Description">{{ service.description ?? '—' }}</td>
                  <td data-label="Incidents"><a routerLink="/incidents" [queryParams]="{ serviceId: service.id }">View incidents</a></td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      }
    </section>
  `,
})
export class Services {
  private readonly referenceData = inject(ReferenceDataService);

  protected readonly items = signal<ApplicationService[]>([]);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loading.set(true);
    this.error.set(null);
    this.referenceData.services().subscribe({
      next: (items) => {
        this.items.set(items);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.error.set(errorMessage(error));
        this.loading.set(false);
      },
    });
  }
}
