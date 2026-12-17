import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { Priority } from '../../core/models/incident.models';
import { PriorityLabelPipe } from '../pipes/priority-label.pipe';

const CSS: Record<Priority, string> = { P1Critical: 'p1', P2High: 'p2', P3Medium: 'p3', P4Low: 'p4' };

/** Priority shown with colour AND text. */
@Component({
  selector: 'app-priority-badge',
  imports: [PriorityLabelPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `<span [class]="cssClass()"><span class="badge-mark" aria-hidden="true"></span>{{ priority() | priorityLabel }}</span>`,
})
export class PriorityBadge {
  readonly priority = input.required<Priority>();
  protected readonly cssClass = computed(() => `badge priority-badge ${CSS[this.priority()] ?? 'p4'}`);
}
