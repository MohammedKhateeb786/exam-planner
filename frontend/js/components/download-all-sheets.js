/* ══════════════════════════════════════════════════════════
   Download All Sheets — Exam list (index.html)
   Renders the attendance sheet and seating plan of every exam
   currently shown (respects the list filters) via /api/pdf/batch,
   then zips them as:
     Attendance Sheets/<DD-Mon-YYYY>/<Code - Name>.pdf
     Seating Plans/<DD-Mon-YYYY>/<Code - Name>.pdf
   Requires the Express server (same as the Save as PDF buttons).
   ══════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const BATCH_SIZE = 8;   // PDFs per request — keeps requests short and progress moving
  const MONTHS = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];

  const SHEETS = [
    { page: 'attendance-print.html', folder: 'Attendance Sheets' },
    { page: 'seating-print.html',    folder: 'Seating Plans' }
  ];

  const btn = document.getElementById('downloadAllSheetsBtn');
  if (!btn) return;

  // "2026-11-05" → "05-Nov-2026"
  function dateFolder(dateStr) {
    if (!dateStr) return 'No Date';
    const [y, m, d] = dateStr.split('-');
    const mon = MONTHS[parseInt(m, 10) - 1];
    return mon ? `${d.padStart(2, '0')}-${mon}-${y}` : dateStr;
  }

  // Strip characters Windows does not allow in file/folder names
  function safeName(str) {
    return String(str || '')
      .replace(/[<>:"/\\|?*\x00-\x1f]/g, '-')
      .replace(/\s+/g, ' ')
      .trim()
      .replace(/[. ]+$/, '') || 'Untitled';
  }

  // Assign each exam a unique file name within its date folder.
  // Same module twice on one date → add start time; still clashing → add a counter.
  function buildFileNames(exams) {
    const names = new Map();
    const byFolder = {};
    exams.forEach(e => {
      const folder = dateFolder(e.date);
      (byFolder[folder] = byFolder[folder] || []).push(e);
    });
    Object.values(byFolder).forEach(group => {
      const baseCount = {};
      group.forEach(e => {
        const base = safeName(`${e.moduleCode} - ${e.moduleName}`);
        baseCount[base] = (baseCount[base] || 0) + 1;
      });
      const used = new Set();
      group.forEach(e => {
        let name = safeName(`${e.moduleCode} - ${e.moduleName}`);
        if (baseCount[name] > 1 && e.startTime) name += ` (${e.startTime.replace(':', '-')})`;
        let unique = name, n = 2;
        while (used.has(unique.toLowerCase())) unique = `${name} (${n++})`;
        used.add(unique.toLowerCase());
        names.set(e.id, unique);
      });
    });
    return names;
  }

  async function downloadAll() {
    if (typeof JSZip === 'undefined') {
      showToast('ZIP library failed to load — check your internet connection', 'error');
      return;
    }
    const exams = getFilteredExams();
    if (exams.length === 0) {
      showToast('No exams to download');
      return;
    }

    const fileNames = buildFileNames(exams);
    const jobs = [];
    exams.forEach(e => SHEETS.forEach(s => jobs.push({ page: s.page, examId: e.id })));

    const examById  = new Map(exams.map(e => [e.id, e]));
    const folderFor = Object.fromEntries(SHEETS.map(s => [s.page, s.folder]));
    const zip       = new JSZip();
    const failures  = [];
    const original  = btn.innerHTML;
    btn.disabled    = true;

    try {
      for (let i = 0; i < jobs.length; i += BATCH_SIZE) {
        btn.innerHTML = `⏳ Generating ${i} / ${jobs.length}…`;
        const batch = jobs.slice(i, i + BATCH_SIZE);

        const resp = await fetch('/api/pdf/batch', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ exams, jobs: batch })
        });
        if (!resp.ok) throw new Error(`Server returned ${resp.status}`);
        const { results } = await resp.json();

        results.forEach(r => {
          const exam  = examById.get(r.examId);
          const label = exam ? `${exam.moduleCode} - ${exam.moduleName}` : r.examId;
          if (!r.pdf) {
            failures.push(`${folderFor[r.page] || r.page}: ${label} — ${r.error || 'unknown error'}`);
            return;
          }
          const path = `${folderFor[r.page]}/${dateFolder(exam.date)}/${fileNames.get(exam.id)}.pdf`;
          zip.file(path, r.pdf, { base64: true });
        });
      }

      if (failures.length) zip.file('Failed - read me.txt', failures.join('\r\n'));

      btn.innerHTML = '⏳ Zipping…';
      const blob = await zip.generateAsync({ type: 'blob' });
      const today = new Date().toISOString().slice(0, 10);
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Exam Sheets - ${dateFolder(today)}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 10000);

      const ok = jobs.length - failures.length;
      showToast(
        failures.length
          ? `Downloaded ${ok} PDFs — ${failures.length} failed (see "Failed - read me.txt" in the ZIP)`
          : `Downloaded ${ok} PDFs for ${exams.length} exam${exams.length === 1 ? '' : 's'}`,
        failures.length ? 'warning' : 'success',
        6000
      );
    } catch (err) {
      showToast('Download failed: ' + err.message + ' — the app must be running on the server (npm start)', 'error', 7000);
    } finally {
      btn.disabled  = false;
      btn.innerHTML = original;
    }
  }

  btn.addEventListener('click', downloadAll);
}());
