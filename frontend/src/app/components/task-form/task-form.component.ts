import {
  Component,
  EventEmitter,
  HostListener,
  Input,
  OnChanges,
  Output,
  SimpleChanges,
  inject,
} from '@angular/core';
import {
  AbstractControl,
  FormBuilder,
  ReactiveFormsModule,
  ValidationErrors,
  Validators,
} from '@angular/forms';
import {
  TASK_PRIORITIES,
  TASK_STATUSES,
  Task,
  TaskPayload,
  TaskPriority,
  TaskStatus,
} from '../../models/task.model';

/**
 * Validates that a string control contains at least one non-whitespace character.
 */
function nonWhitespaceValidator(control: AbstractControl): ValidationErrors | null {
  const value = control.value;
  if (typeof value === 'string' && value.trim().length === 0) {
    return { required: true };
  }
  return null;
}

@Component({
  selector: 'app-task-form',
  standalone: true,
  imports: [ReactiveFormsModule],
  templateUrl: './task-form.component.html',
  styleUrl: './task-form.component.css',
})
export class TaskFormComponent implements OnChanges {
  private readonly fb = inject(FormBuilder);

  @Input() task: Task | null = null;
  @Input() isSaving = false;
  @Input() errorMessage = '';

  @Output() saveTask = new EventEmitter<TaskPayload>();
  @Output() cancelForm = new EventEmitter<void>();

  readonly statuses = TASK_STATUSES;
  readonly priorities = TASK_PRIORITIES;

  submitted = false;

  readonly taskForm = this.fb.nonNullable.group({
    assignedTo: ['', [Validators.required, nonWhitespaceValidator, Validators.maxLength(100)]],
    status: ['Not Started' as TaskStatus, [Validators.required]],
    dueDate: [''],
    priority: ['Normal' as TaskPriority, [Validators.required]],
    description: ['', [Validators.maxLength(1000)]],
  });

  get isEditMode(): boolean {
    return this.task !== null;
  }

  get modalTitle(): string {
    return this.isEditMode ? 'Edit Task' : 'New Task';
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['task']) {
      this.submitted = false;
      this.populateForm(this.task);
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (!this.isSaving) {
      this.onCancel();
    }
  }

  hasError(controlName: 'assignedTo' | 'status' | 'dueDate' | 'priority' | 'description'): boolean {
    const control = this.taskForm.controls[controlName];
    return control.invalid && (control.touched || control.dirty || this.submitted);
  }

  onSubmit(): void {
    this.submitted = true;
    this.taskForm.markAllAsTouched();

    if (this.taskForm.invalid || this.isSaving) {
      return;
    }

    const raw = this.taskForm.getRawValue();
    const payload: TaskPayload = {
      assignedTo: raw.assignedTo.trim(),
      status: raw.status,
      dueDate: raw.dueDate ? raw.dueDate : null,
      priority: raw.priority,
      description: raw.description.trim(),
    };

    this.saveTask.emit(payload);
  }

  onCancel(): void {
    if (!this.isSaving) {
      this.cancelForm.emit();
    }
  }

  onBackdropClick(event: MouseEvent): void {
    if (event.target === event.currentTarget) {
      this.onCancel();
    }
  }

  private populateForm(task: Task | null): void {
    if (!task) {
      this.taskForm.reset({
        assignedTo: '',
        status: 'Not Started',
        dueDate: '',
        priority: 'Normal',
        description: '',
      });
      return;
    }

    this.taskForm.reset({
      assignedTo: task.assignedTo ?? '',
      status: task.status ?? 'Not Started',
      dueDate: this.toDateInputValue(task.dueDate),
      priority: task.priority ?? 'Normal',
      description: task.description ?? '',
    });
  }

  private toDateInputValue(dateValue: string | null): string {
    if (!dateValue) {
      return '';
    }
    const parsed = new Date(dateValue);
    if (Number.isNaN(parsed.getTime())) {
      return '';
    }
    return parsed.toISOString().slice(0, 10);
  }
}
