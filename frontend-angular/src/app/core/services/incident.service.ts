import { HttpClient, HttpParams } from '@angular/common/http';
import { Injectable, inject } from '@angular/core';
import { Observable, forkJoin, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { PRIORITIES, STATUSES } from '../constants/incident-rules';
import {
  AddCommentRequest,
  AssignIncidentRequest,
  ChangeStatusRequest,
  CreateIncidentRequest,
  DashboardStats,
  IncidentComment,
  IncidentDetails,
  IncidentHistoryEntry,
  IncidentListItem,
  IncidentListQuery,
  IncidentStatus,
  Priority,
  UpdateIncidentRequest,
} from '../models/incident.models';
import { PagedResult } from '../models/paged-result';

/** Client for /api/incidents. Errors arrive as ApiError (see apiErrorInterceptor). */
@Injectable({ providedIn: 'root' })
export class IncidentService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiBaseUrl}/api/incidents`;

  list(query: IncidentListQuery): Observable<PagedResult<IncidentListItem>> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== null && value !== '') params = params.set(key, String(value));
    }
    return this.http.get<PagedResult<IncidentListItem>>(this.baseUrl, { params });
  }

  get(id: string): Observable<IncidentDetails> {
    return this.http.get<IncidentDetails>(`${this.baseUrl}/${id}`);
  }

  create(request: CreateIncidentRequest): Observable<IncidentDetails> {
    return this.http.post<IncidentDetails>(this.baseUrl, request);
  }

  update(id: string, request: UpdateIncidentRequest): Observable<IncidentDetails> {
    return this.http.put<IncidentDetails>(`${this.baseUrl}/${id}`, request);
  }

  assign(id: string, request: AssignIncidentRequest): Observable<IncidentDetails> {
    return this.http.post<IncidentDetails>(`${this.baseUrl}/${id}/assign`, request);
  }

  changeStatus(id: string, request: ChangeStatusRequest): Observable<IncidentDetails> {
    return this.http.post<IncidentDetails>(`${this.baseUrl}/${id}/status`, request);
  }

  addComment(id: string, request: AddCommentRequest): Observable<IncidentComment> {
    return this.http.post<IncidentComment>(`${this.baseUrl}/${id}/comments`, request);
  }

  history(id: string): Observable<IncidentHistoryEntry[]> {
    return this.http.get<IncidentHistoryEntry[]>(`${this.baseUrl}/${id}/history`);
  }

  /** Global number of incidents matching a filter (totalCount of a pageSize=1 request). */
  count(filter: Omit<IncidentListQuery, 'page' | 'pageSize'> = {}): Observable<number> {
    return this.list({ ...filter, page: 1, pageSize: 1 }).pipe(map((result) => result.totalCount));
  }

  /**
   * Dashboard totals. The API has no stats endpoint, so each figure is the global totalCount
   * of one filtered request; all requests run in parallel.
   */
  dashboardStats(): Observable<DashboardStats> {
    const statusCounts = Object.fromEntries(STATUSES.map((s) => [s, this.count({ status: s })])) as Record<IncidentStatus, Observable<number>>;
    const priorityCounts = Object.fromEntries(PRIORITIES.map((p) => [p, this.count({ priority: p })])) as Record<Priority, Observable<number>>;

    return forkJoin({
      total: this.count(),
      byStatus: forkJoin(statusCounts),
      byPriority: forkJoin(priorityCounts),
    });
  }
}
