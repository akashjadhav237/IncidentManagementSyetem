import { ChangeDetectionStrategy, Component, ElementRef, effect, input, output, viewChild } from '@angular/core';

/** Modal confirmation built on the native <dialog> element (focus trap + Escape handled by the browser). */
@Component({
  selector: 'app-confirm-dialog',
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog #dialog class="dialog" aria-labelledby="confirm-title" (close)="onClose()" (cancel)="cancelled.emit()">
      <h2 id="confirm-title">{{ title() }}</h2>
      <p>{{ message() }}</p>
      <div class="dialog-actions">
        <button type="button" class="button button-secondary" (click)="dialog.close()">Cancel</button>
        <button type="button" class="button button-primary" (click)="confirm()">{{ confirmLabel() }}</button>
      </div>
    </dialog>
  `,
})
export class ConfirmDialog {
  readonly open = input(false);
  readonly title = input('Please confirm');
  readonly message = input('');
  readonly confirmLabel = input('Confirm');
  readonly confirmed = output();
  readonly cancelled = output();

  private readonly dialog = viewChild.required<ElementRef<HTMLDialogElement>>('dialog');
  private confirmedFlag = false;

  constructor() {
    effect(() => {
      const element = this.dialog().nativeElement;
      if (this.open() && !element.open) {
        this.confirmedFlag = false;
        element.showModal();
      } else if (!this.open() && element.open) {
        element.close();
      }
    });
  }

  protected confirm(): void {
    this.confirmedFlag = true;
    this.dialog().nativeElement.close();
  }

  protected onClose(): void {
    if (this.confirmedFlag) this.confirmed.emit();
    else this.cancelled.emit();
    this.confirmedFlag = false;
  }
}
