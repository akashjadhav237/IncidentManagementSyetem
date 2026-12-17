import { ChangeDetectionStrategy, Component, inject, input } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { IncidentListItem } from '../../core/models/incident.models';
import { LocalDatePipe } from '../pipes/local-date.pipe';
import { Icon } from './icon';
import { PriorityBadge } from './priority-badge';
import { StatusBadge } from './status-badge';

/** Incident rows. Clicking a row (or Enter) opens the details page. */
@Component({
  selector: 'app-incident-table',
  imports: [RouterLink, PriorityBadge, StatusBadge, LocalDatePipe, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="table-wrap">
      <table class="data-table incident-table">
        <thead>
          <tr>
            <th scope="col">Number</th>
            <th scope="col">Title</th>
            <th scope="col">Category</th>
            <th scope="col">Service</th>
            <th scope="col">Priority</th>
            <th scope="col">Status</th>
            <th scope="col">Assignee</th>
            <th scope="col">Created</th>
            @if (showActions()) {
              <th scope="col"><span class="visually-hidden">Actions</span></th>
            }
          </tr>
        </thead>
        <tbody>
          @for (incident of items(); track incident.id) {
            <tr class="clickable" tabindex="0" (click)="open(incident)" (keydown.enter)="open(incident)">
              <td data-label="Number"><a class="mono nowrap" [routerLink]="['/incidents', incident.id]" (click)="$event.stopPropagation()">{{ incident.incidentNumber }}</a></td>
              <td data-label="Title" class="cell-title">{{ incident.title }}</td>
              <td data-label="Category">{{ incident.categoryName }}</td>
              <td data-label="Service">{{ incident.serviceName }}</td>
              <td data-label="Priority"><app-priority-badge [priority]="incident.priority" /></td>
              <td data-label="Status"><app-status-badge [status]="incident.status" /></td>
              <td data-label="Assignee">
                <span [class.muted]="!incident.assignedToName">{{ incident.assignedToName ?? 'Unassigned' }}</span>
              </td>
              <td data-label="Created">{{ incident.createdAtUtc | localDate }}</td>
              @if (showActions()) {
                <td data-label="Actions" class="cell-actions">
                  @if (incident.status !== 'Closed') {
                    <a class="button button-ghost button-small" [routerLink]="['/incidents', incident.id, 'edit']"
                       (click)="$event.stopPropagation()" [attr.aria-label]="'Edit ' + incident.incidentNumber">
                      <app-icon name="edit" [size]="16" /> Edit
                    </a>
                  }
                </td>
              }
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class IncidentTable {
  private readonly router = inject(Router);

  readonly items = input.required<IncidentListItem[]>();
  readonly showActions = input(true);

  protected open(incident: IncidentListItem): void {
    void this.router.navigate(['/incidents', incident.id]);
  }
}
