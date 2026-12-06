import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { of, throwError } from 'rxjs';
import { TaskListComponent } from './task-list.component';
import { TaskService } from '../../services/task.service';
import { Task, TaskListResponse } from '../../models/task.model';

describe('TaskListComponent', () => {
  let component: TaskListComponent;
  let fixture: ComponentFixture<TaskListComponent>;
  let taskServiceSpy: jasmine.SpyObj<TaskService>;

  const sampleTasks: Task[] = [
    {
      _id: '65f000000000000000000001',
      assignedTo: 'User 1',
      status: 'Completed',
      dueDate: '2024-10-12T00:00:00.000Z',
      priority: 'Low',
      description: 'This task is good',
    },
    {
      _id: '65f000000000000000000002',
      assignedTo: 'User 2',
      status: 'In Progress',
      dueDate: '2024-09-14T00:00:00.000Z',
      priority: 'High',
      description: 'Urgent API task',
    },
  ];

  const defaultListResponse: TaskListResponse = {
    success: true,
    data: sampleTasks,
    pagination: {
      total: 2,
      page: 1,
      limit: 20,
      totalPages: 1,
    },
  };

  beforeEach(async () => {
    taskServiceSpy = jasmine.createSpyObj<TaskService>('TaskService', [
      'getTasks',
      'getTaskById',
      'createTask',
      'updateTask',
      'deleteTask',
    ]);
    taskServiceSpy.getTasks.and.returnValue(of(defaultListResponse));

    await TestBed.configureTestingModule({
      imports: [TaskListComponent],
      providers: [{ provide: TaskService, useValue: taskServiceSpy }],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render Tasks heading, record count, and task rows on init', () => {
    const compiled = fixture.nativeElement as HTMLElement;
    const rows = compiled.querySelectorAll('tbody tr');

    expect(compiled.querySelector('.page-title')?.textContent?.trim()).toBe('Tasks');
    expect(compiled.querySelector('.page-subtitle')?.textContent?.trim()).toBe('All Tasks');
    expect(compiled.querySelector('.record-count')?.textContent?.trim()).toBe('2 records');
    expect(rows.length).toBe(2);
    expect(rows[0].textContent).toContain('User 1');
    expect(rows[0].textContent).toContain('12/10/2024');
    expect(rows[1].textContent).toContain('User 2');
  });

  it('should render empty state when no tasks are returned', () => {
    taskServiceSpy.getTasks.and.returnValue(
      of({
        success: true,
        data: [],
        pagination: { total: 0, page: 1, limit: 20, totalPages: 1 },
      })
    );

    component.refreshTasks();
    fixture.detectChanges();

    const stateEl = fixture.nativeElement.querySelector('.state-message');
    expect(stateEl?.textContent).toContain('No tasks found.');
  });

  it('should display an error banner when loading tasks fails', () => {
    taskServiceSpy.getTasks.and.returnValue(
      throwError(() => new Error('Unable to reach the server.'))
    );

    component.refreshTasks();
    fixture.detectChanges();

    const errorBanner = fixture.nativeElement.querySelector('.banner-error');
    expect(errorBanner?.textContent).toContain('Unable to reach the server.');
  });

  it('should open New Task modal and create a task via TaskService', () => {
    const newTaskPayload = {
      assignedTo: 'User 3',
      status: 'Not Started' as const,
      dueDate: '2026-12-30',
      priority: 'Normal' as const,
      description: 'Created from test',
    };

    taskServiceSpy.createTask.and.returnValue(
      of({
        success: true,
        data: { _id: '65f000000000000000000003', ...newTaskPayload },
      })
    );

    const newTaskBtn: HTMLButtonElement = fixture.nativeElement.querySelectorAll('.toolbar-btn')[0];
    newTaskBtn.click();
    fixture.detectChanges();

    expect(component.isFormModalOpen).toBeTrue();
    expect(fixture.nativeElement.querySelector('#task-form-title')?.textContent?.trim()).toBe(
      'New Task'
    );

    component.handleSaveTask(newTaskPayload);
    fixture.detectChanges();

    expect(taskServiceSpy.createTask).toHaveBeenCalledWith(newTaskPayload);
    expect(component.isFormModalOpen).toBeFalse();
    expect(component.statusMessage).toBe('Task created successfully.');
    expect(taskServiceSpy.getTasks).toHaveBeenCalledTimes(2);
  });

  it('should open Edit Task modal from row action menu and update the task', () => {
    const updatedPayload = {
      assignedTo: 'User 1 Edited',
      status: 'In Progress' as const,
      dueDate: '2024-10-15',
      priority: 'High' as const,
      description: 'Updated comments',
    };

    taskServiceSpy.updateTask.and.returnValue(
      of({
        success: true,
        data: { _id: sampleTasks[0]._id, ...updatedPayload },
      })
    );

    const triggerBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.row-menu-trigger');
    triggerBtn.click();
    fixture.detectChanges();

    const editBtn: HTMLButtonElement = fixture.nativeElement.querySelectorAll('.action-menu-item')[0];
    editBtn.click();
    fixture.detectChanges();

    expect(component.isFormModalOpen).toBeTrue();
    expect(fixture.nativeElement.querySelector('#task-form-title')?.textContent?.trim()).toBe(
      'Edit Task'
    );

    component.handleSaveTask(updatedPayload);
    fixture.detectChanges();

    expect(taskServiceSpy.updateTask).toHaveBeenCalledWith(sampleTasks[0]._id, updatedPayload);
    expect(component.isFormModalOpen).toBeFalse();
    expect(component.statusMessage).toBe('Task updated successfully.');
  });

  it('should open Delete confirmation dialog, cancel on No, and delete on Yes', () => {
    taskServiceSpy.deleteTask.and.returnValue(
      of({
        success: true,
        data: sampleTasks[0],
      })
    );

    const triggerBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.row-menu-trigger');
    triggerBtn.click();
    fixture.detectChanges();

    const deleteMenuBtn: HTMLButtonElement =
      fixture.nativeElement.querySelectorAll('.action-menu-item')[1];
    deleteMenuBtn.click();
    fixture.detectChanges();

    expect(component.taskToDelete?._id).toBe(sampleTasks[0]._id);
    expect(fixture.nativeElement.querySelector('.delete-message')?.textContent).toContain(
      'Do you want to delete task "User 1"?'
    );

    const noBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.delete-dialog .btn-olive');
    noBtn.click();
    fixture.detectChanges();

    expect(component.taskToDelete).toBeNull();
    expect(taskServiceSpy.deleteTask).not.toHaveBeenCalled();

    component.openDeleteModal(sampleTasks[0]);
    fixture.detectChanges();

    const yesBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.delete-dialog .btn-cream');
    yesBtn.click();
    fixture.detectChanges();

    expect(taskServiceSpy.deleteTask).toHaveBeenCalledWith(sampleTasks[0]._id);
    expect(component.statusMessage).toBe('Task deleted successfully.');
    expect(taskServiceSpy.getTasks).toHaveBeenCalledTimes(2);
  });

  it('should trigger debounced search and clear search', fakeAsync(() => {
    component.onSearchChange('Urgent');
    tick(350);

    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith({
      search: 'Urgent',
      page: 1,
      limit: 20,
    });

    component.clearSearch();
    expect(component.searchTerm).toBe('');
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith({
      search: '',
      page: 1,
      limit: 20,
    });
  }));

  it('should navigate across pagination controls and change page size', () => {
    taskServiceSpy.getTasks.and.callFake((query = {}) =>
      of({
        success: true,
        data: sampleTasks,
        pagination: {
          total: 15,
          page: query.page ?? 1,
          limit: query.limit ?? 5,
          totalPages: 3,
        },
      })
    );

    component.onPageSizeChange(5);
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith({
      search: '',
      page: 1,
      limit: 5,
    });

    component.currentPage = 2;
    component.totalPages = 3;

    component.goToNextPage();
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith({ search: '', page: 3, limit: 5 });
    expect(component.currentPage).toBe(3);

    component.goToPrevPage();
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith({ search: '', page: 2, limit: 5 });
    expect(component.currentPage).toBe(2);

    component.goToLastPage();
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith({ search: '', page: 3, limit: 5 });
    expect(component.currentPage).toBe(3);

    component.goToFirstPage();
    expect(taskServiceSpy.getTasks).toHaveBeenCalledWith({ search: '', page: 1, limit: 5 });
    expect(component.currentPage).toBe(1);
  });

  it('should toggle select-all and individual row selections', () => {
    component.toggleSelectAll(true);
    expect(component.allSelectedOnPage).toBeTrue();
    expect(component.selectedIds.size).toBe(2);

    component.toggleRowSelection(sampleTasks[0]._id, false);
    expect(component.allSelectedOnPage).toBeFalse();
    expect(component.selectedIds.size).toBe(1);

    component.toggleSelectAll(false);
    expect(component.selectedIds.size).toBe(0);
  });

  it('should support bulk deleting selected tasks with confirmation', () => {
    taskServiceSpy.deleteTask.and.returnValue(
      of({
        success: true,
        data: sampleTasks[0],
      })
    );

    component.toggleSelectAll(true);
    fixture.detectChanges();

    const bulkBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.btn-danger-outline');
    expect(bulkBtn.textContent).toContain('Delete Selected (2)');

    bulkBtn.click();
    fixture.detectChanges();
    expect(component.isBulkDeleteConfirmOpen).toBeTrue();

    const confirmBtn: HTMLButtonElement = fixture.nativeElement.querySelector(
      '.delete-dialog .btn-cream'
    );
    confirmBtn.click();
    fixture.detectChanges();

    expect(taskServiceSpy.deleteTask).toHaveBeenCalledTimes(2);
    expect(component.isBulkDeleteConfirmOpen).toBeFalse();
    expect(component.selectedIds.size).toBe(0);
    expect(component.statusMessage).toBe('2 tasks deleted successfully.');
  });
});
