import { ChangeDetectionStrategy, Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';

export interface DistributionItem {
  label: string;
  value: number;
  cssClass: string;
  queryParams: Record<string, string>;
}

/** Horizontal CSS bars (no chart library). Each row links to the filtered incident list. */
@Component({
  selector: 'app-distribution-bars',
  imports: [RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <ul class="distribution">
      @for (item of items(); track item.label) {
        <li>
          <a class="distribution-row" routerLink="/incidents" [queryParams]="item.queryParams">
            <span class="distribution-label">{{ item.label }}</span>
            <span class="distribution-track" aria-hidden="true">
              <span [class]="'distribution-bar ' + item.cssClass" [style.width.%]="percent(item.value)"></span>
            </span>
            <span class="distribution-value">{{ item.value }} <span class="muted">({{ percent(item.value) }}%)</span></span>
          </a>
        </li>
      }
    </ul>
  `,
})
export class DistributionBars {
  readonly items = input.required<DistributionItem[]>();
  readonly total = input.required<number>();

  protected percent(value: number): number {
    return this.total() > 0 ? Math.round((value / this.total()) * 100) : 0;
  }
}
