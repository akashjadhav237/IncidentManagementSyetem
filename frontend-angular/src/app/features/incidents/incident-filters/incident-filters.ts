import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Subject, debounceTime } from 'rxjs';
import { PRIORITIES, PRIORITY_LABELS, STATUSES } from '../../../core/constants/incident-rules';
import { IncidentStatus, Priority } from '../../../core/models/incident.models';
import { ApplicationService, Category } from '../../../core/models/reference.models';

export interface IncidentFilterValues {
  search?: string;
  status?: IncidentStatus;
  priority?: Priority;
  categoryId?: string;
  serviceId?: string;
}

const SEARCH_DEBOUNCE_MS = 400;

/** Search (debounced) + status / priority / category / service filters. Values come from and go to the URL. */
@Component({
  selector: 'app-incident-filters',
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './incident-filters.html',
})
export class IncidentFilters {
  readonly values = input.required<IncidentFilterValues>();
  readonly categories = input<Category[]>([]);
  readonly services = input<ApplicationService[]>([]);
  readonly changed = output<IncidentFilterValues>();
  readonly cleared = output();

  protected readonly statuses = STATUSES;
  protected readonly priorities = PRIORITIES;
  protected readonly priorityLabels = PRIORITY_LABELS;
  protected readonly searchText = signal('');

  private readonly searchInput = new Subject<string>();
  private lastEmittedSearch: string | undefined;

  constructor() {
    // Take the search text from the URL only when it changed from outside (e.g. top bar search),
    // so it never overwrites what the user is typing.
    effect(() => {
      const search = this.values().search;
      if (search !== this.lastEmittedSearch) {
        this.searchText.set(search ?? '');
        this.lastEmittedSearch = search;
      }
    });

    this.searchInput
      .pipe(debounceTime(SEARCH_DEBOUNCE_MS), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => this.emit({}));
  }

  protected get hasFilters(): boolean {
    const v = this.values();
    return !!(this.searchText().trim() || v.status || v.priority || v.categoryId || v.serviceId);
  }

  protected onSearch(event: Event): void {
    this.searchText.set((event.target as HTMLInputElement).value);
    this.searchInput.next(this.searchText());
  }

  protected onSelect(field: 'status' | 'priority' | 'categoryId' | 'serviceId', event: Event): void {
    const value = (event.target as HTMLSelectElement).value || undefined;
    this.emit({ [field]: value });
  }

  protected clear(): void {
    this.searchText.set('');
    this.lastEmittedSearch = undefined;
    this.cleared.emit();
  }

  private emit(change: Partial<IncidentFilterValues>): void {
    const search = this.searchText().trim() || undefined;
    this.lastEmittedSearch = search;
    this.changed.emit({ ...this.values(), search, ...change });
  }
}
