import { HttpErrorResponse, HttpInterceptorFn, HttpResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiError, ProblemDetails } from '../models/api-error';
import { ApiStatusService } from '../services/api-status.service';

/**
 * Converts every failed API call into a typed ApiError with a user-facing message,
 * and keeps the API online/offline indicator up to date.
 */
export const apiErrorInterceptor: HttpInterceptorFn = (req, next) => {
  const apiStatus = inject(ApiStatusService);

  return next(req).pipe(
    tap((event) => {
      if (event instanceof HttpResponse) apiStatus.markOnline();
    }),
    catchError((error: unknown) => {
      const apiError = toApiError(error);
      if (apiError.status === 0) apiStatus.markOffline();
      else apiStatus.markOnline();
      return throwError(() => apiError);
    }),
  );
};

function toApiError(error: unknown): ApiError {
  if (!(error instanceof HttpErrorResponse)) {
    return new ApiError(-1, 'Something went wrong. Please try again.');
  }

  if (error.status === 0) {
    return new ApiError(0, `Cannot reach the IncidentAgent API at ${environment.apiBaseUrl}. Check that it is running and try again.`);
  }

  const problem = isProblemDetails(error.error) ? error.error : null;
  const fieldErrors = problem?.errors ?? {};
  const hasFieldErrors = Object.keys(fieldErrors).length > 0;

  const message =
    problem?.detail ??
    (hasFieldErrors ? 'Please correct the highlighted fields.' : undefined) ??
    defaultMessage(error.status);

  return new ApiError(error.status, message, fieldErrors);
}

function isProblemDetails(value: unknown): value is ProblemDetails {
  return typeof value === 'object' && value !== null && ('title' in value || 'detail' in value || 'errors' in value);
}

function defaultMessage(status: number): string {
  switch (status) {
    case 400:
      return 'The request was not valid.';
    case 404:
      return 'The requested item was not found.';
    case 409:
      return 'The change conflicts with the current state of the incident.';
    default:
      return status >= 500 ? 'The API had a problem. Please try again later.' : `The API returned an error (${status}).`;
  }
}
