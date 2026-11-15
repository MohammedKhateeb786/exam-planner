# FOE Exam Planner — Claude Context

## What This App Does

Exam scheduling and seat assignment tool for the Faculty of Engineering at Emirates Aviation University. Manages exams, imports students, auto-assigns seats across one or more venues, schedules invigilators, and generates printable attendance sheets and seating plans. Includes a Presentation Schedule module for manually tracking project presentation slots with per-instructor conflict detection.

Live at: https://eaus310.github.io/Exam_Planner/

## Tech Stack

- **Frontend**: Vanilla HTML5 / CSS3 / JavaScript (ES6+) — no framework, no build step
- **Storage**: `localStorage` (working copy). When opened from the local server (`localhost`), `frontend/data/exams.json` is the source of truth: loaded on every page open and auto-saved on every change via `PUT /api/exams` (loopback-only; unsaved changes are flagged in `eau_exam_planner_unsaved` and retried). Elsewhere, optional File System Access API sync
- **Hosting**: Railway (or similar) — Express serves the `frontend/` folder; GitHub Pages not used
- **Print**: CSS `@media print` / `@page` rules (A3 landscape for schedule)
- **Backend** (`server.js`): Express + Node.js server — present in the repo but not used by the deployed app; kept for local development or future API use

## Key Files

| File | Purpose |
|---|---|
| `index.html` / `js/components/main.js` | Exam list + add/edit/delete exam form |
| `students.html` / `js/components/students.js` | Student import, seat assignment, seat editing, optimise seating |
| `schedule.html` / `js/components/schedule.js` | Program-grouped schedule view, filters, A3 print |
| `schedule-invigilators.html` / `js/components/schedule-invigilators.js` | Invigilator assignment per exam |
| `shared-modules.html` / `js/components/shared-modules.js` | Modules spanning multiple exams |
| `shared-venues.html` / `js/components/shared-venues.js` | Venue tracking, conflict detection, import |
| `presentation-schedule.html` / `js/components/presentation-schedule.js` | Manual presentation slot entry, instructor dashboard, timing conflict detection |
| `presentation-schedule-view.html` / `js/components/presentation-schedule-view.js` | Read-only date-grouped presentation view; A3 landscape PDF output |
| `student-data.html` / `js/components/student-data.js` | Student ID lookup — shows all exam entries and seat allocations for a given student |
| `venue-details.html` / `js/components/venue-details.js` | Per-venue seat map view with occupancy details |
| `venue-map.html` / `js/components/venue-map.js` | "Shared Venue Map" — schedule by (date, time, venue) with a colour-coded seat map per slot; "All venues / Shared only" switch (default All, remembered in `eau_venue_map_scope`) |
| `attendance-print.html` | Printable attendance sheet (signature column, sorted by seat) |
| `seating-print.html` | Printable seating plan (grouped by venue) |
| `js/components/download-all-sheets.js` | "Download All Sheets" on the exam list — ZIP of all attendance sheets + seating plans (Attendance Sheets / Seating Plans → DD-Mon-YYYY → "Code - Name.pdf") via `/api/pdf/batch`; needs the Express server |
| `js/components/optimise-all.js` | "Optimise All Seating" on the exam list — calls `optimizeAllSeating()` (storage.js), which runs the per-module optimiser for every (module, date, time) group chronologically and saves once; ignores list filters |
| `js/services/sidebar-toggle.js` | ☰ button — sidebar hidden by default, slides in over the page |
| `js/services/storage.js` | Data layer — all localStorage reads/writes and file sync logic |
| `js/services/theme.js` | Theme toggle utility (dark/light mode) |
| `js/components/confetti-handler.js` | Confetti celebration effect on key actions |
| `data/exams.json` | Seed data loaded on first visit if localStorage is empty |
| `data/classrooms.json` | Venue/room definitions |
| `css/style.css` | Screen styles |
| `css/sidebar.css` | Sidebar styles |
| `css/print.css` | Print-specific styles |

## Data Model

All data lives in `localStorage`. Key entries:
- `eau_exam_planner_v1` — array of exam objects (id, moduleCode, moduleName, examName, semester, date, startTime, endTime, instructorName, invigilatorName, venueIds, venueId, programs, students, invigilators, createdAt)
- `eau_presentations_v1` — array of presentation objects (id, date, day, moduleCode, groupNumber, instructor, timing, juryNames)
- Each student has: `studentId`, `studentName`, `seatAssigned` (e.g. `"B4"`), `venueId`
- `programs` is an array of program codes (e.g. `["BSAE","EDAE"]`); legacy data may use the singular `program` string — all read paths handle both
- Venues defined in `js/services/storage.js` → `getClassrooms()` — supports uniform and irregular column layouts
- Rooms G19–G26 use full columns A–E but alternate-column stride is suppressed via `_NO_ALTERNATE_VENUES` set in storage.js
- Presentations CRUD: `getPresentations()`, `createPresentation()`, `updatePresentation()`, `deletePresentation()` in `js/services/storage.js`
- **Attendance-warning exemptions** (management list): `_WARNING_EXEMPTIONS` in storage.js — scope `foundation` (no warning in FDN1010 Foundation Math / FDN1020 Foundation Physics only) or `all` (no warning in any module). Enforced in `getExams()` (existing flags stripped) and `toggleAttendanceWarning()`; Students page shows a "Warning exempt" pill and disables Mark Warning

## Seat Assignment Logic

- Seats generated in **column-major order**: A1, A2, … A[n], B1, B2, …
- Students sorted **alphabetically by last name** before assignment
- When exams share a venue + date, already-taken seats are skipped automatically
- **Multi-venue distribution**: students are distributed evenly across venues (first `n % v` venues get one extra student)
- Co-exam matching requires same date **and** same start/end time (not just same date)
- **Optimise Seating**: seats are first picked spread evenly over the room (`spreadSeats`: per-column share by free seats, rows evenly spaced) so small groups aren't packed to one side. A single module uses alternate columns (unless venue is in `_NO_ALTERNATE_VENUES`); when multiple modules share a normal venue, the spread seats are filled column by column with the rule "never beside (same row, neighbouring column) the same module", counting locked seats of overlapping exams; leftovers spill to any free seat. Candidate layouts are compared and the one with fewest side-by-side pairs wins (ties go to the earlier one): for multiple modules — column split (`planColumnSplit`: each module wholly on even or odd columns, best-fitting split, each side spread over its columns), then spread + neighbour rule, then packed + neighbour rule; for a single module next to an overlapping exam — alternate columns, then the neighbour-rule layouts
- Same-code exams are optimised together only if they share a venue (`_moduleGroup`) — separate sections in different rooms stay separate
- After every optimise, `_findSideBySide()` reports same-module side-by-side pairs (`sideBySide` in the result; shown on the Students page and in the Optimise All toast)

## Claude Workflow Rules (ALWAYS follow these)

1. **TODO list**: When given a set of tasks to implement, ALWAYS create a numbered TODO list in chat before starting. Show it immediately. Mark each item with `[ ]` pending, `[x]` done as you complete them. Update the list in chat as tasks are completed.
2. **No code previews in chat**: NEVER show code diffs, code blocks, or code change previews in chat responses. Make changes silently using tools. Only report what was done in plain text (e.g. "Added X to file Y").
3. **No tool narration**: NEVER mention or describe tool operations in chat responses. Do not say things like "Reading file...", "Writing to...", "I'll use the Edit tool to...", etc. Just make the changes silently and report the outcome only.

## Development Notes

- No npm build required for the frontend — open `index.html` directly or push to GitHub Pages
- To run the Express backend locally: `npm start` (port 3000)
- Chrome/Edge required for File System Access API (file sync feature)
- `frontend/data/exams.json` is the canonical data export; update it and push to seed a fresh browser
- Hosted on Railway (or similar); GitHub Pages is not used — the `frontend/` folder name has no GitHub Pages constraints
