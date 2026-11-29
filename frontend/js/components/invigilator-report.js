/* ══════════════════════════════════════════════════════════
   FOE Exam Planner — Invigilator Report Page
   One row per (exam, venue) — merges identical adjacent
   Date / Day / Venue / Module / Invigilator cells via rowspan.
   ══════════════════════════════════════════════════════════ */

'use strict';

let allExams      = [];
let allClassrooms = [];
let classroomMap  = new Map();

const reportContainer  = document.getElementById('reportContainer');
const filterExamType   = document.getElementById('filterExamType');
const filterSemester   = document.getElementById('filterSemester');
const filterInvigilator= document.getElementById('filterInvigilator');
const reportCount      = document.getElementById('reportCount');
const printHeaderSub   = document.getElementById('printHeaderSub');
const downloadPdfBtn   = document.getElementById('downloadPdfBtn');

// ── Helpers ───────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun',
                  'Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${parseInt(d)} ${months[parseInt(m)-1]} ${y}`;
}

function getDayName(dateStr) {
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  return days[new Date(dateStr).getDay()];
}

function formatTimeRange(start, end) {
  if (!start && !end) return '—';
  return end ? `${start} – ${end}` : start;
}

function escHtml(str) {
  return String(str || '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

function getVenueName(id) {
  const room = classroomMap.get(id);
  return room ? room.name : id;
}

/**
 * Parse the invigilator string and return the names assigned
 * to a given venue. Format examples seen in data:
 *   "Ms. A (G16), Ms. B (G17)"        → per-venue tagged
 *   "Ms. A, Ms. B"                     → no tags (applies to all venues)
 *   "Ms. A"                            → single name
 * If no tag matches the venue, the full string is returned.
 */
function getInvigilatorsForVenue(invigilatorStr, venueId, venueName) {
  if (!invigilatorStr) return '—';
  const raw = String(invigilatorStr).trim();
  if (!raw) return '—';

  // Tokenise into parts that may end with "(…)"
  const tokens = raw.match(/[^,()]+\([^)]*\)|[^,()]+/g) || [];
  if (tokens.length === 0) return raw;

  const tagged = [];
  const untagged = [];
  let anyTagged = false;

  tokens.forEach(tok => {
    const t = tok.trim();
    if (!t) return;
    const m = t.match(/^(.*?)\s*\(([^)]+)\)\s*$/);
    if (m) {
      anyTagged = true;
      const name = m[1].trim();
      // Tag may carry a time slot: "(G21, 09:00-10:35)" — venue first, then time
      const parts = m[2].split(',');
      const ref  = parts[0].trim();
      const slot = parts.slice(1).join(',').trim().replace(/\s*-\s*/, '–');
      const refU = ref.toUpperCase();
      const vidU = (venueId   || '').toUpperCase();
      const vnmU = (venueName || '').toUpperCase();
      if (refU === vidU || refU === vnmU ||
          refU.replace(/[ _-]/g, '') === vidU.replace(/[ _-]/g, '') ||
          refU.replace(/[ _-]/g, '') === vnmU.replace(/[ _-]/g, '')) {
        tagged.push(slot ? `${name} (${slot})` : name);
      }
    } else {
      untagged.push(t);
    }
  });

  if (anyTagged && tagged.length > 0) {
    return [...tagged, ...untagged].join(', ');
  }
  // No tag matched — fall back to the full string (single-venue case
  // or unparseable format).
  return raw;
}

/**
 * Get the unique invigilator names from an invigilator string,
 * stripping any "(venue)" suffixes.
 */
function getAllInvigilatorNames(invigilatorStr) {
  if (!invigilatorStr) return [];
  const tokens = String(invigilatorStr).match(/[^,()]+\([^)]*\)|[^,()]+/g) || [];
  return tokens
    .map(t => t.replace(/\([^)]*\)/g, '').trim())
    .filter(Boolean);
}

// ── Build the row dataset ─────────────────────────────────
function buildRows(filtered) {
  const rows = [];
  filtered.forEach(exam => {
    const venueIds = (exam.venueIds && exam.venueIds.length > 0)
      ? exam.venueIds
      : (exam.venueId ? [exam.venueId] : []);
    if (venueIds.length === 0) {
      // Still show a row even with no venue
      rows.push({
        date:       exam.date || '',
        day:        exam.date ? getDayName(exam.date) : '',
        startTime:  exam.startTime || '',
        endTime:    exam.endTime || '',
        venueId:    '',
        venueName:  '—',
        moduleCode: exam.moduleCode || '',
        moduleName: exam.moduleName || '',
        invigilator:exam.invigilatorName || '—'
      });
      return;
    }
    venueIds.forEach(vid => {
      const vname = getVenueName(vid);
      rows.push({
        date:       exam.date || '',
        day:        exam.date ? getDayName(exam.date) : '',
        startTime:  exam.startTime || '',
        endTime:    exam.endTime || '',
        venueId:    vid,
        venueName:  vname,
        moduleCode: exam.moduleCode || '',
        moduleName: exam.moduleName || '',
        invigilator:getInvigilatorsForVenue(exam.invigilatorName, vid, vname)
      });
    });
  });

  // Sort: date → venue → start time → module
  rows.sort((a, b) => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);
    if (a.venueName !== b.venueName) return a.venueName.localeCompare(b.venueName);
    if (a.startTime !== b.startTime) return a.startTime.localeCompare(b.startTime);
    return a.moduleCode.localeCompare(b.moduleCode);
  });

  return rows;
}

// ── Compute rowspan ranges for merging adjacent equal cells ──
function computeMerges(rows) {
  // Each row keeps a reference to the rowspan to use for each column,
  // or 0 if it should be skipped (because a previous row spans here).
  const cols = ['date', 'day', 'venue', 'time', 'module', 'invigilator'];
  const out = rows.map(() => ({ date:1, day:1, venue:1, time:1, module:1, invigilator:1 }));

  function key(r, col) {
    if (col === 'date')        return r.date;
    if (col === 'day')         return r.date; // day depends on date
    if (col === 'venue')       return r.date + '||' + r.venueName;
    if (col === 'time')        return r.date + '||' + r.venueName + '||' + r.startTime + '||' + r.endTime;
    if (col === 'module')      return r.date + '||' + r.venueName + '||' + r.startTime + '||' + r.endTime + '||' + r.moduleCode + '||' + r.moduleName;
    if (col === 'invigilator') return r.date + '||' + r.venueName + '||' + r.invigilator;
    return '';
  }

  cols.forEach(col => {
    let i = 0;
    while (i < rows.length) {
      let j = i + 1;
      while (j < rows.length && key(rows[j], col) === key(rows[i], col)) {
        // Only merge venue/module/invigilator within the same date+venue scope
        // (already enforced by the keys above).
        j++;
      }
      out[i][col] = j - i;
      for (let k = i + 1; k < j; k++) out[k][col] = 0;
      i = j;
    }
  });

  return out;
}

// ── Render ────────────────────────────────────────────────
function renderReport() {
  const examType    = filterExamType.value;
  const semester    = filterSemester.value;
  const invigSearch = filterInvigilator.value;

  const filtered = allExams.filter(e => {
    if (examType && e.examName !== examType) return false;
    if (semester && e.semester !== semester) return false;
    if (invigSearch) {
      const names = getAllInvigilatorNames(e.invigilatorName);
      if (!names.includes(invigSearch)) return false;
    }
    return true;
  });

  const typeLabel = examType ? examType : 'All Exam Types';
  const semLabel  = semester ? semester : 'All Semesters';
  printHeaderSub.textContent = `${semLabel} — ${typeLabel} — Invigilator Report`;

  const rows = buildRows(filtered);
  reportCount.textContent = `${rows.length} row${rows.length !== 1 ? 's' : ''} shown`;

  if (rows.length === 0) {
    reportContainer.innerHTML = `
      <div class="report-empty">
        <div class="report-empty-icon">📭</div>
        <p>No exams match the selected filters.</p>
      </div>`;
    return;
  }

  const merges = computeMerges(rows);

  // Date band colouring per distinct date
  const dateOrder = [];
  rows.forEach(r => { if (!dateOrder.includes(r.date)) dateOrder.push(r.date); });
  const bandIndex = new Map();
  dateOrder.forEach((d, i) => bandIndex.set(d, i % 4));

  let bodyHtml = '';
  rows.forEach((r, idx) => {
    const band = `band-${bandIndex.get(r.date)}`;
    const m = merges[idx];

    bodyHtml += `<tr class="${band}">`;

    if (m.date > 0) {
      bodyHtml += `<td class="date-cell" rowspan="${m.date}">${escHtml(formatDate(r.date))}</td>`;
    }
    if (m.day > 0) {
      bodyHtml += `<td class="day-cell" rowspan="${m.day}">${escHtml(r.day)}</td>`;
    }
    if (m.venue > 0) {
      bodyHtml += `<td class="venue-cell" rowspan="${m.venue}">${escHtml(r.venueName)}</td>`;
    }
    if (m.time > 0) {
      bodyHtml += `<td class="time-cell" rowspan="${m.time}">${escHtml(formatTimeRange(r.startTime, r.endTime))}</td>`;
    }
    if (m.module > 0) {
      const code = escHtml(r.moduleCode);
      const name = escHtml(r.moduleName);
      const moduleHtml = (r.moduleCode && r.moduleName && r.moduleCode !== r.moduleName)
        ? `<strong>${code}</strong> &mdash; ${name}`
        : `<strong>${code || name}</strong>`;
      bodyHtml += `<td class="module-cell" rowspan="${m.module}">${moduleHtml}</td>`;
    }
    if (m.invigilator > 0) {
      bodyHtml += `<td class="invigilator-cell" rowspan="${m.invigilator}">${escHtml(r.invigilator)}</td>`;
    }

    bodyHtml += `</tr>`;
  });

  const titleParts = [];
  if (semester) titleParts.push(semester);
  if (examType) titleParts.push(examType);
  titleParts.push('Invigilator Report');
  const cardTitle = titleParts.join(' — ');

  reportContainer.innerHTML = `
    <div class="report-card">
      <div class="report-card-header">${escHtml(cardTitle)}</div>
      <table class="report-table">
        <colgroup>
          <col class="col-date">
          <col class="col-day">
          <col class="col-venue">
          <col class="col-time">
          <col class="col-module">
          <col class="col-invigilator">
        </colgroup>
        <thead>
          <tr>
            <th>Date</th>
            <th>Day</th>
            <th>Venue</th>
            <th>Time</th>
            <th>Module Code &amp; Name</th>
            <th>Invigilator(s)</th>
          </tr>
        </thead>
        <tbody>${bodyHtml}</tbody>
      </table>
    </div>`;
}

// ── Filters ────────────────────────────────────────────────
function populateSemesterFilter() {
  const semesters = [...new Set(allExams.map(e => e.semester).filter(Boolean))].sort();
  semesters.forEach(s => {
    const opt = document.createElement('option');
    opt.value = s;
    opt.textContent = s;
    filterSemester.appendChild(opt);
  });
  if (semesters.length === 1) filterSemester.value = semesters[0];
}

function populateInvigilatorFilter() {
  const names = new Set();
  allExams.forEach(e => {
    getAllInvigilatorNames(e.invigilatorName).forEach(n => names.add(n));
  });
  const sorted = [...names].sort((a, b) => a.localeCompare(b));
  filterInvigilator.innerHTML = '<option value="">All Invigilators</option>';
  sorted.forEach(n => {
    const opt = document.createElement('option');
    opt.value = n;
    opt.textContent = n;
    filterInvigilator.appendChild(opt);
  });
}

// ── Init ──────────────────────────────────────────────────
(function init() {
  setupFileUI(
    document.getElementById('fileStatusDot'),
    document.getElementById('fileStatusText'),
    document.getElementById('connectFileBtn'),
    document.getElementById('exportFileBtn')
  );

  window.addEventListener('examsUpdated', () => {
    allExams = getExams();
    const curSem = filterSemester.value;
    const curInv = filterInvigilator.value;
    filterSemester.innerHTML = '<option value="">All Semesters</option>';
    populateSemesterFilter();
    populateInvigilatorFilter();
    filterSemester.value = curSem;
    filterInvigilator.value = curInv;
    renderReport();
  });

  allClassrooms = getClassrooms();
  classroomMap  = new Map(allClassrooms.map(c => [c.id, c]));
  allExams      = getExams();
  populateSemesterFilter();
  populateInvigilatorFilter();
  renderReport();
})();

filterExamType.addEventListener('change', renderReport);
filterSemester.addEventListener('change', renderReport);
filterInvigilator.addEventListener('change', renderReport);

// PDF download — uses the browser's native print-to-PDF flow,
// which respects @media print styles defined in the page.
downloadPdfBtn.addEventListener('click', () => {
  window.print();
});
