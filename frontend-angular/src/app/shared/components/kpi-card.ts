import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';

/** Single figure on the dashboard. Optionally links to the matching filtered list. */
@Component({
  selector: 'app-kpi-card',
  imports: [RouterLink, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ng-template #content>
      <span class="kpi-label">{{ label() }}</span>
      <span class="kpi-value" [class.kpi-value-loading]="value() === null">{{ value() ?? '—' }}</span>
      @if (hint()) {
        <span class="kpi-hint">{{ hint() }}</span>
      }
    </ng-template>

    @if (link()) {
      <a [class]="'kpi-card kpi-card-link accent-' + accent()" [routerLink]="link()" [queryParams]="queryParams()">
        <ng-container [ngTemplateOutlet]="content" />
      </a>
    } @else {
      <div [class]="'kpi-card accent-' + accent()"><ng-container [ngTemplateOutlet]="content" /></div>
    }
  `,
})
export class KpiCard {
  readonly label = input.required<string>();
  readonly value = input<number | null>(null);
  readonly hint = input<string | null>(null);
  readonly accent = input('primary');
  readonly link = input<string | null>(null);
  readonly queryParams = input<Record<string, string> | null>(null);
}
