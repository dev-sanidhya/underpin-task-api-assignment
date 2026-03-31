# Submission Notes

## Feature design

- Added `PATCH /tasks/:id/assign`.
- Validation rule: `assignee` must be a non-empty string after trimming whitespace.
- Reassignment is allowed. I chose this because the endpoint is named `assign`, not `claim`, and allowing reassignment keeps the API usable without introducing a second endpoint just to correct ownership.
- New tasks now include `assignee: null` so the shape is consistent before and after assignment.

## What I would test next

- Query parameter validation for negative or non-numeric `page` and `limit`.
- Behavior when `PUT /tasks/:id` updates `status` to `done` without a matching `completedAt`.
- Whether the API should reject unknown fields on create/update instead of silently storing them.

## What surprised me

- The public README describes a different task status vocabulary in one section than the actual source code uses.
- A few bugs were in core business logic rather than the route layer, which made unit tests especially valuable before touching the API.

## Questions before production

- Should `PUT` behave as a full replacement or as the current partial merge?
- Should assigning a task record assignment history, or is only the latest assignee needed?
- Should pagination and filters return metadata like total count and current page?
