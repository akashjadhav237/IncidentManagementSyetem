import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { ApiStatusService } from '../../core/services/api-status.service';
import { CurrentUserService } from '../../core/services/current-user.service';
import { Icon } from '../../shared/components/icon';
import { Crumb } from './breadcrumb';

@Component({
  selector: 'app-topbar',
  imports: [RouterLink, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <header class="topbar">
      <button type="button" class="icon-button menu-toggle" (click)="menuClick.emit()" aria-label="Open navigation">
        <app-icon name="menu" />
      </button>

      <nav class="breadcrumb" aria-label="Breadcrumb">
        <ol>
          @for (crumb of crumbs(); track $index; let last = $last) {
            <li>
              @if (crumb.link && !last) {
                <a [routerLink]="crumb.link">{{ crumb.label }}</a>
              } @else {
                <span [attr.aria-current]="last ? 'page' : null">{{ crumb.label }}</span>
              }
            </li>
          }
        </ol>
      </nav>

      <form class="topbar-search" role="search" (submit)="search($event, searchInput.value); searchInput.value = ''">
        <label for="global-search" class="visually-hidden">Search incidents</label>
        <app-icon name="search" [size]="18" />
        <input #searchInput id="global-search" type="search" placeholder="Search incidents…" autocomplete="off" />
      </form>

      <button type="button" [class]="'api-status api-' + apiStatus.status()" (click)="apiStatus.check()"
              [attr.title]="'API is ' + apiStatus.status() + ' – click to check again'">
        <span class="api-dot" aria-hidden="true"></span>
        <span class="api-status-label">API {{ apiStatus.status() }}</span>
      </button>

      <div class="acting-as">
        <label for="acting-as">Acting as <span class="muted">(no sign-in yet)</span></label>
        <select id="acting-as" [value]="currentUser.currentUserId() ?? ''" (change)="selectUser($event)">
          <option value="">Choose a user…</option>
          @for (user of currentUser.users(); track user.id) {
            <option [value]="user.id" [selected]="user.id === currentUser.currentUserId()">{{ user.fullName }}</option>
          }
        </select>
      </div>
    </header>
  `,
})
export class Topbar {
  private readonly router = inject(Router);
  protected readonly apiStatus = inject(ApiStatusService);
  protected readonly currentUser = inject(CurrentUserService);

  readonly crumbs = input<Crumb[]>([]);
  readonly menuClick = output();

  protected search(event: Event, term: string): void {
    event.preventDefault();
    const value = term.trim();
    void this.router.navigate(['/incidents'], { queryParams: value ? { search: value } : {} });
  }

  protected selectUser(event: Event): void {
    const value = (event.target as HTMLSelectElement).value;
    this.currentUser.select(value || null);
  }
}
