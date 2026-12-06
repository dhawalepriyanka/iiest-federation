const { Task, TASK_STATUSES, TASK_PRIORITIES } = require('../models/Task');
const { HttpError } = require('../middleware/validateTask');

const ALLOWED_SORT_FIELDS = ['assignedTo', 'status', 'dueDate', 'priority', 'createdAt'];

/**
 * Escapes special regular expression characters in user search input.
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds a MongoDB filter object from search, status, and priority query parameters.
 */
function buildTaskFilter(query = {}) {
  const filter = {};

  if (typeof query.search === 'string' && query.search.trim().length > 0) {
    const regex = new RegExp(escapeRegex(query.search.trim()), 'i');
    filter.$or = [
      { assignedTo: regex },
      { status: regex },
      { priority: regex },
      { description: regex },
    ];
  }

  if (typeof query.status === 'string' && TASK_STATUSES.includes(query.status)) {
    filter.status = query.status;
  }

  if (typeof query.priority === 'string' && TASK_PRIORITIES.includes(query.priority)) {
    filter.priority = query.priority;
  }

  return filter;
}

/**
 * Resolves a safe MongoDB sort specification from whitelisted query parameters.
 */
function buildSortOption(sortBy, sortOrder) {
  const field = ALLOWED_SORT_FIELDS.includes(sortBy) ? sortBy : 'createdAt';
  const direction = sortOrder === 'asc' ? 1 : -1;
  return { [field]: direction, _id: -1 };
}

/**
 * Aggregates global task counts grouped by status.
 */
async function getTaskSummary() {
  const grouped = await Task.aggregate([
    { $group: { _id: '$status', count: { $sum: 1 } } },
  ]);

  const summary = {
    total: 0,
    notStarted: 0,
    inProgress: 0,
    completed: 0,
  };

  for (const row of grouped) {
    const count = Number(row.count) || 0;
    summary.total += count;
    if (row._id === 'Not Started') summary.notStarted = count;
    if (row._id === 'In Progress') summary.inProgress = count;
    if (row._id === 'Completed') summary.completed = count;
  }

  return summary;
}

/**
 * GET /api/tasks
 * Retrieves tasks with optional search, filtering, sorting, pagination, and status summary.
 */
async function getTasks(req, res, next) {
  try {
    const filter = buildTaskFilter(req.query);
    const sort = buildSortOption(req.query.sortBy, req.query.sortOrder);
    const hasPaginationParams = req.query.page !== undefined || req.query.limit !== undefined;

    if (!hasPaginationParams) {
      const [tasks, summary] = await Promise.all([
        Task.find(filter).sort(sort).lean(),
        getTaskSummary(),
      ]);
      return res.status(200).json({
        success: true,
        data: tasks,
        summary,
        pagination: {
          total: tasks.length,
          page: 1,
          limit: tasks.length || 20,
          totalPages: 1,
        },
      });
    }

    const rawPage = Number.parseInt(req.query.page, 10);
    const rawLimit = Number.parseInt(req.query.limit, 10);
    const limit = Number.isInteger(rawLimit) && rawLimit > 0 ? Math.min(rawLimit, 100) : 20;

    const [total, summary] = await Promise.all([
      Task.countDocuments(filter),
      getTaskSummary(),
    ]);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const requestedPage = Number.parseInt(req.query.page, 10);
    const validPage = Number.isInteger(requestedPage) && requestedPage > 0 ? requestedPage : 1;
    const page = Math.min(validPage, totalPages);
    const skip = (page - 1) * limit;

    const tasks = await Task.find(filter)
      .sort(sort)
      .skip(skip)
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      data: tasks,
      summary,
      pagination: {
        total,
        page,
        limit,
        totalPages,
      },
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * GET /api/tasks/:id
 * Retrieves a single task by its MongoDB ObjectId.
 */
async function getTaskById(req, res, next) {
  try {
    const task = await Task.findById(req.params.id).lean();
    if (!task) {
      return next(new HttpError(404, 'Task not found'));
    }

    return res.status(200).json({
      success: true,
      data: task,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * POST /api/tasks
 * Creates and persists a new task in MongoDB.
 */
async function createTask(req, res, next) {
  try {
    const task = await Task.create(req.validatedTask);
    return res.status(201).json({
      success: true,
      message: 'Task created successfully',
      data: task,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * PUT /api/tasks/:id
 * Updates an existing task by ID in MongoDB.
 */
async function updateTask(req, res, next) {
  try {
    const task = await Task.findByIdAndUpdate(req.params.id, req.validatedTask, {
      new: true,
      runValidators: true,
    });

    if (!task) {
      return next(new HttpError(404, 'Task not found'));
    }

    return res.status(200).json({
      success: true,
      message: 'Task updated successfully',
      data: task,
    });
  } catch (err) {
    return next(err);
  }
}

/**
 * DELETE /api/tasks/:id
 * Permanently removes a task from MongoDB.
 */
async function deleteTask(req, res, next) {
  try {
    const task = await Task.findByIdAndDelete(req.params.id);
    if (!task) {
      return next(new HttpError(404, 'Task not found'));
    }

    return res.status(200).json({
      success: true,
      message: 'Task deleted successfully',
      data: task,
    });
  } catch (err) {
    return next(err);
  }
}

module.exports = {
  getTasks,
  getTaskById,
  createTask,
  updateTask,
  deleteTask,
};
