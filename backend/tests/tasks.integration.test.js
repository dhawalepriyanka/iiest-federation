const request = require('supertest');
const mongoose = require('mongoose');
const { MongoMemoryServer } = require('mongodb-memory-server');
const createApp = require('../app');
const { connectDB, disconnectDB } = require('../config/db');
const { Task } = require('../models/Task');

let mongoServer;
let app;

beforeAll(async () => {
  const externalUri = process.env.MONGODB_URI_TEST;
  if (externalUri) {
    await connectDB(externalUri);
  } else {
    mongoServer = await MongoMemoryServer.create();
    await connectDB(mongoServer.getUri());
  }
  app = createApp();
}, 300000);

afterEach(async () => {
  if (mongoose.connection.readyState === 1) {
    await Task.deleteMany({});
  }
});

afterAll(async () => {
  await disconnectDB();
  if (mongoServer) {
    await mongoServer.stop();
  }
});

describe('Task Management API — Live MongoDB Integration', () => {
  it('performs full CRUD persistence, search, and pagination against MongoDB', async () => {
    const createRes = await request(app).post('/api/tasks').send({
      assignedTo: 'User 1',
      status: 'Not Started',
      dueDate: '2026-12-20',
      priority: 'High',
      description: 'MongoDB persistence check',
    });
    expect(createRes.statusCode).toBe(201);
    const taskId = createRes.body.data._id;

    const listRes = await request(app).get('/api/tasks?search=persistence&page=1&limit=20');
    expect(listRes.statusCode).toBe(200);
    expect(listRes.body.data).toHaveLength(1);
    expect(listRes.body.pagination.total).toBe(1);

    const updateRes = await request(app).put(`/api/tasks/${taskId}`).send({
      assignedTo: 'User 1',
      status: 'Completed',
      dueDate: '2026-12-21',
      priority: 'Normal',
      description: 'Updated in MongoDB',
    });
    expect(updateRes.statusCode).toBe(200);
    expect(updateRes.body.data.status).toBe('Completed');

    const deleteRes = await request(app).delete(`/api/tasks/${taskId}`);
    expect(deleteRes.statusCode).toBe(200);

    const getDeletedRes = await request(app).get(`/api/tasks/${taskId}`);
    expect(getDeletedRes.statusCode).toBe(404);
  });
});
