import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationEnd, Router, RouterOutlet } from '@angular/router';
import { filter } from 'rxjs';
import { ApiStatusService } from '../../core/services/api-status.service';
import { CurrentUserService } from '../../core/services/current-user.service';
import { ToastContainer } from '../../shared/components/toast-container';
import { Crumb } from './breadcrumb';
import { Sidebar } from './sidebar';
import { Topbar } from './topbar';

const COLLAPSED_KEY = 'incidentagent.sidebarCollapsed';

@Component({
  selector: 'app-main-layout',
  imports: [RouterOutlet, Sidebar, Topbar, ToastContainer],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a class="skip-link" href="#main-content">Skip to content</a>

    <div class="app-shell">
      <app-sidebar [collapsed]="collapsed()" [mobileOpen]="mobileOpen()" (toggleCollapse)="toggleCollapse()" />

      @if (mobileOpen()) {
        <div class="sidebar-backdrop" (click)="mobileOpen.set(false)" aria-hidden="true"></div>
      }

      <div class="main-area">
        <app-topbar [crumbs]="crumbs()" (menuClick)="mobileOpen.set(!mobileOpen())" />
        <main id="main-content" class="content" tabindex="-1">
          <router-outlet />
        </main>
      </div>
    </div>

    <app-toast-container />
  `,
})
export class MainLayout {
  private readonly router = inject(Router);

  protected readonly collapsed = signal(localStorage.getItem(COLLAPSED_KEY) === 'true');
  protected readonly mobileOpen = signal(false);
  protected readonly crumbs = signal<Crumb[]>([]);

  constructor() {
    inject(ApiStatusService).check();
    inject(CurrentUserService).load();

    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd), takeUntilDestroyed(inject(DestroyRef)))
      .subscribe(() => {
        this.mobileOpen.set(false);
        this.crumbs.set(this.readCrumbs());
      });
  }

  protected toggleCollapse(): void {
    this.collapsed.update((value) => !value);
    localStorage.setItem(COLLAPSED_KEY, String(this.collapsed()));
  }

  /** Breadcrumb of the deepest active route (route data "crumbs" in app.routes.ts). */
  private readCrumbs(): Crumb[] {
    let snapshot = this.router.routerState.snapshot.root;
    while (snapshot.firstChild) snapshot = snapshot.firstChild;
    return (snapshot.data['crumbs'] as Crumb[] | undefined) ?? [];
  }
}
