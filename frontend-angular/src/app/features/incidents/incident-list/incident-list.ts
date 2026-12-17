import { ChangeDetectionStrategy, Component, computed, inject, input, numberAttribute, signal } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { catchError, map, of, startWith, switchMap } from 'rxjs';
import { DEFAULT_PAGE_SIZE, PAGE_SIZES, isPriority, isStatus } from '../../../core/constants/incident-rules';
import { errorMessage } from '../../../core/models/api-error';
import { IncidentListItem, IncidentListQuery } from '../../../core/models/incident.models';
import { PagedResult } from '../../../core/models/paged-result';
import { ApplicationService, Category } from '../../../core/models/reference.models';
import { CurrentUserService } from '../../../core/services/current-user.service';
import { IncidentService } from '../../../core/services/incident.service';
import { ReferenceDataService } from '../../../core/services/reference-data.service';
import { Icon } from '../../../shared/components/icon';
import { IncidentTable } from '../../../shared/components/incident-table';
import { Pager } from '../../../shared/components/pager';
import { StateMessage } from '../../../shared/components/state-message';
import { IncidentFilterValues, IncidentFilters } from '../incident-filters/incident-filters';

type ListState =
  | { kind: 'loading' }
  | { kind: 'error'; message: string }
  | { kind: 'loaded'; result: PagedResult<IncidentListItem> };

/**
 * All Incidents (/incidents) and My Incidents (/my-incidents, route data mineOnly = true).
 * Filters and paging live in the URL query string (bound to inputs via withComponentInputBinding).
 */
@Component({
  selector: 'app-incident-list',
  imports: [RouterLink, IncidentFilters, IncidentTable, Pager, StateMessage, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './incident-list.html',
})
export class IncidentList {
  private readonly incidents = inject(IncidentService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);
  protected readonly currentUser = inject(CurrentUserService);

  // Route data
  readonly mineOnly = input(false);
  // Query string
  readonly search = input<string>();
  readonly status = input<string>();
  readonly priority = input<string>();
  readonly categoryId = input<string>();
  readonly serviceId = input<string>();
  readonly page = input(1, { transform: (v: unknown) => numberAttribute(v, 1) });
  readonly pageSize = input(DEFAULT_PAGE_SIZE, { transform: (v: unknown) => numberAttribute(v, DEFAULT_PAGE_SIZE) });

  protected readonly categories = signal<Category[]>([]);
  protected readonly services = signal<ApplicationService[]>([]);
  private readonly reloadToken = signal(0);

  protected readonly filters = computed<IncidentFilterValues>(() => {
    const status = this.status();
    const priority = this.priority();
    return {
      search: this.search()?.trim() || undefined,
      status: isStatus(status) ? status : undefined,
      priority: isPriority(priority) ? priority : undefined,
      categoryId: this.categoryId() || undefined,
      serviceId: this.serviceId() || undefined,
    };
  });

  protected readonly query = computed<IncidentListQuery | null>(() => {
    const assignedToId = this.mineOnly() ? this.currentUser.currentUserId() : undefined;
    if (this.mineOnly() && !assignedToId) return null; // My Incidents needs an "acting as" user
    return {
      ...this.filters(),
      assignedToId: assignedToId ?? undefined,
      page: Math.max(1, Math.floor(this.page())),
      pageSize: PAGE_SIZES.includes(this.pageSize()) ? this.pageSize() : DEFAULT_PAGE_SIZE,
    };
  });

  protected readonly hasFilters = computed(() => Object.values(this.filters()).some((v) => v !== undefined));

  /** switchMap cancels the previous request when filters change quickly. */
  protected readonly state = signal<ListState>({ kind: 'loading' });
  protected readonly loading = computed(() => this.state().kind === 'loading');
  protected readonly error = computed(() => {
    const s = this.state();
    return s.kind === 'error' ? s.message : null;
  });
  protected readonly result = computed(() => {
    const s = this.state();
    return s.kind === 'loaded' ? s.result : null;
  });

  constructor() {
    const reference = inject(ReferenceDataService);
    // Dropdown data only; the list still works if these fail.
    reference.categories().subscribe({ next: (c) => this.categories.set(c), error: () => undefined });
    reference.services().subscribe({ next: (s) => this.services.set(s), error: () => undefined });

    toObservable(computed(() => ({ query: this.query(), reload: this.reloadToken() })))
      .pipe(
        switchMap(({ query }) =>
          query === null
            ? of<ListState>({ kind: 'loaded', result: { items: [], totalCount: 0, page: 1, pageSize: DEFAULT_PAGE_SIZE } })
            : this.incidents.list(query).pipe(
                map((result): ListState => ({ kind: 'loaded', result })),
                catchError((error: unknown) => of<ListState>({ kind: 'error', message: errorMessage(error) })),
                startWith<ListState>({ kind: 'loading' }),
              ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe((state) => this.state.set(state));
  }

  protected reload(): void {
    this.reloadToken.update((n) => n + 1);
  }

  protected applyFilters(values: IncidentFilterValues): void {
    this.navigate({ ...values, page: 1, pageSize: this.query()?.pageSize });
  }

  protected clearFilters(): void {
    this.navigate({ pageSize: this.query()?.pageSize });
  }

  protected goToPage(page: number): void {
    this.navigate({ ...this.filters(), page, pageSize: this.query()?.pageSize });
  }

  protected changePageSize(pageSize: number): void {
    this.navigate({ ...this.filters(), page: 1, pageSize });
  }

  private navigate(next: IncidentFilterValues & { page?: number; pageSize?: number }): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: {
        search: next.search ?? null,
        status: next.status ?? null,
        priority: next.priority ?? null,
        categoryId: next.categoryId ?? null,
        serviceId: next.serviceId ?? null,
        page: next.page && next.page > 1 ? next.page : null,
        pageSize: next.pageSize && next.pageSize !== DEFAULT_PAGE_SIZE ? next.pageSize : null,
      },
    });
  }
}
