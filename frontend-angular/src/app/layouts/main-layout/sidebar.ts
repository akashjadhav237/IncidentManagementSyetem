import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { Icon, IconName } from '../../shared/components/icon';

interface NavItem {
  label: string;
  link: string;
  icon: IconName;
  exact: boolean;
}

@Component({
  selector: 'app-sidebar',
  imports: [RouterLink, RouterLinkActive, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <aside class="sidebar" [class.collapsed]="collapsed()" [class.mobile-open]="mobileOpen()" aria-label="Main navigation">
      <div class="sidebar-brand">
        <span class="brand-mark"><app-icon name="logo" /></span>
        <span class="brand-text">IncidentAgent</span>
      </div>

      <nav class="sidebar-nav">
        @for (item of items; track item.link) {
          <a class="nav-item" [routerLink]="item.link" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: item.exact }"
             ariaCurrentWhenActive="page" [attr.title]="collapsed() ? item.label : null">
            <app-icon [name]="item.icon" />
            <span class="nav-label">{{ item.label }}</span>
          </a>
        }
      </nav>

      <button type="button" class="sidebar-collapse" (click)="toggleCollapse.emit()"
              [attr.aria-label]="collapsed() ? 'Expand sidebar' : 'Collapse sidebar'" [attr.aria-expanded]="!collapsed()">
        <app-icon [name]="collapsed() ? 'chevron-right' : 'chevron-left'" />
        <span class="nav-label">Collapse</span>
      </button>
    </aside>
  `,
})
export class Sidebar {
  readonly collapsed = input(false);
  readonly mobileOpen = input(false);
  readonly toggleCollapse = output();

  protected readonly items: NavItem[] = [
    { label: 'Dashboard', link: '/', icon: 'dashboard', exact: true },
    { label: 'All Incidents', link: '/incidents', icon: 'incidents', exact: true },
    { label: 'My Incidents', link: '/my-incidents', icon: 'user', exact: true },
    { label: 'Report Incident', link: '/incidents/new', icon: 'plus', exact: true },
    { label: 'Categories', link: '/categories', icon: 'tag', exact: true },
    { label: 'Application Services', link: '/services', icon: 'server', exact: true },
  ];
}
