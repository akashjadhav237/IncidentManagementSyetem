import { ChangeDetectionStrategy, Component, computed, effect, inject, input, signal, untracked } from '@angular/core';
import { AbstractControl, NonNullableFormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { forkJoin } from 'rxjs';
import { LIMITS, PRIORITIES, PRIORITY_LABELS } from '../../../core/constants/incident-rules';
import { ApiError, errorMessage } from '../../../core/models/api-error';
import { IncidentDetails, Priority } from '../../../core/models/incident.models';
import { ApplicationService, Category, User } from '../../../core/models/reference.models';
import { CurrentUserService } from '../../../core/services/current-user.service';
import { IncidentService } from '../../../core/services/incident.service';
import { NotificationService } from '../../../core/services/notification.service';
import { ReferenceDataService } from '../../../core/services/reference-data.service';
import { Icon } from '../../../shared/components/icon';
import { StateMessage } from '../../../shared/components/state-message';

/** Same rule as the API: required text must not be only whitespace. */
function notBlank(control: AbstractControl<string>): ValidationErrors | null {
  return control.value && control.value.trim().length === 0 ? { required: true } : null;
}

type FieldName = 'title' | 'description' | 'priority' | 'categoryId' | 'serviceId' | 'reporterId';

const FIELD_LABELS: Record<FieldName, string> = {
  title: 'Title',
  description: 'Description',
  priority: 'Priority',
  categoryId: 'Category',
  serviceId: 'Service',
  reporterId: 'Reporter',
};

/** Create (/incidents/new) and edit (/incidents/:id/edit). */
@Component({
  selector: 'app-incident-form',
  imports: [ReactiveFormsModule, RouterLink, StateMessage, Icon],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './incident-form.html',
})
export class IncidentForm {
  private readonly fb = inject(NonNullableFormBuilder);
  private readonly incidents = inject(IncidentService);
  private readonly referenceData = inject(ReferenceDataService);
  private readonly currentUser = inject(CurrentUserService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  /** Route parameter; undefined on /incidents/new. */
  readonly id = input<string>();

  protected readonly isEdit = computed(() => !!this.id());
  protected readonly limits = LIMITS;
  protected readonly priorities = PRIORITIES;
  protected readonly priorityLabels = PRIORITY_LABELS;

  protected readonly categories = signal<Category[]>([]);
  protected readonly services = signal<ApplicationService[]>([]);
  protected readonly users = signal<User[]>([]);
  protected readonly incident = signal<IncidentDetails | null>(null);
  protected readonly loading = signal(true);
  protected readonly loadError = signal<string | null>(null);
  protected readonly notFound = signal(false);
  protected readonly saving = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected readonly form = this.fb.group({
    title: ['', [Validators.required, Validators.maxLength(LIMITS.titleMaxLength), notBlank]],
    description: ['', [Validators.required, Validators.maxLength(LIMITS.descriptionMaxLength), notBlank]],
    priority: this.fb.control<Priority | ''>('', Validators.required),
    categoryId: ['', Validators.required],
    serviceId: ['', Validators.required],
    reporterId: ['', Validators.required],
  });

  protected readonly isClosed = computed(() => this.incident()?.status === 'Closed');

  constructor() {
    effect(() => {
      const id = this.id();
      untracked(() => this.load(id));
    });
  }

  protected load(id: string | undefined = this.id()): void {
    this.loading.set(true);
    this.loadError.set(null);
    this.notFound.set(false);

    // Reporter is only set on create; editing never changes it.
    const reporter = this.form.controls.reporterId;
    if (id) reporter.disable();
    else reporter.enable();

    forkJoin({
      categories: this.referenceData.categories(),
      services: this.referenceData.services(),
      users: this.referenceData.users(),
    }).subscribe({
      next: ({ categories, services, users }) => {
        this.categories.set(categories);
        this.services.set(services);
        this.users.set(users);
        if (id) this.loadIncident(id);
        else {
          this.form.reset({ reporterId: this.currentUser.currentUserId() ?? '' });
          this.loading.set(false);
        }
      },
      error: (error: unknown) => {
        this.loadError.set(`The form could not be prepared: ${errorMessage(error)}`);
        this.loading.set(false);
      },
    });
  }

  private loadIncident(id: string): void {
    this.incidents.get(id).subscribe({
      next: (incident) => {
        this.incident.set(incident);
        this.form.reset({
          title: incident.title,
          description: incident.description,
          priority: incident.priority,
          categoryId: incident.category.id,
          serviceId: incident.service.id,
          reporterId: incident.reporter.id,
        });
        if (incident.status === 'Closed') this.form.disable();
        else {
          this.form.enable();
          this.form.controls.reporterId.disable();
        }
        this.loading.set(false);
      },
      error: (error: unknown) => {
        this.notFound.set(error instanceof ApiError && error.isNotFound);
        this.loadError.set(errorMessage(error));
        this.loading.set(false);
      },
    });
  }

  protected submit(): void {
    this.formError.set(null);
    this.form.markAllAsTouched();
    if (this.form.invalid || this.saving()) return;

    const value = this.form.getRawValue();
    const fields = {
      title: value.title.trim(),
      description: value.description.trim(),
      priority: value.priority as Priority,
      categoryId: value.categoryId,
      serviceId: value.serviceId,
      actorUserId: this.currentUser.actorId(),
    };

    const id = this.id();
    const request$ = id
      ? this.incidents.update(id, fields)
      : this.incidents.create({ ...fields, reporterId: value.reporterId });

    this.saving.set(true);
    request$.subscribe({
      next: (incident) => {
        this.saving.set(false);
        this.form.markAsPristine();
        this.notifications.success(id ? `${incident.incidentNumber} was updated.` : `${incident.incidentNumber} was created.`);
        void this.router.navigate(['/incidents', incident.id]);
      },
      error: (error: unknown) => {
        this.saving.set(false);
        this.applyServerErrors(error);
        this.notifications.error(id ? 'The incident could not be saved.' : 'The incident could not be created.');
      },
    });
  }

  /** Shows 400 ValidationProblem errors next to the matching fields; anything else above the form. */
  private applyServerErrors(error: unknown): void {
    if (error instanceof ApiError && error.isValidation) {
      const unmatched: string[] = [];
      for (const [field, messages] of Object.entries(error.fieldErrors)) {
        const control = this.form.get(field);
        if (control) control.setErrors({ server: messages.join(' ') });
        else unmatched.push(...messages);
      }
      this.formError.set(unmatched.length ? unmatched.join(' ') : error.message);
      return;
    }
    this.formError.set(errorMessage(error));
  }

  protected fieldError(name: FieldName): string | null {
    const control = this.form.controls[name];
    if (!control.touched || !control.errors) return null;
    const errors = control.errors;
    if (errors['server']) return String(errors['server']);
    if (errors['required']) return `${FIELD_LABELS[name]} is required.`;
    if (errors['maxlength']) {
      const max = (errors['maxlength'] as { requiredLength: number }).requiredLength;
      return `${FIELD_LABELS[name]} must be at most ${max} characters.`;
    }
    return `${FIELD_LABELS[name]} is not valid.`;
  }

  protected length(name: 'title' | 'description'): number {
    return this.form.controls[name].value.length;
  }
}
