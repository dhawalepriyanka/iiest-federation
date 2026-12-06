const mongoose = require('mongoose');
const { TASK_STATUSES, TASK_PRIORITIES } = require('../models/Task');

/**
 * Custom error with an HTTP status code and optional validation details.
 */
class HttpError extends Error {
  constructor(statusCode, message, errors = undefined) {
    super(message);
    this.statusCode = statusCode;
    this.errors = errors;
  }
}

/**
 * Validates that the `:id` route parameter is a valid MongoDB ObjectId.
 */
function validateObjectId(req, res, next) {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    return next(new HttpError(400, 'Invalid task ID format'));
  }
  return next();
}

/**
 * Validates and normalizes incoming task payload for create/update operations.
 */
function validateTaskPayload(req, res, next) {
  const { assignedTo, status, dueDate, priority, description } = req.body || {};
  const errors = {};

  if (typeof assignedTo !== 'string' || assignedTo.trim().length === 0) {
    errors.assignedTo = 'Assigned To is required';
  } else if (assignedTo.trim().length > 100) {
    errors.assignedTo = 'Assigned To cannot exceed 100 characters';
  }

  if (typeof status !== 'string' || !TASK_STATUSES.includes(status)) {
    errors.status = `Status must be one of: ${TASK_STATUSES.join(', ')}`;
  }

  if (typeof priority !== 'string' || !TASK_PRIORITIES.includes(priority)) {
    errors.priority = `Priority must be one of: ${TASK_PRIORITIES.join(', ')}`;
  }

  let normalizedDueDate = null;
  if (dueDate !== undefined && dueDate !== null && dueDate !== '') {
    const parsedDate = new Date(dueDate);
    if (Number.isNaN(parsedDate.getTime())) {
      errors.dueDate = 'Due Date must be a valid date';
    } else {
      normalizedDueDate = parsedDate;
    }
  }

  if (description !== undefined && description !== null) {
    if (typeof description !== 'string') {
      errors.description = 'Description must be a string';
    } else if (description.trim().length > 1000) {
      errors.description = 'Description cannot exceed 1000 characters';
    }
  }

  if (Object.keys(errors).length > 0) {
    return next(new HttpError(400, 'Validation failed', errors));
  }

  req.validatedTask = {
    assignedTo: assignedTo.trim(),
    status,
    dueDate: normalizedDueDate,
    priority,
    description: typeof description === 'string' ? description.trim() : '',
  };

  return next();
}

module.exports = {
  HttpError,
  validateObjectId,
  validateTaskPayload,
};
