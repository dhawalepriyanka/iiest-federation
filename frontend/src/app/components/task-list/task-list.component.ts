import { CommonModule } from '@angular/common';
import {
  Component,
  DestroyRef,
  HostListener,
  OnInit,
  inject,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { Subject, debounceTime, distinctUntilChanged, forkJoin } from 'rxjs';
import { Task, TaskPayload } from '../../models/task.model';
import { TaskService } from '../../services/task.service';
import { TaskFormComponent } from '../task-form/task-form.component';

@Component({
  selector: 'app-task-list',
  standalone: true,
  imports: [CommonModule, FormsModule, TaskFormComponent],
  templateUrl: './task-list.component.html',
  styleUrl: './task-list.component.css',
})
export class TaskListComponent implements OnInit {
  private readonly taskService = inject(TaskService);
  private readonly destroyRef = inject(DestroyRef);
  private readonly searchInput$ = new Subject<string>();

  tasks: Task[] = [];
  totalRecords = 0;
  currentPage = 1;
  pageSize = 20;
  totalPages = 1;
  readonly pageSizeOptions = [5, 10, 20, 50];

  searchTerm = '';
  isLoading = false;
  isSaving = false;
  isDeleting = false;

  errorMessage = '';
  formErrorMessage = '';
  statusMessage = '';

  selectedIds = new Set<string>();
  openMenuTaskId: string | null = null;

  isFormModalOpen = false;
  editingTask: Task | null = null;
  taskToDelete: Task | null = null;
  isBulkDeleteConfirmOpen = false;

  ngOnInit(): void {
    this.searchInput$
      .pipe(debounceTime(300), distinctUntilChanged(), takeUntilDestroyed(this.destroyRef))
      .subscribe((term) => {
        this.searchTerm = term;
        this.currentPage = 1;
        this.loadTasks();
      });

    this.loadTasks();
  }

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && !target.closest('.action-menu-wrapper')) {
      this.openMenuTaskId = null;
    }
  }

  @HostListener('document:keydown.escape')
  onEscapeKey(): void {
    if (this.openMenuTaskId !== null) {
      this.openMenuTaskId = null;
      return;
    }
    if (this.taskToDelete && !this.isDeleting) {
      this.cancelDelete();
      return;
    }
    if (this.isBulkDeleteConfirmOpen && !this.isDeleting) {
      this.cancelBulkDelete();
    }
  }

  get allSelectedOnPage(): boolean {
    return this.tasks.length > 0 && this.tasks.every((task) => this.selectedIds.has(task._id));
  }

  get recordCountLabel(): string {
    const base = `${this.totalRecords} ${this.totalRecords === 1 ? 'record' : 'records'}`;
    if (this.selectedIds.size > 0) {
      return `${base} (${this.selectedIds.size} selected)`;
    }
    return base;
  }

  loadTasks(): void {
    this.isLoading = true;
    this.errorMessage = '';

    this.taskService
      .getTasks({
        search: this.searchTerm,
        page: this.currentPage,
        limit: this.pageSize,
      })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.tasks = response.data;
          this.totalRecords = response.pagination.total;
          this.currentPage = response.pagination.page;
          this.totalPages = response.pagination.totalPages;
          this.pruneSelections();
          this.isLoading = false;
        },
        error: (err: Error) => {
          this.errorMessage = err.message || 'Failed to load tasks.';
          this.isLoading = false;
        },
      });
  }

  onSearchChange(value: string): void {
    this.searchInput$.next(value);
  }

  onSearchSubmit(): void {
    this.currentPage = 1;
    this.loadTasks();
  }

  clearSearch(): void {
    this.searchTerm = '';
    this.currentPage = 1;
    this.loadTasks();
  }

  refreshTasks(): void {
    this.openMenuTaskId = null;
    this.statusMessage = '';
    this.loadTasks();
  }

  openNewTaskModal(): void {
    this.openMenuTaskId = null;
    this.formErrorMessage = '';
    this.editingTask = null;
    this.isFormModalOpen = true;
  }

  openEditTaskModal(task: Task): void {
    this.openMenuTaskId = null;
    this.formErrorMessage = '';
    this.editingTask = { ...task };
    this.isFormModalOpen = true;
  }

  closeFormModal(): void {
    this.isFormModalOpen = false;
    this.editingTask = null;
    this.formErrorMessage = '';
  }

  handleSaveTask(payload: TaskPayload): void {
    this.isSaving = true;
    this.formErrorMessage = '';
    this.statusMessage = '';

    const request$ = this.editingTask
      ? this.taskService.updateTask(this.editingTask._id, payload)
      : this.taskService.createTask(payload);

    const actionLabel = this.editingTask ? 'updated' : 'created';

    request$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: () => {
        this.isSaving = false;
        this.closeFormModal();
        this.statusMessage = `Task ${actionLabel} successfully.`;
        this.loadTasks();
      },
      error: (err: Error) => {
        this.isSaving = false;
        this.formErrorMessage = err.message || 'Failed to save task.';
      },
    });
  }

  openDeleteModal(task: Task): void {
    this.openMenuTaskId = null;
    this.taskToDelete = task;
  }

  cancelDelete(): void {
    if (!this.isDeleting) {
      this.taskToDelete = null;
    }
  }

  confirmDelete(): void {
    if (!this.taskToDelete || this.isDeleting) {
      return;
    }

    this.isDeleting = true;
    this.errorMessage = '';
    this.statusMessage = '';
    const deletedId = this.taskToDelete._id;

    this.taskService
      .deleteTask(deletedId)
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isDeleting = false;
          this.selectedIds.delete(deletedId);
          this.taskToDelete = null;
          this.statusMessage = 'Task deleted successfully.';
          if (this.tasks.length === 1 && this.currentPage > 1) {
            this.currentPage -= 1;
          }
          this.loadTasks();
        },
        error: (err: Error) => {
          this.isDeleting = false;
          this.taskToDelete = null;
          this.errorMessage = err.message || 'Failed to delete task.';
        },
      });
  }

  openBulkDeleteModal(): void {
    if (this.selectedIds.size > 0) {
      this.openMenuTaskId = null;
      this.isBulkDeleteConfirmOpen = true;
    }
  }

  cancelBulkDelete(): void {
    if (!this.isDeleting) {
      this.isBulkDeleteConfirmOpen = false;
    }
  }

  confirmBulkDelete(): void {
    const ids = Array.from(this.selectedIds);
    if (ids.length === 0 || this.isDeleting) {
      return;
    }

    this.isDeleting = true;
    this.errorMessage = '';
    this.statusMessage = '';

    forkJoin(ids.map((id) => this.taskService.deleteTask(id)))
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.isDeleting = false;
          this.isBulkDeleteConfirmOpen = false;
          this.selectedIds.clear();
          this.statusMessage = `${ids.length} ${ids.length === 1 ? 'task' : 'tasks'} deleted successfully.`;
          if (ids.length >= this.tasks.length && this.currentPage > 1) {
            this.currentPage -= 1;
          }
          this.loadTasks();
        },
        error: (err: Error) => {
          this.isDeleting = false;
          this.isBulkDeleteConfirmOpen = false;
          this.errorMessage = err.message || 'Failed to delete selected tasks.';
        },
      });
  }

  toggleActionMenu(taskId: string, event: MouseEvent): void {
    event.stopPropagation();
    this.openMenuTaskId = this.openMenuTaskId === taskId ? null : taskId;
  }

  toggleSelectAll(checked: boolean): void {
    if (checked) {
      for (const task of this.tasks) {
        this.selectedIds.add(task._id);
      }
    } else {
      for (const task of this.tasks) {
        this.selectedIds.delete(task._id);
      }
    }
  }

  toggleRowSelection(taskId: string, checked: boolean): void {
    if (checked) {
      this.selectedIds.add(taskId);
    } else {
      this.selectedIds.delete(taskId);
    }
  }

  onPageSizeChange(newSize: number): void {
    this.pageSize = Number(newSize);
    this.currentPage = 1;
    this.loadTasks();
  }

  goToFirstPage(): void {
    if (this.currentPage > 1) {
      this.currentPage = 1;
      this.loadTasks();
    }
  }

  goToPrevPage(): void {
    if (this.currentPage > 1) {
      this.currentPage -= 1;
      this.loadTasks();
    }
  }

  goToNextPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage += 1;
      this.loadTasks();
    }
  }

  goToLastPage(): void {
    if (this.currentPage < this.totalPages) {
      this.currentPage = this.totalPages;
      this.loadTasks();
    }
  }

  formatDueDate(dueDate: string | null): string {
    if (!dueDate) {
      return '—';
    }
    const parsed = new Date(dueDate);
    if (Number.isNaN(parsed.getTime())) {
      return '—';
    }
    const day = String(parsed.getUTCDate()).padStart(2, '0');
    const month = String(parsed.getUTCMonth() + 1).padStart(2, '0');
    const year = parsed.getUTCFullYear();
    return `${day}/${month}/${year}`;
  }

  private pruneSelections(): void {
    const visibleIds = new Set(this.tasks.map((t) => t._id));
    for (const id of Array.from(this.selectedIds)) {
      if (!visibleIds.has(id)) {
        this.selectedIds.delete(id);
      }
    }
  }
}
