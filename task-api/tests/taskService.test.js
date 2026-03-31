const taskService = require('../src/services/taskService');

describe('taskService', () => {
  beforeEach(() => {
    taskService._reset();
  });

  describe('create and read operations', () => {
    test('creates a task with defaults and generated metadata', () => {
      const task = taskService.create({ title: 'Write tests' });

      expect(task).toMatchObject({
        title: 'Write tests',
        description: '',
        status: 'todo',
        priority: 'medium',
        dueDate: null,
        completedAt: null,
        assignee: null,
      });
      expect(task.id).toEqual(expect.any(String));
      expect(task.createdAt).toEqual(expect.any(String));
      expect(taskService.getAll()).toHaveLength(1);
    });

    test('finds a task by id', () => {
      const task = taskService.create({ title: 'Find me' });

      expect(taskService.findById(task.id)).toEqual(task);
    });

    test('filters tasks by exact status', () => {
      const todoTask = taskService.create({ title: 'Todo item', status: 'todo' });
      taskService.create({ title: 'In progress item', status: 'in_progress' });

      expect(taskService.getByStatus('todo')).toEqual([todoTask]);
    });

    test('returns the first page from pagination with one-based page numbers', () => {
      const first = taskService.create({ title: 'First' });
      const second = taskService.create({ title: 'Second' });
      taskService.create({ title: 'Third' });

      expect(taskService.getPaginated(1, 2)).toEqual([first, second]);
    });

    test('returns stats including overdue tasks', () => {
      const pastDate = new Date(Date.now() - 60_000).toISOString();
      const futureDate = new Date(Date.now() + 60_000).toISOString();

      taskService.create({ title: 'Todo overdue', status: 'todo', dueDate: pastDate });
      taskService.create({ title: 'Working', status: 'in_progress', dueDate: futureDate });
      taskService.create({ title: 'Done overdue', status: 'done', dueDate: pastDate });

      expect(taskService.getStats()).toEqual({
        todo: 1,
        in_progress: 1,
        done: 1,
        overdue: 1,
      });
    });
  });

  describe('update and delete operations', () => {
    test('updates an existing task', () => {
      const task = taskService.create({ title: 'Old title', priority: 'low' });

      const updated = taskService.update(task.id, { title: 'New title', priority: 'high' });

      expect(updated).toMatchObject({
        id: task.id,
        title: 'New title',
        priority: 'high',
      });
    });

    test('returns null when updating a missing task', () => {
      expect(taskService.update('missing-id', { title: 'Nope' })).toBeNull();
    });

    test('removes an existing task', () => {
      const task = taskService.create({ title: 'Delete me' });

      expect(taskService.remove(task.id)).toBe(true);
      expect(taskService.findById(task.id)).toBeUndefined();
    });

    test('returns false when removing a missing task', () => {
      expect(taskService.remove('missing-id')).toBe(false);
    });
  });

  describe('completion and assignment', () => {
    test('marks a task as complete without changing its priority', () => {
      const task = taskService.create({ title: 'Ship feature', priority: 'high' });

      const completed = taskService.completeTask(task.id);

      expect(completed).toMatchObject({
        id: task.id,
        status: 'done',
        priority: 'high',
      });
      expect(completed.completedAt).toEqual(expect.any(String));
    });

    test('returns null when completing a missing task', () => {
      expect(taskService.completeTask('missing-id')).toBeNull();
    });

    test('assigns a task to a user', () => {
      const task = taskService.create({ title: 'Assign me' });

      const assigned = taskService.assignTask(task.id, 'Rohit');

      expect(assigned).toMatchObject({
        id: task.id,
        assignee: 'Rohit',
      });
    });

    test('supports reassigning a task', () => {
      const task = taskService.create({ title: 'Reassign me' });
      taskService.assignTask(task.id, 'Rohit');

      const reassigned = taskService.assignTask(task.id, 'Taroo');

      expect(reassigned.assignee).toBe('Taroo');
    });

    test('returns null when assigning a missing task', () => {
      expect(taskService.assignTask('missing-id', 'Rohit')).toBeNull();
    });
  });
});
