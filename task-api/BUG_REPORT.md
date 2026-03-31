# Bug Report

## 1. Pagination skips the first page

- Expected behavior: `GET /tasks?page=1&limit=10` should return the first 10 tasks.
- Actual behavior: the handler returns tasks starting from index 10 because the offset is calculated as `page * limit`.
- How I discovered it: route and service pagination tests returned the second slice for page 1.
- Root cause: [`src/services/taskService.js`](./src/services/taskService.js) used zero-based offset logic with a one-based API contract.
- Fix: change the offset to `(page - 1) * limit`.
- Status: fixed.

## 2. Status filtering matches partial values

- Expected behavior: filtering by `status=todo` should only return tasks whose status is exactly `todo`.
- Actual behavior: the service uses `includes`, so any future status containing the filter text would match unintentionally.
- How I discovered it: reading the service while writing status filter tests exposed the substring comparison.
- Root cause: [`src/services/taskService.js`](./src/services/taskService.js) compares status with `t.status.includes(status)` instead of strict equality.
- Fix: compare with `===`.
- Status: fixed.

## 3. Completing a task resets its priority

- Expected behavior: marking a task complete should update completion fields without mutating unrelated data like `priority`.
- Actual behavior: `completeTask` overwrites the task priority to `medium`.
- How I discovered it: a completion test on a high-priority task failed because the returned task no longer had the original priority.
- Root cause: [`src/services/taskService.js`](./src/services/taskService.js) hard-codes `priority: 'medium'` inside `completeTask`.
- Fix: preserve the existing priority and only update `status` and `completedAt`.
- Status: fixed.
