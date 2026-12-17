import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { IncidentStatus } from '../../core/models/incident.models';

/** Status shown with colour AND text. */
@Component({
  selector: 'app-status-badge',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="cssClass()"><span class="badge-dot" aria-hidden="true"></span>{{ status() }}</span>`,
})
export class StatusBadge {
  readonly status = input.required<IncidentStatus>();
  protected readonly cssClass = computed(() => `badge status-badge status-${this.status().toLowerCase()}`);
}
