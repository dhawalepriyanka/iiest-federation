export type TaskStatus = 'Not Started' | 'In Progress' | 'Completed';
export type TaskPriority = 'Low' | 'Normal' | 'High';
export type TaskSortField = 'assignedTo' | 'status' | 'dueDate' | 'priority' | 'createdAt';
export type SortDirection = 'asc' | 'desc';

export const TASK_STATUSES: readonly TaskStatus[] = [
  'Not Started',
  'In Progress',
  'Completed',
];

export const TASK_PRIORITIES: readonly TaskPriority[] = ['Low', 'Normal', 'High'];

export interface Task {
  _id: string;
  assignedTo: string;
  status: TaskStatus;
  dueDate: string | null;
  priority: TaskPriority;
  description: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface TaskPayload {
  assignedTo: string;
  status: TaskStatus;
  dueDate: string | null;
  priority: TaskPriority;
  description: string;
}

export interface TaskSummary {
  total: number;
  notStarted: number;
  inProgress: number;
  completed: number;
}

export interface PaginationMeta {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface TaskListResponse {
  success: boolean;
  data: Task[];
  summary?: TaskSummary;
  pagination: PaginationMeta;
}

export interface TaskResponse {
  success: boolean;
  message?: string;
  data: Task;
}

export interface TaskQueryParams {
  search?: string;
  status?: TaskStatus | '';
  priority?: TaskPriority | '';
  sortBy?: TaskSortField;
  sortOrder?: SortDirection;
  page?: number;
  limit?: number;
}
