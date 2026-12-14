/* ══════════════════════════════════════════════════════════
   Optimise All Seating — Exam list (index.html)
   Runs the seating optimiser across every exam, every day and
   every venue (ignores the list filters) via optimizeAllSeating()
   in storage.js. Existing seat assignments are replaced.
   ══════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const btn = document.getElementById('optimiseAllBtn');
  if (!btn) return;

  function optimiseAll() {
    if (!confirm(
      'Optimise seating for ALL exams, on ALL days, in ALL venues?\n\n' +
      'Every student\'s current seat will be replaced. Manual seat edits will be lost.'
    )) return;
    if (!requireAuth('optimise all seating')) return;

    const original = btn.innerHTML;
    btn.disabled  = true;
    btn.innerHTML = '<span class="spinner"></span> Optimising…';

    // Let the button repaint before the synchronous work starts
    setTimeout(() => {
      try {
        const r = optimizeAllSeating();
        if (r.error) {
          showToast(r.error, 'warning');
          return;
        }

        const sideBySide = r.sideBySide || [];
        if (r.failures.length || r.warnings.length || sideBySide.length) {
          console.warn('Optimise All Seating — issues:', [...r.failures, ...r.warnings, ...sideBySide]);
        }

        let msg = `✓ Optimised ${r.optimised}/${r.total} exam group(s) across ${r.days} day(s) and ${r.venues} venue(s) — ${r.seated} students seated`;
        if (r.unseated) msg += `, ${r.unseated} still without a seat`;
        const issues = [...sideBySide, ...r.failures, ...r.warnings, ...(r.disciplinary || [])];
        if ((r.disciplinary || []).length) console.warn('Disciplinary students not on C1:', r.disciplinary);
        if (issues.length) {
          msg += `. ${issues.length} issue(s): ${issues.slice(0, 3).join('; ')}${issues.length > 3 ? '…' : ''}`;
        }
        showToast(msg, issues.length || r.unseated ? 'warning' : 'success', issues.length ? 12000 : 6000);
      } catch (err) {
        showToast('Optimise failed: ' + err.message, 'error', 7000);
      } finally {
        btn.disabled  = false;
        btn.innerHTML = original;
      }
    }, 30);
  }

  btn.addEventListener('click', optimiseAll);
}());
