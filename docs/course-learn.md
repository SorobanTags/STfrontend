# Course learning page

`/dashboard/courses/[id]/learn` (`src/app/dashboard/courses/[id]/learn/page.tsx`) contains the
video player, lesson navigation, progress, offline download, and the tabbed course sidebar.

## Sidebar tabs

The sidebar has four tabs, defined in `SIDEBAR_TABS`:

| Tab | Contents |
|---|---|
| Lessons | Modules as expandable accordions with their lessons and completion state |
| Resources | Download links for resources attached to the active lesson |
| Notes | `NotesPanel` scoped to the active course and lesson |
| Q&A | `QnaSection` for the active lesson; remounts when the lesson changes |

The tabs implement the WAI-ARIA tabs pattern:

- The tab list has `role="tablist"` and an accessible label.
- Each tab is a button with `role="tab"`, `aria-selected`, `aria-controls`, and roving
  `tabIndex` (`0` for the selected tab, `-1` for the rest).
- `ArrowRight`/`ArrowDown`, `ArrowLeft`/`ArrowUp`, `Home`, and `End` move focus and selection.
- A single panel has `role="tabpanel"` and `aria-labelledby` pointing at the selected tab.

The Notes, Resources, and Q&A panels show a select-a-lesson message when there is no active
lesson. Module accordion buttons expose `aria-expanded` and `aria-controls`.

## Lesson selection and deep links

- The active lesson is reflected in the URL as `?lesson=<lessonId>. Clicking a lesson or moving
  to the next lesson uses `router.replace(..., { scroll: false })`.
- On first load, the page selects the lesson named in `?lesson=` if it exists, otherwise the
  first incomplete lesson, otherwise the first lesson. The module containing the selected lesson
  is expanded.
- Changing `?lesson=` later (for example with browser back/forward) updates the active lesson
  and expands its module without reloading the course and enrollment.
- The initial course/enrollment fetch depends only on the course id, so lesson navigation does
  not refetch data.

## Progress

Course progress is rendered as a `role="progressbar"` with `aria-label`, `aria-valuemin`,
`aria-valuemax`, `aria-valuenow`, and `aria-valuetext` (`"<percent>% complete"`). The active
lesson button in the Lessons tab has `aria-current="true"`.

## Offline copy

When a course is downloaded, the learn page saves the latest course and enrollment snapshot
while online. If loading fails while offline and a downloaded snapshot exists, the page renders
from that snapshot and allows removing the offline copy. In-progress lesson selection still
works from the snapshot.

## Tests

`src/app/dashboard/courses/[id]/learn/__tests__/page.test.tsx` covers the tab semantics and
keyboard navigation, saving notes, active-lesson resources, posting a Q&A question, progress
ARIA values, URL-based lesson navigation, and module expansion for a `?lesson=` deep link.
