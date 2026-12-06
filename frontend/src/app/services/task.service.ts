import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpErrorResponse, HttpParams } from '@angular/common/http';
import { Observable, catchError, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  TaskListResponse,
  TaskPayload,
  TaskQueryParams,
  TaskResponse,
} from '../models/task.model';

@Injectable({
  providedIn: 'root',
})
export class TaskService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/tasks`;

  /**
   * Retrieves tasks from the backend with optional search, filters, sorting, and pagination.
   */
  getTasks(query: TaskQueryParams = {}): Observable<TaskListResponse> {
    let params = new HttpParams();

    if (query.search && query.search.trim().length > 0) {
      params = params.set('search', query.search.trim());
    }
    if (query.status) {
      params = params.set('status', query.status);
    }
    if (query.priority) {
      params = params.set('priority', query.priority);
    }
    if (query.sortBy) {
      params = params.set('sortBy', query.sortBy);
    }
    if (query.sortOrder) {
      params = params.set('sortOrder', query.sortOrder);
    }
    if (query.page !== undefined) {
      params = params.set('page', String(query.page));
    }
    if (query.limit !== undefined) {
      params = params.set('limit', String(query.limit));
    }

    return this.http
      .get<TaskListResponse>(this.baseUrl, { params })
      .pipe(catchError((error) => this.handleError(error)));
  }

  /**
   * Retrieves a single task by ID.
   */
  getTaskById(id: string): Observable<TaskResponse> {
    return this.http
      .get<TaskResponse>(`${this.baseUrl}/${encodeURIComponent(id)}`)
      .pipe(catchError((error) => this.handleError(error)));
  }

  /**
   * Creates a new task in MongoDB via the REST API.
   */
  createTask(payload: TaskPayload): Observable<TaskResponse> {
    return this.http
      .post<TaskResponse>(this.baseUrl, payload)
      .pipe(catchError((error) => this.handleError(error)));
  }

  /**
   * Updates an existing task by ID.
   */
  updateTask(id: string, payload: TaskPayload): Observable<TaskResponse> {
    return this.http
      .put<TaskResponse>(`${this.baseUrl}/${encodeURIComponent(id)}`, payload)
      .pipe(catchError((error) => this.handleError(error)));
  }

  /**
   * Permanently deletes a task by ID.
   */
  deleteTask(id: string): Observable<TaskResponse> {
    return this.http
      .delete<TaskResponse>(`${this.baseUrl}/${encodeURIComponent(id)}`)
      .pipe(catchError((error) => this.handleError(error)));
  }

  /**
   * Normalizes HTTP and backend validation errors into user-friendly Error instances.
   */
  private handleError(error: HttpErrorResponse): Observable<never> {
    if (error.status === 0) {
      return throwError(
        () => new Error('Unable to reach the server. Please verify the backend API is running.')
      );
    }

    const body = error.error as { message?: string; errors?: Record<string, string> } | null;
    if (body?.errors && Object.keys(body.errors).length > 0) {
      const details = Object.values(body.errors).join('; ');
      return throwError(() => new Error(details));
    }

    const message = body?.message || `Request failed with status ${error.status}`;
    return throwError(() => new Error(message));
  }
}
