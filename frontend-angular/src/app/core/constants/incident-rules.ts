import { HistoryAction, IncidentStatus, Priority } from '../models/incident.models';

export const STATUSES: readonly IncidentStatus[] = ['Open', 'Assigned', 'Investigating', 'Pending', 'Resolved', 'Closed'];

export const PRIORITIES: readonly Priority[] = ['P1Critical', 'P2High', 'P3Medium', 'P4Low'];

export const PRIORITY_LABELS: Readonly<Record<Priority, string>> = {
  P1Critical: 'P1 Critical',
  P2High: 'P2 High',
  P3Medium: 'P3 Medium',
  P4Low: 'P4 Low',
};

export const HISTORY_LABELS: Readonly<Record<HistoryAction, string>> = {
  Created: 'Incident created',
  StatusChanged: 'Status changed',
  PriorityChanged: 'Priority changed',
  Assigned: 'Assigned',
  CategoryChanged: 'Category changed',
  ServiceChanged: 'Service changed',
};

/**
 * Client copy of backend/IncidentAgent.Domain/IncidentStatusTransitions.cs.
 * Used only to offer valid choices; the API remains the authority (409 on invalid transitions).
 */
export const STATUS_TRANSITIONS: Readonly<Record<IncidentStatus, readonly IncidentStatus[]>> = {
  Open: ['Assigned', 'Investigating', 'Closed'],
  Assigned: ['Investigating', 'Pending', 'Open'],
  Investigating: ['Pending', 'Resolved', 'Assigned'],
  Pending: ['Investigating', 'Resolved'],
  Resolved: ['Closed', 'Investigating'],
  Closed: [],
};

/** Validation limits from backend/IncidentAgent.Application/Incidents/IncidentValidator.cs. */
export const LIMITS = {
  titleMaxLength: 200,
  descriptionMaxLength: 4000,
  commentMaxLength: 4000,
  noteMaxLength: 1000,
  maxPageSize: 100,
} as const;

export const PAGE_SIZES: readonly number[] = [10, 20, 50];
export const DEFAULT_PAGE_SIZE = 20;

export function isStatus(value: string | null | undefined): value is IncidentStatus {
  return !!value && (STATUSES as readonly string[]).includes(value);
}

export function isPriority(value: string | null | undefined): value is Priority {
  return !!value && (PRIORITIES as readonly string[]).includes(value);
}
