import { ChangeDetectionStrategy, Component, input, output } from '@angular/core';
import { Icon } from './icon';

export type StateKind = 'loading' | 'empty' | 'error';

/** Loading / empty / error (with optional Retry) placeholder for every data view. */
@Component({
  selector: 'app-state-message',
  imports: [Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @switch (kind()) {
      @case ('loading') {
        <div class="state" role="status">
          <span class="spinner" aria-hidden="true"></span>
          <span>{{ message() ?? 'Loading…' }}</span>
        </div>
      }
      @case ('empty') {
        <div class="state">
          <span class="state-icon"><app-icon name="inbox" [size]="32" /></span>
          <span>{{ message() ?? 'Nothing to show yet.' }}</span>
          <ng-content />
        </div>
      }
      @case ('error') {
        <div class="state state-error" role="alert">
          <span class="state-icon"><app-icon name="alert" [size]="32" /></span>
          <span>{{ message() ?? 'Something went wrong.' }}</span>
          @if (retryable()) {
            <button type="button" class="button button-secondary" (click)="retry.emit()">Retry</button>
          }
          <ng-content />
        </div>
      }
    }
  `,
})
export class StateMessage {
  readonly kind = input.required<StateKind>();
  readonly message = input<string | null>(null);
  readonly retryable = input(true);
  readonly retry = output();
}
