const mongoose = require('mongoose');

const TASK_STATUSES = ['Not Started', 'In Progress', 'Completed'];
const TASK_PRIORITIES = ['Low', 'Normal', 'High'];

const taskSchema = new mongoose.Schema(
  {
    assignedTo: {
      type: String,
      required: [true, 'Assigned To is required'],
      trim: true,
      minlength: [1, 'Assigned To cannot be empty'],
      maxlength: [100, 'Assigned To cannot exceed 100 characters'],
    },
    status: {
      type: String,
      required: [true, 'Status is required'],
      enum: {
        values: TASK_STATUSES,
        message: `Status must be one of: ${TASK_STATUSES.join(', ')}`,
      },
      default: 'Not Started',
    },
    dueDate: {
      type: Date,
      default: null,
    },
    priority: {
      type: String,
      required: [true, 'Priority is required'],
      enum: {
        values: TASK_PRIORITIES,
        message: `Priority must be one of: ${TASK_PRIORITIES.join(', ')}`,
      },
      default: 'Normal',
    },
    description: {
      type: String,
      trim: true,
      default: '',
      maxlength: [1000, 'Description cannot exceed 1000 characters'],
    },
  },
  {
    timestamps: true,
    versionKey: false,
  }
);

taskSchema.index({ createdAt: -1 });
taskSchema.index({ assignedTo: 1, status: 1, priority: 1 });

const Task = mongoose.model('Task', taskSchema);

module.exports = {
  Task,
  TASK_STATUSES,
  TASK_PRIORITIES,
};
