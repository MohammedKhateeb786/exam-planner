/* ══════════════════════════════════════════════════════════
   Exam Planner — Simple Password Lock
   Personal lock for the Students page and seat-change actions.
   Password is stored here in plain text — this is NOT real security,
   just a casual gate so others can't poke around. Anyone with
   browser devtools can read it.

   To change the password, edit EXAM_PLANNER_PASSWORD below.
   ══════════════════════════════════════════════════════════ */

'use strict';

// ── Configure password here ───────────────────────────────
const EXAM_PLANNER_PASSWORD = 'FOE@2026';

// Set to true to turn the password prompts back on.
const AUTH_ENABLED = false;

// ── Prompt for password before running a locked action ────
// Returns true if the user entered the correct password, false otherwise.
// Use:  if (!requireAuth('Save students')) return;
function requireAuth(actionLabel) {
  if (!AUTH_ENABLED) return true;
  const label = actionLabel ? ` to ${actionLabel}` : '';
  const entered = window.prompt(`🔒 Enter password${label}:`);
  if (entered === null) return false;             // user cancelled
  if (entered === EXAM_PLANNER_PASSWORD) return true;
  window.alert('❌ Incorrect password. Action cancelled.');
  return false;
}

// ── Gate an entire page on load ───────────────────────────
// Call this at the very top of the page's script (or inline in <head>).
// On wrong/cancelled password the user is sent back to index.html.
function gatePage(pageLabel) {
  if (!AUTH_ENABLED) return true;
  const label = pageLabel ? ` to open ${pageLabel}` : '';
  const entered = window.prompt(`🔒 Enter password${label}:`);
  if (entered === EXAM_PLANNER_PASSWORD) return true;
  if (entered !== null) window.alert('❌ Incorrect password.');
  window.location.replace('index.html');
  return false;
}
