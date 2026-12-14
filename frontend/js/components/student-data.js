'use strict';

/* ══════════════════════════════════════════════════════════
   Student Data — look up all exam entries for a student ID
══════════════════════════════════════════════════════════ */

const classroomMap = new Map(getClassrooms().map(c => [c.id, c.name]));

function escHtml(str) {
  return String(str || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${parseInt(d)} ${months[parseInt(m) - 1]} ${y}`;
}

function formatTime(t) {
  if (!t) return '—';
  const [h, min] = t.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h12  = hour % 12 || 12;
  return `${h12}:${min} ${ampm}`;
}

function venueName(venueId) {
  return classroomMap.get(venueId) || venueId || '—';
}

/* ── Core search ── */
function searchStudent(rawId) {
  const query = rawId.trim();
  if (!query) return;

  const exams    = getExams();
  const resultsArea = document.getElementById('resultsArea');
  const matches  = [];   // { exam, student }
  let studentName = '';

  for (const exam of exams) {
    for (const s of (exam.students || [])) {
      if (s.studentId.trim().toLowerCase() === query.toLowerCase()) {
        matches.push({ exam, student: s });
        if (!studentName && s.studentName) studentName = s.studentName;
      }
    }
  }

  if (matches.length === 0) {
    resultsArea.innerHTML = `
      <div class="state-box error">
        <div class="state-box-icon">❌</div>
        <h3>No results found</h3>
        <p>No exam entries found for Student ID <strong>${escHtml(query)}</strong>. Check the ID and try again.</p>
      </div>`;
    return;
  }

  // Sort matches by date ascending, then by start time
  matches.sort((a, b) => {
    const dA = a.exam.date || '', dB = b.exam.date || '';
    if (dA !== dB) return dA.localeCompare(dB);
    return (a.exam.startTime || '').localeCompare(b.exam.startTime || '');
  });

  const rowsHtml = matches.map(({ exam, student }) => {
    const flagged = !!student.attendanceWarning;
    const venue = escHtml(venueName(student.venueId || exam.venueId));
    const seatStr = escHtml(student.seatAssigned || '—');
    const seatCell = (flagged
      ? `${seatStr} <span class="pill pill-warn" style="margin-left:6px;">⚠️ Attendance Warning</span>`
      : seatStr) +
      (isDisciplinaryStudent(student.studentId) ? ' <span class="pill pill-disc" title="Disciplinary list: seat fixed to C1 (screen only, never printed)">🔒 Disciplinary</span>' : '');
    const eid = escHtml(exam.id), sid = escHtml(student.studentId);
    const editing = editKey === `${exam.id}::${student.studentId}`;
    const venueIds = (exam.venueIds && exam.venueIds.length) ? exam.venueIds : (exam.venueId ? [exam.venueId] : []);
    const curVenue = student.venueId || venueIds[0] || '';
    const editor = editing ? `
          <div class="sd-edit">
            <select data-role="venue">${venueIds.map(v => `<option value="${escHtml(v)}"${v === curVenue ? ' selected' : ''}>${escHtml(venueName(v))}</option>`).join('')}</select>
            <input data-role="seat" maxlength="4" placeholder="e.g. B4" value="${escHtml(student.seatAssigned || '')}">
            <button class="sd-btn sd-btn-save" data-action="save-seat" data-exam-id="${eid}" data-student-id="${sid}">Save</button>
            <button class="sd-btn" data-action="clear-seat" data-exam-id="${eid}" data-student-id="${sid}">Clear seat</button>
            <button class="sd-btn" data-action="cancel-edit">Cancel</button>
          </div>` : '';
    const actions = `
        <td class="col-actions">
          ${flagged ? '' : `<button class="sd-btn" data-action="edit-seat" data-exam-id="${eid}" data-student-id="${sid}">✏️ Edit Seat</button>`}
          <button class="sd-btn${flagged ? '' : ' sd-btn-warn'}" data-action="toggle-warning" data-exam-id="${eid}" data-student-id="${sid}">
            ${flagged ? '✓ Clear Warning' : '🚫 Mark Warning'}
          </button>${editor}
        </td>`;
    return `
      <tr${flagged ? ' class="row-warn"' : ''}>
        <td class="col-code">${escHtml(exam.moduleCode)}</td>
        <td>${escHtml(exam.moduleName)}</td>
        <td><span class="badge-exam-type">${escHtml(exam.examName)}</span></td>
        <td>${escHtml(exam.instructorName)}</td>
        <td class="col-date">${escHtml(formatDate(exam.date))}</td>
        <td class="col-time">${escHtml(formatTime(exam.startTime))} &ndash; ${escHtml(formatTime(exam.endTime))}</td>
        <td class="col-venue">${venue}</td>
        <td class="col-seat">${seatCell}</td>${actions}
      </tr>`;
  }).join('');

  resultsArea.innerHTML = `
    <div class="student-banner">
      <div class="student-banner-icon">👤</div>
      <div>
        <div class="student-banner-name">${escHtml(studentName || query)}</div>
        <div class="student-banner-id">ID: ${escHtml(query)}</div>
      </div>
      <div class="student-banner-count">${matches.length} exam${matches.length !== 1 ? 's' : ''}</div>
    </div>
    ${lastMsg ? `<div class="sd-msg ${lastMsg.ok ? 'ok' : 'err'}">${escHtml(lastMsg.text)}</div>` : ''}
    <div class="results-card">
      <table class="results-table">
        <thead>
          <tr>
            <th>Module Code</th>
            <th>Module Name</th>
            <th>Exam Type</th>
            <th>Instructor</th>
            <th>Date</th>
            <th>Time</th>
            <th>Venue</th>
            <th>Seat</th>
            <th>Actions</th>
          </tr>
        </thead>
        <tbody>${rowsHtml}</tbody>
      </table>
    </div>`;
}

/* ── Seat editing / attendance warning ── */
let editKey = null;   // "examId::studentId" of the row being edited
let lastMsg = null;   // { ok, text } shown above the results

function rerun() {
  const id = document.getElementById('studentIdInput').value.trim();
  if (id) searchStudent(id);
}

function handleAction(btn) {
  const action = btn.dataset.action;
  const examId = btn.dataset.examId, studentId = btn.dataset.studentId;
  lastMsg = null;

  if (action === 'edit-seat')   { editKey = `${examId}::${studentId}`; rerun(); return; }
  if (action === 'cancel-edit') { editKey = null; rerun(); return; }

  const exam = getExam(examId);
  if (!exam) return;
  const label = exam.moduleCode || '';

  if (action === 'toggle-warning') {
    const s = (exam.students || []).find(x => x.studentId === studentId);
    const marking = !(s && s.attendanceWarning);
    if (marking && !confirm(`Mark an attendance warning for ${label}?\n\nThe student's seat will be vacated; the next Optimise Seating gives it to someone else.`)) return;
    if (!requireAuth('change attendance warning')) return;
    const r = toggleAttendanceWarning(examId, studentId);
    lastMsg = r && r.error ? { ok: false, text: r.error }
      : { ok: true, text: marking ? `${label}: attendance warning marked, seat vacated.` : `${label}: warning cleared. The student gets a seat at the next Optimise Seating (or set one with Edit Seat).` };
    editKey = null;
    rerun();
    return;
  }

  if (action === 'clear-seat' || action === 'save-seat') {
    const box = btn.closest('.sd-edit');
    const venueId = box.querySelector('[data-role="venue"]').value;
    let seat = null;
    if (action === 'save-seat') {
      seat = box.querySelector('[data-role="seat"]').value.trim().toUpperCase();
      const room = getClassrooms().find(c => c.id === venueId);
      if (!seat) { lastMsg = { ok: false, text: 'Type a seat, e.g. B4.' }; rerun(); return; }
      if (room && !_generateAllSeats(room).includes(seat)) {
        lastMsg = { ok: false, text: `Seat ${seat} does not exist in ${room.name}.` }; rerun(); return;
      }
      // Taken by anyone in this room at an overlapping time (any exam)?
      const clash = getExams().find(e => e.date === exam.date && e.startTime < exam.endTime && exam.startTime < e.endTime &&
        (e.students || []).some(s => s.studentId !== studentId && s.venueId === venueId && s.seatAssigned === seat));
      if (clash) {
        const who = clash.students.find(s => s.studentId !== studentId && s.venueId === venueId && s.seatAssigned === seat);
        lastMsg = { ok: false, text: `Seat ${seat} in ${venueName(venueId)} is already taken by ${who.studentName} (${clash.moduleCode}).` };
        rerun(); return;
      }
    }
    if (!requireAuth(action === 'save-seat' ? 'change a seat' : 'clear a seat')) return;
    const r = updateSeat(examId, studentId, seat, venueId);
    if (r && r.error) lastMsg = { ok: false, text: r.error };
    else {
      lastMsg = { ok: true, text: seat ? `${label}: seat set to ${seat} (${venueName(venueId)}).` : `${label}: seat cleared.` };
      editKey = null;
    }
    rerun();
  }
}

function clearSearch() {
  editKey = null;
  lastMsg = null;
  document.getElementById('studentIdInput').value = '';
  document.getElementById('resultsArea').innerHTML = `
    <div class="state-box" id="promptBox">
      <div class="state-box-icon">🔍</div>
      <h3>Look up a student</h3>
      <p>Enter a Student ID above and press <strong>Search</strong> (or hit Enter) to see all exam entries and seat allocations for that student.</p>
    </div>`;
  document.getElementById('studentIdInput').focus();
}

/* ── Event wiring ── */
document.addEventListener('DOMContentLoaded', () => {
  const input     = document.getElementById('studentIdInput');
  const searchBtn = document.getElementById('searchBtn');
  const clearBtn  = document.getElementById('clearBtn');

  searchBtn.addEventListener('click', () => { editKey = null; lastMsg = null; searchStudent(input.value); });

  // Row buttons (Edit Seat / Mark–Clear Warning / Save / Clear / Cancel)
  document.getElementById('resultsArea').addEventListener('click', e => {
    const btn = e.target.closest('button[data-action]');
    if (btn) handleAction(btn);
  });
  document.getElementById('resultsArea').addEventListener('keydown', e => {
    if (e.key === 'Enter' && e.target.matches('[data-role="seat"]')) {
      const save = e.target.closest('.sd-edit').querySelector('[data-action="save-seat"]');
      if (save) handleAction(save);
    }
  });
  clearBtn.addEventListener('click', clearSearch);

  input.addEventListener('keydown', e => {
    if (e.key === 'Enter') searchStudent(input.value);
    if (e.key === 'Escape') clearSearch();
  });

  // Re-run last search if data updates (e.g. file sync)
  window.addEventListener('examsUpdated', () => {
    const currentId = input.value.trim();
    if (currentId) searchStudent(currentId);
  });

  // Wire sidebar file buttons
  setupFileUI(
    document.getElementById('fileStatusDot'),
    document.getElementById('fileStatusText'),
    document.getElementById('connectFileBtn'),
    document.getElementById('exportFileBtn')
  );

  input.focus();
});
