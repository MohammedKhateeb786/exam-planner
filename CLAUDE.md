# FOE Exam Planner — Claude Context

## What This App Does

Exam scheduling and seat assignment tool for the Faculty of Engineering at Emirates Aviation University. Manages exams, imports students, auto-assigns seats across one or more venues, schedules invigilators, and generates printable attendance sheets and seating plans. Includes a Presentation Schedule module for manually tracking project presentation slots with per-instructor conflict detection.

Live at: https://mohammedkhateeb786.github.io/exam-planner/ (GitHub Pages; repo `MohammedKhateeb786/exam-planner`). The site holds no data: the user opens their own `exams.json` (kept on OneDrive), e.g. on the iPad.

## Tech Stack

- **Frontend**: Vanilla HTML5 / CSS3 / JavaScript (ES6+) — no framework, no build step
- **Storage**: `localStorage` (working copy). When opened from the local server (`localhost`), `frontend/data/exams.json` is the source of truth: loaded on every page open and auto-saved on every change via `PUT /api/exams` (loopback-only; unsaved changes are flagged in `eau_exam_planner_unsaved` and retried). Elsewhere (hosted site): Chrome/Edge use File System Access API sync; Safari on iPad (`_MANUAL_SAVE`) opens the file with a file picker ("📂 Open exams.json") and saves with "💾 Save exams.json" (share sheet → Save to Files/OneDrive, else download); unsaved changes are flagged in `eau_exam_planner_dirty`. With no data loaded, every page shows a "No data loaded" notice
- **Data file format**: `exams.json` is `{ "exams": [...], "disciplinary": [{ studentId, studentName }] }` (a bare array of exams is still read). Student data is never pushed: `frontend/data/exams.json` is git-ignored and lives on the PC / OneDrive only. The server refuses `/api/exams` and `/data/exams.json` to anything but localhost
- **Hosting**: GitHub Pages. `.github/workflows/pages.yml` publishes the `frontend/` folder on every push to `main` (it fails if `frontend/data/exams.json` is ever in the repo). Repo Settings → Pages → Source must be "GitHub Actions"
- **Print**: CSS `@media print` / `@page` rules (A3 landscape for schedule)
- **Backend** (`server.js`): Express + Node.js server — not used by the GitHub Pages site; run locally (`npm start`) for auto-save to `frontend/data/exams.json` and for server-side PDFs ("Save as PDF", "Download All Sheets"). On Pages, "Save as PDF" falls back to the browser print dialog and "Download All Sheets" shows a needs-the-server message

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
| `student-data.html` / `js/components/student-data.js` | Student ID lookup — shows all exam entries and seat allocations for a given student. Per-exam actions: **Edit Seat** (room picker from the exam's venues + seat; checks the seat exists and is free at any overlapping time, then calls `updateSeat`; also Clear seat) and **Mark/Clear Warning** (`toggleAttendanceWarning`, vacates the seat). Uses `requireAuth` from auth.js |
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
| `data/exams.json` | Local data file (git-ignored, never deployed): exams + disciplinary list |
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
- Rooms G18–G26 use full columns A–E but alternate-column stride is suppressed via `_NO_ALTERNATE_VENUES` set in storage.js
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
- **Linked parts (same seat in every part)**: MOD exams on the same day with the same base code (`_linkedBase`: MOD7M + MOD7E, MOD9M_GCAA + MOD9M_EASA + MOD9E, MOD10M_GCAA … MOD10E_EASA, and the EASA audit-sheet pairs MOD8 + MOD8M_EASA, MOD16 + MOD16M_EASA, MOD6 + MOD6M_EASA, MOD13_GCAA + MOD13_EASA) that share a venue form a linked group (`_linkedGroup`). Optimising any part runs `_optimizeLinkedIn`, which seats the union of students once: each student gets one venue + seat used in every part they sit (resit students who sit only some parts included), limited to rooms that all their parts use. When rooms are full, two students whose parts never overlap in time may share a seat. Other exams treat linked parts as locked seats. `updateSeat` applies a manual seat change to all of the student's parts; `removeStudent` does not re-seat linked parts; `saveStudents` re-seats the whole group
- **Attendance-warning students get no seat**: `toggleAttendanceWarning` vacates the seat as soon as a student is marked. Every seating path skips warned students (`_isWarned`): `_assignSeatsMultiVenue`, `_optimizeSeatingIn` (the module itself and the other modules in the room), `_optimizeLinkedIn`, and the disciplinary pin. Their seat therefore goes to someone else at the next optimise. They keep a `venueId` (`_warnedVenue`: their old room if it is still an exam venue, else the first one), so they stay on that room's attendance sheet as "Failed Due To Attendance", listed after the seated students. The seating plan leaves them out. `updateSeat` refuses to seat a warned student. Clearing a warning leaves the student without a seat until the next Optimise Seating. They don't count as "without a seat" in Optimise All
- **Disciplinary students (fixed seat C1)**: students on the disciplinary list (`Disciplinary_list.xlsx` → `"disciplinary"` in exams.json, kept in localStorage `eau_disciplinary_v1`, checked with `isDisciplinaryStudent()`) always sit in C1. `_pinDisciplinaryIn` runs after every seating path: `optimizeSeating`, linked parts, `saveStudents`, `removeStudent`, plus a final pass in `optimizeAllSeating`. Whoever held C1 swaps seats with the student. Several in one exam are spread over its rooms, one C1 each, and room counts stay unchanged. When there are more of them than rooms, the extras get another row-1 seat in priority order E1, then other row-1 seats, then A1 last; never beside another disciplinary student (reported as `disciplinary` notes). Linked parts keep the same seat. `_repairSideBySide` then swaps other students to undo any side-by-side pair the pin caused. On-screen marker only: a 🔒 pill on the Students and Student Data pages, and a red seat outline plus tooltip on the Venue Map. Never shown on the attendance sheet or seating plan. Manual seat edits are still allowed; the next optimise puts the student back on C1. To change the list, edit the `"disciplinary"` array in exams.json and reload. It is personal data, so it must never go back into the code
- **Row-1 exception (17 Dec only, non-ABAME exams)**: on dates in `_ROW1_RULE_DATES` (storage.js, currently `2026-12-17`), a disciplinary student in an exam whose programs are not exactly `ABAME` does not go to C1/E1. Instead they sit in **row 1 of a column their own module (batch) occupies** in their room, any column: the column with the most classmates first, then the nearest one (`_rowOneRule` / `pinRowOne` in `_pinDisciplinaryIn`). Never on or beside another disciplinary student; if no batch column has a free row-1 seat, any free row-1 seat in the room (reported as a note). ABAME (MOD) exams on that day keep the C1 rule

## Invigilator Assignment Rules (ALWAYS apply when assigning invigilators)

Rules given by the user (exam coordinator). Invigilator data comes from an Excel table supplied by the user. Keep adding rules here as they are stated.

1. **Ratio (non-ABAME exams)**: 1 invigilator per 20 students, ±10% tolerance (one invigilator may cover 18–22 students). Counted per venue.
2. **ABAME-only invigilators**: some instructors are approved to invigilate only exams whose program is ABAME. Never assign them to other programs' exams.
3. **No own-venue invigilation**: an instructor must never invigilate in a venue where an exam they teach is running at that time. This avoids contact between instructor and students, and unplanned questions, during the exam.
4. **Balanced workload (manager review)**: everyone gets **exactly 5 duties**. If the rooms' required counts don't add up to 5 each, add **extra invigilators** to the busiest non-MOD rooms (highest students per invigilator, never a 3-hour EDAE room) until everyone is on 5. Never add extras to MOD rooms (rule 6 is strict). Exceptions are people with availability limits who can't reach 5 (e.g. Mr. Furqan, weekends only).
5. **No morning + afternoon on the same day**: anyone who invigilates a morning exam must not be used for that day's afternoon exam. On weekends, rule 9 overrides this.
6. **ABAME ratio (strict)**: each ABAME classroom holds 15 students, and every 15 students must have exactly one invigilator. The ±10% tolerance does not apply.
7. **Special requests**: the invigilator Excel table has a special-requests column. Read every request and apply it.
8. **Mixed-use invigilators**: some invigilators can cover both ABAME and other programs' exams. When they are needed by both, ABAME gets them first.
9. **Weekend full day (exception to rule 5)**: on weekends (Saturday and Sunday), an invigilator with a morning duty should also be given that day's afternoon duty where possible, so they earn a full day in lieu rather than hours in lieu. All other rules still apply, so the afternoon slot must still meet rules 2, 3 and 8. A weekend morning + afternoon pair counts as **2 duties** towards rule 4.
10. **Duty cap**: **5 duties maximum** (manager review; 6 is no longer allowed). If going over 5 looks unavoidable, don't assign it. List each case for the coordinator. **Approved exception**: Mr. Uzair has 6 (coordinator decision): the resit overflow room G18, 17 Dec 13:40–14:00 MOD10E_GCAA, could not be covered otherwise. **Mr. Nedal** has 6 (coordinator decision): he took Mr. Khalid's 24 Dec G21 MOD14_EASA slot (Khalid unavailable on 24 Dec).

**Late-December replacements (after the schedule was shared)**: Ms. Shirley is unavailable from 22 Dec, so Mr. Khalid covers her 23 Dec G21 MOD5B2 slot. Mr. Khalid is unavailable on 24 Dec, so Mr. Nedal covers MOD14_EASA. The coordinator asked for straight replacements with no swapping and minimal changes. Shirley is now on 4 duties and Khalid on 5.
11. **MOD (AME) modules: AME-approved invigilators only (strict)**: MOD exams are invigilated only by `ABAME` or `ABAME & Other` invigilators, never by the Other pool, not even as a fallback.
    **ABAME invigilators cover MOD exams only**: ABAME-pool invigilators may only invigilate exams whose module code starts with `MOD`. Never use them for `GEN` or `FDN` exams (or any other non-MOD code), even when the exam's program is ABAME. Those exams are staffed from the Other pool (and `ABAME & Other`), but ABAME-program exams still keep the 15-student ratio (rule 6). Exception: an approved special request, such as Mr. Uzair covering his own EDAE exam.
12. **Max 2 hours in one venue**: nobody invigilates in the same venue for more than 2 hours at a stretch (measured from first exam start to last exam end, including gaps). If a room runs longer, split it into time blocks covered by different invigilators. For back-to-back ABAME modules, split at a module boundary (e.g. G21 on 14 Dec: 09:00–10:35 MOD3+MOD4, then 10:40–12:20 MOD5+MOD17). A single exam longer than 2 hours (e.g. the 3-hour EDAE exams, MOD11, MOD13) is split into equal halves. **Exception**: Mr. Ala (40952M, G17) and Mr. Uzair (40955M, Lab 08) invigilate their own 3-hour EDAE exams for the full duration. Do not split those exams.
13. **Keep apart**: Mr. Ala and Ms. Souzan must never be assigned to the same venue at overlapping times. The same applies to **Ms. Souzan and Mr. Hamid** (coordinator decision, 15 Dec 2026). For that reason, on 17 Dec Mr. Tarek, not Mr. Hamid, stays on in G23 from 12:40 to 14:25.
14. **Individual availability (manager review)**:
    - **Mr. Fayyad**: released from all invigilation.
    - **Ms. Renin**: 5 duties, not on the second weekend (19–20 Dec). Weekdays are allowed. She keeps her first-weekend duties (12 Dec PM, 13 Dec AM), which are non-MOD rooms by her request.
    - **Mr. Furqan**: weekends only (he teaches on weekdays). His weekend duties are non-MOD rooms by his request, so he reaches at most 4.
    - **Ms. Pallak**: weekend morning + afternoon only where possible.
15. **Dr. Blessy's (Mathematics) invigilators are fixed**: never change the FOE names given to the Mathematics school. The only exception so far: Mr. Fayyad's slot (17 Dec PM, Exam Hall 1) went to Dr. Essen when Mr. Fayyad was released, and Dr. Blessy should be told.

16. **Two invigilators per room for ABAME MOD exams (standing rule, from future exam periods on)**: every room running an ABAME MOD exam gets **two** invigilators for every block, replacing rule 6's one-per-15 for MOD exams. It was introduced after a rise in cheating cases. Plan for it from the start. Rule 6 still applies to non-MOD ABAME-program exams.
    - Preferred second invigilator: **the previous block's invigilator in the same room staying on**. Back-to-back means the next block starts within 30 minutes.
    - Nobody covers more than **two back-to-back exams in the same room**. Linked parts count as **one exam** (coordinator decision): e.g. MOD7M + MOD7E = MOD7; MOD9M_GCAA + MOD9M_EASA + MOD9E = MOD9; all MOD10 parts = MOD10; MOD16 + MOD16M_EASA = MOD16 (same grouping as `_linkedBase`).
    - If they can't stay on (they teach that module, are booked elsewhere, or it would be a third block), pick a fresh MOD-approved invigilator: someone already on duty that day first, then whoever has the fewest duties.
    - Staying on may run from the morning into the afternoon (rule 5 exception).
    - Rules 3, 11 and 13 still apply.
    - Write second invigilators with their block time, e.g. `Mr. Nedal (G21, 10:30-12:30)`.
    - Check the duty target (rules 4 and 10) with the coordinator for each new exam period, because two per room roughly doubles MOD duties.

    **Fall 2026 crisis exceptions (16–18 Dec, coordinator decision)**:
    - The rule was brought in mid-period, so it applied from 16 Dec. 16–17 Dec were done first; 18 Dec (MOD2, MOD16 + MOD16M_EASA) was added later and needed no rule 5 exceptions. The schedule already shared was kept, and second invigilators were added on top.
    - The 5-duty target and cap were dropped. Totals reached 6–8.
    - Nine fresh picks on 17 Dec got morning and afternoon duties on the same day, which goes against rule 5: Hussam, Khader, Shahid, Renin, Souzan, Hassan and Mark at 09:00, and Mahmoud in G18 at 13:40. The ABAME pool was too small to cover 16 people at 09:00 otherwise.
    - On 17 Dec, Mr. Nedal (G21) and Mr. Rajiv (G22) finish at 11:30 after MOD9, so they stay within two exams (MOD1 + MOD9). Ms. Renin (G21) and Mr. Khader (G22) start MOD10 at 11:40 instead of 12:40 and cover all of MOD10 in their room (11:40–14:00).

**How these rules are applied** (working assumptions, open to correction by the coordinator):
- **Duty**: one time block in one room (AM = start before 12:00, PM = 12:00 or later). A block is the whole room session if it lasts 2 hours or less; otherwise it is cut into blocks under rule 12. Each block counts as 1 duty, and a person normally gets one block per session. As a last resort, to fill a room or reach 5, a person may take a second, later block in the same session in a **different room with no time overlap**, e.g. G21 09:00–10:35 then G26 10:40–11:30. Students who sit linked variants in the same room (e.g. MOD8 + MOD8M_EASA) are counted once.
- **What counts as an ABAME exam**: only exams whose programs list is exactly `ABAME`. Mixed-program exams such as BSAE/AB/BENG/ABAME use the "Other" pool and the 20-student ratio.
- **Invigilator pools** (from the Excel "Programs" column): `ABAME` = ABAME-only, `Other` = non-ABAME only, `ABAME & Other` = both.
- **Name matching for rule 3**: instructor names are matched to invigilator names loosely. Fayyadh = Fayyad, Basel = Bassel, Khaled = Khalid.
- **Backup invigilators** (comment "Backup" in the Excel): allocate them like everyone else. If a slot can't be filled within the pool rules, use backups first to fill it outside their pool (e.g. an ABAME backup on a GEN exam). All other rules (3, 5, 9, 10) still apply.
- **Exams with no students**: skip them and leave `invigilatorName` blank. These are shared modules, and the other school assigns their invigilators. **Exception — support requests**: when the other school asks FOE for invigilators ("FOE" slots in their request), enter their names plus our FOE picks on those exams, tagged by venue. Never blank them on reassignment.
  - Other-school names (e.g. Dr. Mostafa, Prof. Ali, Ms. Louisah, Dr. Deepudev, Dr. Theo, Dr. Gruff, Dr. Rajaa, Dr. Wael, Mr. Hammad) don't count towards our duty tally.
  - **Where the room is shared with one of our exams** (17 Dec AM G08/10 and G04/06 with EG117), the FOE slots are filled by that room's FOE invigilators; this is not an extra duty.
  - **Otherwise each FOE pick is a full duty.** All rules apply to it, including rule 12 across sessions (no same-venue morning + afternoon on weekends).
  - **Requests so far**: Faculty of Mathematics & Data Science (Dr. Blessy), Fall 2026 — 17 Dec AM math exams (ENG1000/1100/1200/3250/3260), 17 Dec PM (MA100/101/102, 2 FOE per exam hall), and 20 Dec PM FDN1010 (2 FOE in Exam Hall 1).
- **Rooms nobody can cover**: if even backups can't cover a slot, write it as `UNASSIGNED (Venue)` and report it to the coordinator. Never fill it by breaking a rule.
- **Output format**: `invigilatorName` on each exam, written as `Name (Venue name), …` (one entry per room). When a room is split into blocks, the tag also carries the time: `Name (G21, 09:00-10:35)`. The Invigilator Report parses both forms and shows the time next to the name.
- **Special requests in Invigilators_data.xlsx**: Mr. Ala covers his own EDAE exam (G17) and gets no weekend duties. Mr. Uzair covers his own EDAE exam (Lab 08); this is an exception to rules 2 and 3. Ms. Pallak and Mr. Furqan get weekend morning and afternoon duties. Mr. Furqan's request overrides rule 11 on weekends, because no MOD exams fall on weekends. See rule 14 for the manager's later availability changes.

## Claude Workflow Rules (ALWAYS follow these)

1. **TODO list**: When given a set of tasks to implement, ALWAYS create a numbered TODO list in chat before starting. Show it immediately. Mark each item with `[ ]` pending, `[x]` done as you complete them. Update the list in chat as tasks are completed.
2. **No code previews in chat**: NEVER show code diffs, code blocks, or code change previews in chat responses. Make changes silently using tools. Only report what was done in plain text (e.g. "Added X to file Y").
3. **No tool narration**: NEVER mention or describe tool operations in chat responses. Do not say things like "Reading file...", "Writing to...", "I'll use the Edit tool to...", etc. Just make the changes silently and report the outcome only.

## Development Notes

- No npm build required for the frontend — open `index.html` directly, run `npm start`, or push to `main` to redeploy GitHub Pages
- To run the Express backend locally: `npm start` (port 3000)
- Chrome/Edge required for File System Access API (file sync feature)
- `frontend/data/exams.json` is the data file on the PC; it is git-ignored and must never be committed or deployed (it holds student records)
- iPad 10 (820×1180 / 1180×820): portrait hides the Type and Semester columns of the exam list and stacks the Venue Map; touch screens get larger tap targets and 16px inputs (no Safari zoom)
- **Never commit student data**: `frontend/data/exams.json`, `Disciplinary_list.xlsx`, cover pages and `.claude/worktrees/` are git-ignored. The git history was rewritten on 2026-12-14 to remove every earlier copy (`data/exams.json`, `docs/data/exams.json`, `frontend/data/exams.json`, `.claude/worktrees/`) and a real student used as the example record in the docs. Use placeholder students (e.g. `10000001`, "Example Student Name") in docs and examples
