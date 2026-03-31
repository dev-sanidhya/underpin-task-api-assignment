const request = require('supertest');
const app = require('../src/app');
const taskService = require('../src/services/taskService');

describe('tasks routes', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('GET /', () => {
    test('returns API metadata', async () => {
      const response = await request(app).get('/');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        name: 'Task API',
        status: 'ok',
        endpoints: ['/tasks', '/tasks/stats', '/tasks/:id/complete', '/tasks/:id/assign'],
      });
    });
  });

  describe('GET /tasks', () => {
    test('returns all tasks', async () => {
      const first = taskService.create({ title: 'First task' });
      const second = taskService.create({ title: 'Second task' });

      const response = await request(app).get('/tasks');

      expect(response.status).toBe(200);
      expect(response.body).toEqual([first, second]);
    });

    test('filters tasks by status', async () => {
      const todoTask = taskService.create({ title: 'Todo item', status: 'todo' });
      taskService.create({ title: 'Working item', status: 'in_progress' });

      const response = await request(app).get('/tasks').query({ status: 'todo' });

      expect(response.status).toBe(200);
      expect(response.body).toEqual([todoTask]);
    });

    test('returns paginated results', async () => {
      const first = taskService.create({ title: 'First task' });
      const second = taskService.create({ title: 'Second task' });
      taskService.create({ title: 'Third task' });

      const response = await request(app).get('/tasks').query({ page: 1, limit: 2 });

      expect(response.status).toBe(200);
      expect(response.body).toEqual([first, second]);
    });
  });

  describe('GET /tasks/stats', () => {
    test('returns counts by status and overdue count', async () => {
      const pastDate = new Date(Date.now() - 60_000).toISOString();

      taskService.create({ title: 'Todo overdue', status: 'todo', dueDate: pastDate });
      taskService.create({ title: 'Done item', status: 'done', dueDate: pastDate });

      const response = await request(app).get('/tasks/stats');

      expect(response.status).toBe(200);
      expect(response.body).toEqual({
        todo: 1,
        in_progress: 0,
        done: 1,
        overdue: 1,
      });
    });
  });

  describe('POST /tasks', () => {
    test('creates a task', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({ title: 'Create API test', priority: 'high' });

      expect(response.status).toBe(201);
      expect(response.body).toMatchObject({
        title: 'Create API test',
        priority: 'high',
        status: 'todo',
        assignee: null,
      });
    });

    test('rejects an empty title', async () => {
      const response = await request(app).post('/tasks').send({ title: '   ' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'title is required and must be a non-empty string',
      });
    });

    test('rejects an invalid priority', async () => {
      const response = await request(app)
        .post('/tasks')
        .send({ title: 'Bad priority', priority: 'urgent' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'priority must be one of: low, medium, high',
      });
    });
  });

  describe('PUT /tasks/:id', () => {
    test('updates an existing task', async () => {
      const task = taskService.create({ title: 'Old title' });

      const response = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ title: 'New title', status: 'in_progress' });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: task.id,
        title: 'New title',
        status: 'in_progress',
      });
    });

    test('returns 404 for a missing task', async () => {
      const response = await request(app).put('/tasks/missing-id').send({ title: 'No task' });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Task not found' });
    });

    test('rejects an invalid status', async () => {
      const task = taskService.create({ title: 'Task' });

      const response = await request(app)
        .put(`/tasks/${task.id}`)
        .send({ status: 'blocked' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'status must be one of: todo, in_progress, done',
      });
    });
  });

  describe('DELETE /tasks/:id', () => {
    test('deletes an existing task', async () => {
      const task = taskService.create({ title: 'Delete me' });

      const response = await request(app).delete(`/tasks/${task.id}`);

      expect(response.status).toBe(204);
      expect(taskService.findById(task.id)).toBeUndefined();
    });

    test('returns 404 for a missing task', async () => {
      const response = await request(app).delete('/tasks/missing-id');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Task not found' });
    });
  });

  describe('PATCH /tasks/:id/complete', () => {
    test('marks a task as complete', async () => {
      const task = taskService.create({ title: 'Complete me', priority: 'high' });

      const response = await request(app).patch(`/tasks/${task.id}/complete`);

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: task.id,
        status: 'done',
        priority: 'high',
      });
      expect(response.body.completedAt).toEqual(expect.any(String));
    });

    test('returns 404 for a missing task', async () => {
      const response = await request(app).patch('/tasks/missing-id/complete');

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Task not found' });
    });
  });

  describe('PATCH /tasks/:id/assign', () => {
    test('assigns a task to a user', async () => {
      const task = taskService.create({ title: 'Assign me' });

      const response = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: 'Taroo' });

      expect(response.status).toBe(200);
      expect(response.body).toMatchObject({
        id: task.id,
        assignee: 'Taroo',
      });
    });

    test('rejects an empty assignee', async () => {
      const task = taskService.create({ title: 'Assign me' });

      const response = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: '   ' });

      expect(response.status).toBe(400);
      expect(response.body).toEqual({
        error: 'assignee is required and must be a non-empty string',
      });
    });

    test('returns 404 for a missing task', async () => {
      const response = await request(app)
        .patch('/tasks/missing-id/assign')
        .send({ assignee: 'Taroo' });

      expect(response.status).toBe(404);
      expect(response.body).toEqual({ error: 'Task not found' });
    });

    test('allows reassigning a task', async () => {
      const task = taskService.create({ title: 'Assign me' });
      taskService.assignTask(task.id, 'Rohit');

      const response = await request(app)
        .patch(`/tasks/${task.id}/assign`)
        .send({ assignee: 'Taroo' });

      expect(response.status).toBe(200);
      expect(response.body.assignee).toBe('Taroo');
    });
  });
});
