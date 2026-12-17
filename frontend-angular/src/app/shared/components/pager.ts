import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';
import { PAGE_SIZES } from '../../core/constants/incident-rules';
import { Icon } from './icon';

/** Server-side pagination controls: page size, "x–y of total", previous / next. */
@Component({
  selector: 'app-pager',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="pager">
      <div class="pager-size">
        <label for="pager-size">Rows per page</label>
        <select id="pager-size" [value]="pageSize()" (change)="onSizeChange($event)">
          @for (size of pageSizes; track size) {
            <option [value]="size" [selected]="size === pageSize()">{{ size }}</option>
          }
        </select>
      </div>

      <span class="pager-range" aria-live="polite">{{ from() }}–{{ to() }} of {{ totalCount() }}</span>

      <div class="pager-buttons">
        <button type="button" class="button button-secondary" [disabled]="page() <= 1" (click)="pageChange.emit(page() - 1)">
          <app-icon name="chevron-left" [size]="18" /> Previous
        </button>
        <button type="button" class="button button-secondary" [disabled]="page() >= totalPages()" (click)="pageChange.emit(page() + 1)">
          Next <app-icon name="chevron-right" [size]="18" />
        </button>
      </div>
    </div>
  `,
})
export class Pager {
  readonly page = input.required<number>();
  readonly pageSize = input.required<number>();
  readonly totalCount = input.required<number>();
  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  protected readonly pageSizes = PAGE_SIZES;
  protected readonly totalPages = computed(() => Math.max(1, Math.ceil(this.totalCount() / this.pageSize())));
  protected readonly from = computed(() => (this.totalCount() === 0 ? 0 : Math.min((this.page() - 1) * this.pageSize() + 1, this.totalCount())));
  protected readonly to = computed(() => Math.min(this.page() * this.pageSize(), this.totalCount()));

  protected onSizeChange(event: Event): void {
    const size = Number((event.target as HTMLSelectElement).value);
    if (Number.isFinite(size)) this.pageSizeChange.emit(size);
  }
}
