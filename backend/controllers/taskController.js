const { Task } = require('../models/Task');
const { HttpError } = require('../middleware/validateTask');

/**
 * Escapes special regular expression characters in user search input.
 */
function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

/**
 * Builds a MongoDB filter object from optional search query parameters.
 */
function buildTaskFilter(searchQuery) {
  if (typeof searchQuery !== 'string' || searchQuery.trim().length === 0) {
    return {};
  }

  const regex = new RegExp(escapeRegex(searchQuery.trim()), 'i');
  return {
    $or: [
      { assignedTo: regex },
      { status: regex },
      { priority: regex },
      { description: regex },
    ],
  };
}

/**
 * GET /api/tasks
 * Retrieves tasks with optional search and pagination support.
 */
async function getTasks(req, res, next) {
  try {
    const filter = buildTaskFilter(req.query.search);
    const hasPaginationParams = req.query.page !== undefined || req.query.limit !== undefined;

    if (!hasPaginationParams) {
      const tasks = await Task.find(filter).sort({ createdAt: -1 }).lean();
      return res.status(200).json({
        success: true,
        data: tasks,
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
    const total = await Task.countDocuments(filter);
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const requestedPage = Number.isInteger(rawPage) && rawPage > 0 ? rawPage : 1;
    const page = Math.min(requestedPage, totalPages);
    const skip = (page - 1) * limit;

    const tasks = await Task.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean();

    return res.status(200).json({
      success: true,
      data: tasks,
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
