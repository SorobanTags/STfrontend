# Issue #251 — Learning path / curriculum builder for instructors

## What was added

- **Page:** `/dashboard/instructor/learning-paths` — instructors pick from their own
  courses, order them with up/down controls, name the path, and save. Existing paths
  are listed with a delete action. A "Learning Paths" entry was added to the instructor sidebar.
- **Types:** `LearningPath` in `src/types/index.ts` (`courseIds` is the ordered sequence).
- **API:** `learningPathsApi` in `src/lib/api/services.ts` (`list`, `create`, `update`, `remove`).
  It calls `/users/me/learning-paths` and falls back to `localStorage`
  (`sorobanlard_learning_paths`) when the request fails, matching `announcementsApi`.
  The backend endpoints are not implemented yet.
- **Helpers:** `src/components/instructor/learning-path-utils.ts` — pure functions for
  toggling a course in the sequence, moving a course, and validating the form.
- **Tests:** `src/components/instructor/__tests__/learning-path-utils.test.ts`.

## Validation rules

- Title is required and at most 120 characters.
- A path must contain at least one course.
- The description is optional.

## Backend contract (to implement)

| Method | Path                                  | Body / response                                  |
|--------|---------------------------------------|--------------------------------------------------|
| GET    | `/users/me/learning-paths`            | `{ data: LearningPath[] }`                       |
| POST   | `/users/me/learning-paths`            | `{ title, description, courseIds }` → `LearningPath` |
| PATCH  | `/users/me/learning-paths/:id`        | partial `{ title, description, courseIds }`      |
| DELETE | `/users/me/learning-paths/:id`        | —                                                |
