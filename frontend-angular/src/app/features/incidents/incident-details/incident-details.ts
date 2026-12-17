import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Observable } from 'rxjs';
import { HISTORY_LABELS, LIMITS, STATUS_TRANSITIONS } from '../../../core/constants/incident-rules';
import { ApiError, errorMessage } from '../../../core/models/api-error';
import { IncidentDetails as IncidentDetailsDto, IncidentHistoryEntry, IncidentStatus } from '../../../core/models/incident.models';
import { User } from '../../../core/models/reference.models';
import { CurrentUserService } from '../../../core/services/current-user.service';
import { IncidentService } from '../../../core/services/incident.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ConfirmDialog } from '../../../shared/components/confirm-dialog';
import { Icon } from '../../../shared/components/icon';
import { PriorityBadge } from '../../../shared/components/priority-badge';
import { StateMessage } from '../../../shared/components/state-message';
import { StatusBadge } from '../../../shared/components/status-badge';
import { LocalDatePipe } from '../../../shared/pipes/local-date.pipe';
import { PriorityLabelPipe } from '../../../shared/pipes/priority-label.pipe';

function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value && control.value.trim().length === 0 ? { required: true } : null;
}

interface PendingAction {
  title: string;
  message: string;
  confirmLabel: string;
  run: () => void;
}

/** /incidents/:id – all fields, comments, history, and the write actions supported by the API. */
@Component({
  selector: 'app-incident-details',
  imports: [ReactiveFormsModule, RouterLink, PriorityBadge, StatusBadge, StateMessage, ConfirmDialog, Icon, LocalDatePipe, PriorityLabelPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './incident-details.html',
})
export class IncidentDetails {
  private readonly incidents = inject(IncidentService);
  private readonly notifications = inject(NotificationService);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly currentUser = inject(CurrentUserService);

  /** Route parameter. */
  readonly id = input.required<string>();

  protected readonly limits = LIMITS;
  protected readonly historyLabels = HISTORY_LABELS;

  protected readonly incident = signal<IncidentDetailsDto | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);
  protected readonly notFound = signal(false);
  protected readonly history = signal<IncidentHistoryEntry[]>([]);
  protected readonly historyLoading = signal(true);
  protected readonly historyError = signal<string | null>(null);
  protected readonly busy = signal<'assign' | 'status' | 'comment' | null>(null);
  protected readonly pending = signal<PendingAction | null>(null);

  protected readonly isClosed = computed(() => this.incident()?.status === 'Closed');

  /** Users other than the current assignee (re-assigning the same user is a 409). */
  protected readonly assignableUsers = computed<User[]>(() =>
    this.currentUser.users().filter((u) => u.id !== this.incident()?.assignedTo?.id),
  );

  /** Next statuses allowed by the API rules. "Assigned" needs an assignee first. */
  protected readonly nextStatuses = computed<IncidentStatus[]>(() => {
    const incident = this.incident();
    if (!incident) return [];
    return STATUS_TRANSITIONS[incident.status].filter((s) => s !== 'Assigned' || incident.assignedTo !== null);
  });

  protected readonly assignForm = this.fb.group({ assigneeId: ['', Validators.required] });
  protected readonly statusForm = this.fb.group({
    newStatus: this.fb.control<IncidentStatus | ''>('', Validators.required),
    note: ['', Validators.maxLength(LIMITS.noteMaxLength)],
  });
  protected readonly commentForm = this.fb.group({
    text: ['', [Validators.required, Validators.maxLength(LIMITS.commentMaxLength), notBlank]],
  });

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id));
    });
  }

  protected load(id: string = this.id()): void {
    this.loading.set(true);
    this.error.set(null);
    this.notFound.set(false);
    this.incidents.get(id).subscribe({
      next: (incident) => {
        this.incident.set(incident);
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.notFound.set(error instanceof ApiError && error.isNotFound);
        this.error.set(errorMessage(error));
        this.loading.set(false);
      },
    });
    this.loadHistory(id);
  }

  protected loadHistory(id: string = this.id()): void {
    this.historyLoading.set(true);
    this.historyError.set(null);
    this.incidents.history(id).subscribe({
      next: (entries) => {
        this.history.set(entries);
        this.historyLoading.set(false);
      },
      error: (error: unknown) => {
        this.historyError.set(error instanceof ApiError && error.isNotFound ? null : errorMessage(error));
        this.historyLoading.set(false);
      },
    });
  }

  // ---- Actions (confirmed first) -------------------------------------------------------------

  protected requestAssign(): void {
    this.assignForm.markAllAsTouched();
    const incident = this.incident();
    const assignee = this.currentUser.users().find((u) => u.id === this.assignForm.controls.assigneeId.value);
    if (!incident || !assignee) return;

    const statusNote = incident.status === 'Open' ? ' The status will change from Open to Assigned.' : '';
    this.pending.set({
      title: 'Assign incident?',
      message: `Assign ${incident.incidentNumber} to ${assignee.fullName}?${statusNote}`,
      confirmLabel: 'Assign',
      run: () =>
        this.runAction('assign', this.incidents.assign(incident.id, { assigneeId: assignee.id, actorUserId: this.currentUser.actorId() }),
          `${incident.incidentNumber} assigned to ${assignee.fullName}.`, () => this.assignForm.reset()),
    });
  }

  protected requestStatusChange(): void {
    this.statusForm.markAllAsTouched();
    const incident = this.incident();
    const { newStatus, note } = this.statusForm.getRawValue();
    if (!incident || !newStatus || this.statusForm.invalid) return;

    this.pending.set({
      title: 'Change status?',
      message: `Change ${incident.incidentNumber} from ${incident.status} to ${newStatus}?`,
      confirmLabel: `Set to ${newStatus}`,
      run: () =>
        this.runAction('status',
          this.incidents.changeStatus(incident.id, { newStatus, note: note.trim() || undefined, actorUserId: this.currentUser.actorId() }),
          `${incident.incidentNumber} is now ${newStatus}.`, () => this.statusForm.reset()),
    });
  }

  protected addComment(): void {
    this.commentForm.markAllAsTouched();
    const incident = this.incident();
    if (!incident || this.commentForm.invalid) return;

    const text = this.commentForm.controls.text.value.trim();
    this.runAction('comment', this.incidents.addComment(incident.id, { text, actorUserId: this.currentUser.actorId() }),
      'Comment added.', () => this.commentForm.reset());
  }

  protected confirmPending(): void {
    const action = this.pending();
    this.pending.set(null);
    action?.run();
  }

  private runAction(kind: 'assign' | 'status' | 'comment', request$: Observable<unknown>, successText: string, onSuccess: () => void): void {
    this.busy.set(kind);
    request$.subscribe({
      next: () => {
        this.busy.set(null);
        onSuccess();
        this.notifications.success(successText);
        this.load();
      },
      error: (error: unknown) => {
        this.busy.set(null);
        const fieldErrors = error instanceof ApiError ? Object.values(error.fieldErrors).flat() : [];
        this.notifications.error(fieldErrors.length ? fieldErrors.join(' ') : errorMessage(error));
        if (error instanceof ApiError && error.status === 409) this.load(); // state changed elsewhere: refresh
      },
    });
  }

  protected historyValue(entry: IncidentHistoryEntry, value: string | null): string {
    return value ?? '—';
  }

  protected commentError(): string | null {
    const control = this.commentForm.controls.text;
    if (!control.touched || !control.errors) return null;
    if (control.errors['maxlength']) return `Comment must be at most ${LIMITS.commentMaxLength} characters.`;
    return 'Comment text is required.';
  }
}
