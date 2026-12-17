// Mirrors the IncidentAgent API DTOs (backend/IncidentAgent.Application/Incidents/*.cs).
// Enums are serialised by the API as strings.

export type Priority = 'P1Critical' | 'P2High' | 'P3Medium' | 'P4Low';

export type IncidentStatus = 'Open' | 'Assigned' | 'Investigating' | 'Pending' | 'Resolved' | 'Closed';

export type HistoryAction =
  | 'Created'
  | 'StatusChanged'
  | 'PriorityChanged'
  | 'Assigned'
  | 'CategoryChanged'
  | 'ServiceChanged';

export interface LookupDto {
  id: string;
  name: string;
}

export interface UserSummaryDto {
  id: string;
  fullName: string;
}

export interface IncidentListItem {
  id: string;
  incidentNumber: string;
  title: string;
  priority: Priority;
  status: IncidentStatus;
  categoryId: string;
  categoryName: string;
  serviceId: string;
  serviceName: string;
  reporterId: string;
  reporterName: string;
  assignedToId: string | null;
  assignedToName: string | null;
  createdAtUtc: string;
  updatedAtUtc: string;
}

export interface IncidentComment {
  id: string;
  text: string;
  authorId: string | null;
  authorName: string | null;
  createdAtUtc: string;
}

export interface IncidentDetails {
  id: string;
  incidentNumber: string;
  title: string;
  description: string;
  priority: Priority;
  status: IncidentStatus;
  category: LookupDto;
  service: LookupDto;
  reporter: UserSummaryDto;
  assignedTo: UserSummaryDto | null;
  createdAtUtc: string;
  updatedAtUtc: string;
  resolvedAtUtc: string | null;
  closedAtUtc: string | null;
  comments: IncidentComment[];
}

export interface IncidentHistoryEntry {
  id: string;
  action: HistoryAction;
  oldValue: string | null;
  newValue: string | null;
  note: string | null;
  actorUserId: string | null;
  actorName: string | null;
  changedAtUtc: string;
}

/** Query parameters of GET /api/incidents. */
export interface IncidentListQuery {
  page?: number;
  pageSize?: number;
  status?: IncidentStatus;
  priority?: Priority;
  categoryId?: string;
  serviceId?: string;
  assignedToId?: string;
  search?: string;
}

export interface CreateIncidentRequest {
  title: string;
  description: string;
  priority: Priority;
  categoryId: string;
  serviceId: string;
  reporterId: string;
  actorUserId?: string;
}

export interface UpdateIncidentRequest {
  title: string;
  description: string;
  priority: Priority;
  categoryId: string;
  serviceId: string;
  actorUserId?: string;
}

export interface AssignIncidentRequest {
  assigneeId: string;
  actorUserId?: string;
}

export interface ChangeStatusRequest {
  newStatus: IncidentStatus;
  actorUserId?: string;
  note?: string;
}

export interface AddCommentRequest {
  text: string;
  actorUserId?: string;
}

/** Global counts built from totalCount of filtered list requests (the API has no stats endpoint). */
export interface DashboardStats {
  total: number;
  byStatus: Record<IncidentStatus, number>;
  byPriority: Record<Priority, number>;
}
