import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TaskService } from './task.service';
import { environment } from '../../environments/environment';
import { TaskPayload } from '../models/task.model';

describe('TaskService', () => {
  let service: TaskService;
  let httpMock: HttpTestingController;
  const tasksUrl = `${environment.apiUrl}/tasks`;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting(), TaskService],
    });
    service = TestBed.inject(TaskService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('should fetch tasks with search, filter, sort, and pagination parameters', () => {
    const mockResponse = {
      success: true,
      data: [
        {
          _id: '65f000000000000000000001',
          assignedTo: 'User 1',
          status: 'Completed' as const,
          dueDate: '2024-10-12T00:00:00.000Z',
          priority: 'Low' as const,
          description: 'This task is good',
        },
      ],
      summary: { total: 1, notStarted: 0, inProgress: 0, completed: 1 },
      pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
    };

    service
      .getTasks({
        search: 'User 1',
        status: 'Completed',
        priority: 'Low',
        sortBy: 'dueDate',
        sortOrder: 'asc',
        page: 1,
        limit: 20,
      })
      .subscribe((res) => {
        expect(res.data.length).toBe(1);
        expect(res.data[0].assignedTo).toBe('User 1');
        expect(res.pagination.total).toBe(1);
      });

    const req = httpMock.expectOne(
      (r) =>
        r.url === tasksUrl &&
        r.params.get('search') === 'User 1' &&
        r.params.get('status') === 'Completed' &&
        r.params.get('priority') === 'Low' &&
        r.params.get('sortBy') === 'dueDate' &&
        r.params.get('sortOrder') === 'asc' &&
        r.params.get('page') === '1' &&
        r.params.get('limit') === '20'
    );
    expect(req.request.method).toBe('GET');
    req.flush(mockResponse);
  });

  it('should create a task via POST', () => {
    const payload: TaskPayload = {
      assignedTo: 'User 2',
      status: 'Not Started',
      dueDate: '2026-12-20',
      priority: 'High',
      description: 'New task item',
    };

    service.createTask(payload).subscribe((res) => {
      expect(res.success).toBe(true);
      expect(res.data.assignedTo).toBe('User 2');
    });

    const req = httpMock.expectOne(tasksUrl);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(payload);
    req.flush({
      success: true,
      data: { _id: '65f000000000000000000002', ...payload },
    });
  });

  it('should update an existing task via PUT', () => {
    const id = '65f000000000000000000002';
    const payload: TaskPayload = {
      assignedTo: 'User 2',
      status: 'Completed',
      dueDate: '2026-12-21',
      priority: 'Normal',
      description: 'Updated item',
    };

    service.updateTask(id, payload).subscribe((res) => {
      expect(res.data.status).toBe('Completed');
    });

    const req = httpMock.expectOne(`${tasksUrl}/${id}`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual(payload);
    req.flush({ success: true, data: { _id: id, ...payload } });
  });

  it('should delete a task via DELETE', () => {
    const id = '65f000000000000000000002';

    service.deleteTask(id).subscribe((res) => {
      expect(res.success).toBe(true);
    });

    const req = httpMock.expectOne(`${tasksUrl}/${id}`);
    expect(req.request.method).toBe('DELETE');
    req.flush({
      success: true,
      data: {
        _id: id,
        assignedTo: 'User 2',
        status: 'Completed',
        dueDate: null,
        priority: 'Normal',
        description: '',
      },
    });
  });

  it('should format validation errors returned by the API', () => {
    service
      .createTask({
        assignedTo: '',
        status: 'Not Started',
        dueDate: null,
        priority: 'Normal',
        description: '',
      })
      .subscribe({
        next: () => fail('Expected error to be thrown'),
        error: (err: Error) => {
          expect(err.message).toContain('Assigned To is required');
        },
      });

    const req = httpMock.expectOne(tasksUrl);
    req.flush(
      {
        success: false,
        message: 'Validation failed',
        errors: { assignedTo: 'Assigned To is required' },
      },
      { status: 400, statusText: 'Bad Request' }
    );
  });
});
