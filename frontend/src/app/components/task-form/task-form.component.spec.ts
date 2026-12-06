import { SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TaskFormComponent } from './task-form.component';
import { Task } from '../../models/task.model';

describe('TaskFormComponent', () => {
  let component: TaskFormComponent;
  let fixture: ComponentFixture<TaskFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [TaskFormComponent],
    }).compileComponents();

    fixture = TestBed.createComponent(TaskFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should render "New Task" heading and default values when task input is null', () => {
    const title = fixture.nativeElement.querySelector('#task-form-title')?.textContent?.trim();
    expect(title).toBe('New Task');
    expect(component.taskForm.controls.status.value).toBe('Not Started');
    expect(component.taskForm.controls.priority.value).toBe('Normal');
  });

  it('should render "Edit Task" heading and populate existing task fields', () => {
    const existingTask: Task = {
      _id: '65f000000000000000000001',
      assignedTo: 'User 1',
      status: 'In Progress',
      dueDate: '2026-12-20T00:00:00.000Z',
      priority: 'High',
      description: 'Existing task details',
    };

    component.task = existingTask;
    component.ngOnChanges({
      task: new SimpleChange(null, existingTask, false),
    });
    fixture.detectChanges();

    const title = fixture.nativeElement.querySelector('#task-form-title')?.textContent?.trim();
    expect(title).toBe('Edit Task');
    expect(component.taskForm.getRawValue()).toEqual({
      assignedTo: 'User 1',
      status: 'In Progress',
      dueDate: '2026-12-20',
      priority: 'High',
      description: 'Existing task details',
    });
  });

  it('should show validation error and block emit when assignedTo is blank', () => {
    const emitSpy = spyOn(component.saveTask, 'emit');

    component.taskForm.controls.assignedTo.setValue('   ');
    component.onSubmit();
    fixture.detectChanges();

    const errorEl = fixture.nativeElement.querySelector('.field-error');
    expect(emitSpy).not.toHaveBeenCalled();
    expect(errorEl?.textContent).toContain('Assigned To is required.');
  });

  it('should emit trimmed TaskPayload when form is valid', () => {
    const emitSpy = spyOn(component.saveTask, 'emit');

    component.taskForm.setValue({
      assignedTo: '  User 2  ',
      status: 'Completed',
      dueDate: '2026-12-25',
      priority: 'Low',
      description: '  Finish UI tests  ',
    });

    component.onSubmit();

    expect(emitSpy).toHaveBeenCalledWith({
      assignedTo: 'User 2',
      status: 'Completed',
      dueDate: '2026-12-25',
      priority: 'Low',
      description: 'Finish UI tests',
    });
  });

  it('should emit null dueDate when dueDate is empty', () => {
    const emitSpy = spyOn(component.saveTask, 'emit');

    component.taskForm.setValue({
      assignedTo: 'User 3',
      status: 'Not Started',
      dueDate: '',
      priority: 'Normal',
      description: '',
    });

    component.onSubmit();

    expect(emitSpy).toHaveBeenCalledWith({
      assignedTo: 'User 3',
      status: 'Not Started',
      dueDate: null,
      priority: 'Normal',
      description: '',
    });
  });

  it('should emit cancelForm when Cancel button is clicked', () => {
    const cancelSpy = spyOn(component.cancelForm, 'emit');
    const cancelBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.btn-cream');
    cancelBtn.click();
    expect(cancelSpy).toHaveBeenCalled();
  });

  it('should display API error message and disable actions while saving', () => {
    component.errorMessage = 'Server validation failed';
    component.isSaving = true;
    fixture.detectChanges();

    const alertEl = fixture.nativeElement.querySelector('.form-alert');
    const saveBtn: HTMLButtonElement = fixture.nativeElement.querySelector('.btn-olive');

    expect(alertEl?.textContent).toContain('Server validation failed');
    expect(saveBtn.disabled).toBeTrue();
    expect(saveBtn.textContent?.trim()).toBe('Saving...');
  });
});
