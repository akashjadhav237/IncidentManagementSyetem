import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PRIORITIES, PRIORITY_LABELS, STATUSES } from '../../core/constants/incident-rules';
import { errorMessage } from '../../core/models/api-error';
import { DashboardStats, IncidentListItem } from '../../core/models/incident.models';
import { IncidentService } from '../../core/services/incident.service';
import { DistributionBars, DistributionItem } from '../../shared/components/distribution-bars';
import { Icon } from '../../shared/components/icon';
import { IncidentTable } from '../../shared/components/incident-table';
import { KpiCard } from '../../shared/components/kpi-card';
import { StateMessage } from '../../shared/components/state-message';

const PRIORITY_CSS = { P1Critical: 'p1', P2High: 'p2', P3Medium: 'p3', P4Low: 'p4' } as const;

@Component({
  selector: 'app-dashboard',
  imports: [RouterLink, KpiCard, DistributionBars, IncidentTable, StateMessage, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './dashboard.html',
})
export class Dashboard {
  private readonly incidents = inject(IncidentService);

  protected readonly stats = signal<DashboardStats | null>(null);
  protected readonly statsError = signal<string | null>(null);
  protected readonly recent = signal<IncidentListItem[]>([]);
  protected readonly recentLoading = signal(true);
  protected readonly recentError = signal<string | null>(null);

  protected readonly inProgress = computed(() => {
    const s = this.stats();
    return s ? s.byStatus.Assigned + s.byStatus.Investigating : null;
  });

  protected readonly statusBars = computed<DistributionItem[]>(() => {
    const s = this.stats();
    return s
      ? STATUSES.map((status) => ({ label: status, value: s.byStatus[status], cssClass: `status-${status.toLowerCase()}`, queryParams: { status } }))
      : [];
  });

  protected readonly priorityBars = computed<DistributionItem[]>(() => {
    const s = this.stats();
    return s
      ? PRIORITIES.map((priority) => ({ label: PRIORITY_LABELS[priority], value: s.byPriority[priority], cssClass: PRIORITY_CSS[priority], queryParams: { priority } }))
      : [];
  });

  constructor() {
    this.load();
  }

  protected load(): void {
    this.loadStats();
    this.loadRecent();
  }

  private loadStats(): void {
    this.stats.set(null);
    this.statsError.set(null);
    this.incidents.dashboardStats().subscribe({
      next: (stats) => this.stats.set(stats),
      error: (error: unknown) => this.statsError.set(errorMessage(error)),
    });
  }

  private loadRecent(): void {
    this.recentLoading.set(true);
    this.recentError.set(null);
    this.incidents.list({ page: 1, pageSize: 8 }).subscribe({
      next: (result) => {
        this.recent.set(result.items);
        this.recentLoading.set(false);
      },
      error: (error: unknown) => {
        this.recentError.set(errorMessage(error));
        this.recentLoading.set(false);
      },
    });
  }
}
