import { ChangeDetectionStrategy, Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { StateMessage } from '../../shared/components/state-message';

@Component({
  selector: 'app-not-found',
  imports: [RouterLink, StateMessage],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="page-header"><div><h1>Page not found</h1></div></div>
    <section class="card">
      <app-state-message kind="empty" message="Sorry, the page you are looking for does not exist.">
        <a class="button button-secondary" routerLink="/">Go to dashboard</a>
      </app-state-message>
    </section>
  `,
})
export class NotFound {}
