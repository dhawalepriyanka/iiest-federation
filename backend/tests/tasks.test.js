const request = require('supertest');
const mongoose = require('mongoose');
const createApp = require('../app');
const db = require('../config/db');
const { Task } = require('../models/Task');

let app;
let dbConnectedSpy;

beforeAll(() => {
  dbConnectedSpy = jest.spyOn(db, 'isDatabaseConnected').mockReturnValue(true);
  app = createApp();
});

afterEach(() => {
  jest.restoreAllMocks();
  dbConnectedSpy = jest.spyOn(db, 'isDatabaseConnected').mockReturnValue(true);
});

afterAll(() => {
  jest.restoreAllMocks();
});

/**
 * Helper to mock Task.find().sort().skip().limit().lean() chain and Task.aggregate summary.
 */
function mockTaskFindChain(tasks, aggregateRows = []) {
  const leanMock = jest.fn().mockResolvedValue(tasks);
  const limitMock = jest.fn().mockReturnValue({ lean: leanMock });
  const skipMock = jest.fn().mockReturnValue({ limit: limitMock });
  const sortMock = jest.fn().mockReturnValue({
    lean: leanMock,
    skip: skipMock,
  });
  const findSpy = jest.spyOn(Task, 'find').mockReturnValue({ sort: sortMock });
  const aggregateSpy = jest.spyOn(Task, 'aggregate').mockResolvedValue(aggregateRows);
  return { findSpy, sortMock, skipMock, limitMock, leanMock, aggregateSpy };
}

describe('Task Mongoose Schema Validation', () => {
  it('validates a complete task with allowed status and priority values', () => {
    const task = new Task({
      assignedTo: '  User 1  ',
      status: 'In Progress',
      dueDate: new Date('2026-12-20'),
      priority: 'High',
      description: '  Review pull request  ',
    });

    const validationError = task.validateSync();
    expect(validationError).toBeUndefined();
    expect(task.assignedTo).toBe('User 1');
    expect(task.description).toBe('Review pull request');
  });

  it('rejects missing assignedTo and invalid enum values', () => {
    const task = new Task({
      status: 'Blocked',
      priority: 'Critical',
    });

    const validationError = task.validateSync();
    expect(validationError).toBeDefined();
    expect(validationError.errors.assignedTo).toBeDefined();
    expect(validationError.errors.status).toBeDefined();
    expect(validationError.errors.priority).toBeDefined();
  });

  it('applies default status and priority when omitted', () => {
    const task = new Task({ assignedTo: 'User 2' });
    const validationError = task.validateSync();
    expect(validationError).toBeUndefined();
    expect(task.status).toBe('Not Started');
    expect(task.priority).toBe('Normal');
    expect(task.description).toBe('');
  });
});

describe('Task Management REST API (Express + Supertest)', () => {
  describe('GET /api/health', () => {
    it('returns 200 ok when database connection is active', async () => {
      const res = await request(app).get('/api/health');
      expect(res.statusCode).toBe(200);
      expect(res.body).toEqual({
        success: true,
        status: 'ok',
        database: 'connected',
      });
    });

    it('returns 503 degraded when database connection is down', async () => {
      dbConnectedSpy.mockReturnValue(false);
      const res = await request(app).get('/api/health');
      expect(res.statusCode).toBe(503);
      expect(res.body).toEqual({
        success: false,
        status: 'degraded',
        database: 'disconnected',
      });
    });
  });

  describe('Database readiness guard', () => {
    it('returns 503 on /api/tasks when MongoDB is disconnected', async () => {
      dbConnectedSpy.mockReturnValue(false);
      const res = await request(app).get('/api/tasks');
      expect(res.statusCode).toBe(503);
      expect(res.body.success).toBe(false);
    });
  });

  describe('POST /api/tasks', () => {
    it('creates a new task with valid fields and returns 201', async () => {
      const createdId = new mongoose.Types.ObjectId().toString();
      const createSpy = jest.spyOn(Task, 'create').mockResolvedValue({
        _id: createdId,
        assignedTo: 'User 1',
        status: 'Not Started',
        dueDate: new Date('2026-12-20T00:00:00.000Z'),
        priority: 'High',
        description: 'Prepare assessment',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      });

      const res = await request(app).post('/api/tasks').send({
        assignedTo: '  User 1  ',
        status: 'Not Started',
        dueDate: '2026-12-20',
        priority: 'High',
        description: '  Prepare assessment  ',
      });

      expect(res.statusCode).toBe(201);
      expect(res.body.success).toBe(true);
      expect(res.body.data._id).toBe(createdId);
      expect(createSpy).toHaveBeenCalledWith({
        assignedTo: 'User 1',
        status: 'Not Started',
        dueDate: new Date('2026-12-20'),
        priority: 'High',
        description: 'Prepare assessment',
      });
    });

    it('creates a task when optional dueDate and description are omitted', async () => {
      const createSpy = jest.spyOn(Task, 'create').mockResolvedValue({
        _id: new mongoose.Types.ObjectId().toString(),
        assignedTo: 'User 2',
        status: 'In Progress',
        dueDate: null,
        priority: 'Normal',
        description: '',
      });

      const res = await request(app).post('/api/tasks').send({
        assignedTo: 'User 2',
        status: 'In Progress',
        priority: 'Normal',
      });

      expect(res.statusCode).toBe(201);
      expect(createSpy).toHaveBeenCalledWith({
        assignedTo: 'User 2',
        status: 'In Progress',
        dueDate: null,
        priority: 'Normal',
        description: '',
      });
    });

    it('rejects missing or invalid required fields with 400 validation errors', async () => {
      const res = await request(app).post('/api/tasks').send({
        assignedTo: '   ',
        status: 'InvalidStatus',
        priority: 'Urgent',
      });

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.errors).toEqual({
        assignedTo: 'Assigned To is required',
        status: 'Status must be one of: Not Started, In Progress, Completed',
        priority: 'Priority must be one of: Low, Normal, High',
      });
    });

    it('rejects an invalid dueDate with 400', async () => {
      const res = await request(app).post('/api/tasks').send({
        assignedTo: 'User 1',
        status: 'Not Started',
        priority: 'Normal',
        dueDate: 'not-a-real-date',
      });

      expect(res.statusCode).toBe(400);
      expect(res.body.errors.dueDate).toBe('Due Date must be a valid date');
    });

    it('returns 400 on malformed JSON request body', async () => {
      const res = await request(app)
        .post('/api/tasks')
        .set('Content-Type', 'application/json')
        .send('{"assignedTo": "User 1",');

      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Malformed JSON request body');
    });
  });

  describe('GET /api/tasks', () => {
    it('returns an empty list when no tasks exist', async () => {
      mockTaskFindChain([]);

      const res = await request(app).get('/api/tasks');
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.data).toEqual([]);
      expect(res.body.pagination.total).toBe(0);
    });

    it('retrieves all tasks and builds escaped case-insensitive search filters', async () => {
      const sampleTasks = [
        {
          _id: new mongoose.Types.ObjectId().toString(),
          assignedTo: 'User 2',
          status: 'In Progress',
          priority: 'High',
          description: 'Review API security (critical)',
        },
      ];
      const { findSpy } = mockTaskFindChain(sampleTasks);

      const res = await request(app).get('/api/tasks?search=(critical)');
      expect(res.statusCode).toBe(200);
      expect(res.body.data).toHaveLength(1);
      expect(findSpy).toHaveBeenCalledTimes(1);

      const filterArg = findSpy.mock.calls[0][0];
      expect(filterArg.$or).toHaveLength(4);
      expect(filterArg.$or[0].assignedTo).toBeInstanceOf(RegExp);
      expect(filterArg.$or[0].assignedTo.test('(critical)')).toBe(true);
    });

    it('supports pagination parameters page and limit', async () => {
      const pagedTasks = [
        { _id: '1', assignedTo: 'User 3', status: 'Not Started', priority: 'Normal' },
        { _id: '2', assignedTo: 'User 4', status: 'Completed', priority: 'Low' },
      ];
      const { skipMock, limitMock } = mockTaskFindChain(pagedTasks, [
        { _id: 'Not Started', count: 2 },
        { _id: 'In Progress', count: 1 },
        { _id: 'Completed', count: 2 },
      ]);
      jest.spyOn(Task, 'countDocuments').mockResolvedValue(5);

      const res = await request(app).get('/api/tasks?page=2&limit=2');
      expect(res.statusCode).toBe(200);
      expect(skipMock).toHaveBeenCalledWith(2);
      expect(limitMock).toHaveBeenCalledWith(2);
      expect(res.body.summary).toEqual({
        total: 5,
        notStarted: 2,
        inProgress: 1,
        completed: 2,
      });
      expect(res.body.pagination).toEqual({
        total: 5,
        page: 2,
        limit: 2,
        totalPages: 3,
      });
    });

    it('supports status/priority filters and whitelisted sorting parameters', async () => {
      const { findSpy, sortMock } = mockTaskFindChain([]);

      const res = await request(app).get(
        '/api/tasks?status=In%20Progress&priority=High&sortBy=dueDate&sortOrder=asc'
      );

      expect(res.statusCode).toBe(200);
      expect(findSpy).toHaveBeenCalledWith({
        status: 'In Progress',
        priority: 'High',
      });
      expect(sortMock).toHaveBeenCalledWith({ dueDate: 1, _id: -1 });
    });
  });

  describe('GET /api/tasks/:id', () => {
    it('retrieves one task by valid ObjectId', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      jest.spyOn(Task, 'findById').mockReturnValue({
        lean: jest.fn().mockResolvedValue({
          _id: id,
          assignedTo: 'User 4',
          status: 'In Progress',
          priority: 'Normal',
          description: 'Single fetch',
        }),
      });

      const res = await request(app).get(`/api/tasks/${id}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.data.assignedTo).toBe('User 4');
    });

    it('returns 400 for an invalid ObjectId', async () => {
      const res = await request(app).get('/api/tasks/invalid-id-123');
      expect(res.statusCode).toBe(400);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('Invalid task ID format');
    });

    it('returns 404 when task ID does not exist', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();
      jest.spyOn(Task, 'findById').mockReturnValue({
        lean: jest.fn().mockResolvedValue(null),
      });

      const res = await request(app).get(`/api/tasks/${nonExistentId}`);
      expect(res.statusCode).toBe(404);
      expect(res.body.message).toBe('Task not found');
    });
  });

  describe('PUT /api/tasks/:id', () => {
    it('updates an existing task and returns updated document', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      const updatedDoc = {
        _id: id,
        assignedTo: 'User 1 Updated',
        status: 'Completed',
        dueDate: new Date('2026-12-25'),
        priority: 'High',
        description: 'Updated description',
      };
      const updateSpy = jest.spyOn(Task, 'findByIdAndUpdate').mockResolvedValue(updatedDoc);

      const res = await request(app).put(`/api/tasks/${id}`).send({
        assignedTo: 'User 1 Updated',
        status: 'Completed',
        dueDate: '2026-12-25',
        priority: 'High',
        description: 'Updated description',
      });

      expect(res.statusCode).toBe(200);
      expect(res.body.data.assignedTo).toBe('User 1 Updated');
      expect(updateSpy).toHaveBeenCalledWith(
        id,
        expect.objectContaining({
          assignedTo: 'User 1 Updated',
          status: 'Completed',
          priority: 'High',
        }),
        { new: true, runValidators: true }
      );
    });

    it('returns 400 for invalid ID on update', async () => {
      const res = await request(app).put('/api/tasks/bad-id').send({
        assignedTo: 'User 1',
        status: 'Completed',
        priority: 'Low',
      });

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Invalid task ID format');
    });

    it('returns 400 for invalid update payload', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      const res = await request(app).put(`/api/tasks/${id}`).send({
        assignedTo: '',
        status: 'Unknown',
        priority: 'Normal',
      });

      expect(res.statusCode).toBe(400);
      expect(res.body.errors.assignedTo).toBeDefined();
      expect(res.body.errors.status).toBeDefined();
    });

    it('returns 404 when updating a non-existent task', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();
      jest.spyOn(Task, 'findByIdAndUpdate').mockResolvedValue(null);

      const res = await request(app).put(`/api/tasks/${nonExistentId}`).send({
        assignedTo: 'User 1',
        status: 'Completed',
        priority: 'Normal',
      });

      expect(res.statusCode).toBe(404);
      expect(res.body.message).toBe('Task not found');
    });
  });

  describe('DELETE /api/tasks/:id', () => {
    it('deletes an existing task and returns 200', async () => {
      const id = new mongoose.Types.ObjectId().toString();
      jest.spyOn(Task, 'findByIdAndDelete').mockResolvedValue({
        _id: id,
        assignedTo: 'User 3',
        status: 'Not Started',
        priority: 'Low',
      });

      const res = await request(app).delete(`/api/tasks/${id}`);
      expect(res.statusCode).toBe(200);
      expect(res.body.success).toBe(true);
      expect(res.body.message).toBe('Task deleted successfully');
    });

    it('returns 400 for invalid ID on delete', async () => {
      const res = await request(app).delete('/api/tasks/12345');
      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe('Invalid task ID format');
    });

    it('returns 404 when deleting a non-existent task', async () => {
      const nonExistentId = new mongoose.Types.ObjectId().toString();
      jest.spyOn(Task, 'findByIdAndDelete').mockResolvedValue(null);

      const res = await request(app).delete(`/api/tasks/${nonExistentId}`);
      expect(res.statusCode).toBe(404);
      expect(res.body.message).toBe('Task not found');
    });
  });

  describe('Error handling', () => {
    it('returns 404 for unknown API routes', async () => {
      const res = await request(app).get('/api/unknown');
      expect(res.statusCode).toBe(404);
      expect(res.body.success).toBe(false);
    });

    it('hides internal error details when NODE_ENV is production', async () => {
      const prevEnv = process.env.NODE_ENV;
      process.env.NODE_ENV = 'production';
      jest.spyOn(Task, 'find').mockImplementation(() => {
        throw new Error('Sensitive internal DB trace');
      });

      const res = await request(app).get('/api/tasks');
      process.env.NODE_ENV = prevEnv;

      expect(res.statusCode).toBe(500);
      expect(res.body.success).toBe(false);
      expect(res.body.message).toBe('An unexpected internal server error occurred');
    });
  });
});
