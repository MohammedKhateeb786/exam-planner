/* ══════════════════════════════════════════════════════════
   Exam Planning Tool — Student Management (students.html)
   All data via storage.js (localStorage + file sync)
   ══════════════════════════════════════════════════════════ */

'use strict';

// ── State ─────────────────────────────────────────────────
let exam           = null;
let allExams       = [];
let allClassrooms  = [];
let classroomMap   = new Map();
let parsedStudents = [];

// ── DOM Refs ──────────────────────────────────────────────
const examLoadingState  = document.getElementById('examLoadingState');
const examDetailsCard   = document.getElementById('examDetailsCard');
const examDetailsHeader = document.getElementById('examDetailsHeader');
const examInfoGrid      = document.getElementById('examInfoGrid');
const coExamsAlert      = document.getElementById('coExamsAlert');
const aiOptimizeSection = document.getElementById('aiOptimizeSection');
const aiCoExamsList     = document.getElementById('aiCoExamsList');
const aiOptimizeBtn     = document.getElementById('aiOptimizeBtn');
const aiResult          = document.getElementById('aiResult');

const studentPaste      = document.getElementById('studentPaste');
const parseBtn          = document.getElementById('parseBtn');
const clearPasteBtn     = document.getElementById('clearPasteBtn');

const previewCard       = document.getElementById('previewCard');
const previewCount      = document.getElementById('previewCount');
const previewTableBody  = document.getElementById('previewTableBody');
const saveStudentsBtn   = document.getElementById('saveStudentsBtn');
const addStudentsBtn    = document.getElementById('addStudentsBtn');
const cancelPreviewBtn  = document.getElementById('cancelPreviewBtn');
const saveModeHint      = document.getElementById('saveModeHint');

const replaceConfirmModal     = document.getElementById('replaceConfirmModal');
const closeReplaceConfirmModal= document.getElementById('closeReplaceConfirmModal');
const cancelReplaceConfirmBtn = document.getElementById('cancelReplaceConfirmBtn');
const confirmReplaceBtn       = document.getElementById('confirmReplaceBtn');
const replaceExistingCount    = document.getElementById('replaceExistingCount');
const replaceNewCount         = document.getElementById('replaceNewCount');

const studentCountBadge   = document.getElementById('studentCount');
const studentListCont     = document.getElementById('studentListContainer');
const deleteAllStudentsBtn = document.getElementById('deleteAllStudentsBtn');
const deleteAllModal       = document.getElementById('deleteAllModal');
const confirmDeleteAllBtn  = document.getElementById('confirmDeleteAllBtn');
const cancelDeleteAllBtn   = document.getElementById('cancelDeleteAllBtn');
const closeDeleteAllModal  = document.getElementById('closeDeleteAllModal');

// ── Toast ─────────────────────────────────────────────────
function showToast(message, type = 'default', duration = 3500) {
  const container = document.getElementById('toast-container');
  const toast = document.createElement('div');
  toast.className = `toast toast-${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.transition = 'opacity 0.4s';
    toast.style.opacity = '0';
    setTimeout(() => toast.remove(), 400);
  }, duration);
}

// ── Helpers ───────────────────────────────────────────────
function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun',
                  'Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${parseInt(d)} ${months[parseInt(m)-1]} ${y}`;
}

function formatTime(t) {
  if (!t) return '';
  const [h, min] = t.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 || 12;
  return `${h12}:${min} ${ampm}`;
}

function getVenueName(venueId) {
  const room = classroomMap.get(venueId);
  return room ? `${room.name} (${room.totalSeats} seats)` : venueId;
}

function getExamVenueIds(e) {
  return e.venueIds && e.venueIds.length > 0 ? e.venueIds : (e.venueId ? [e.venueId] : []);
}

function getVenueNames(e) {
  return getExamVenueIds(e).map(id => getVenueName(id)).join(', ') || '—';
}

// O(E×V) with Set — replaces two copies of the same O(E×V²) inline filter
function getCoExams() {
  const myVenueSet = new Set(getExamVenueIds(exam));
  return allExams.filter(e =>
    e.id !== exam.id &&
    e.date      === exam.date      &&
    e.startTime === exam.startTime &&
    e.endTime   === exam.endTime   &&
    getExamVenueIds(e).some(vid => myVenueSet.has(vid))
  );
}

function getTotalCapacity(e) {
  return getExamVenueIds(e).reduce((sum, id) => {
    const room = classroomMap.get(id);
    return sum + (room ? room.totalSeats : 0);
  }, 0);
}

function escHtml(str) {
  return String(str || '').replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

// ── URL Param ─────────────────────────────────────────────
const params = new URLSearchParams(window.location.search);
const examId = params.get('examId');

if (!examId) {
  document.body.innerHTML = `
    <div style="text-align:center; padding:60px; font-family:sans-serif;">
      <h2>No exam specified</h2>
      <p>Please go back and select an exam.</p>
      <a href="index.html" style="color:#1a3a5c;">← Back to Exams</a>
    </div>`;
}

// ── Load Data ─────────────────────────────────────────────
function loadAll() {
  try {
    allClassrooms = getClassrooms();
    classroomMap  = new Map(allClassrooms.map(c => [c.id, c]));
    allExams      = getExams();
    exam          = allExams.find(e => e.id === examId) || null;

    if (!exam) {
      examLoadingState.querySelector('p').textContent = 'Error: Exam not found';
      showToast('Exam not found', 'error');
      return;
    }

    renderExamDetails();
    renderCoExamsInfo();
    renderStudentList();

    examLoadingState.style.display = 'none';
    examDetailsCard.style.display  = 'block';

  } catch (err) {
    examLoadingState.querySelector('p').textContent = 'Error: ' + err.message;
    showToast('Failed to load exam data: ' + err.message, 'error');
  }
}

function renderExamDetails() {
  examDetailsHeader.innerHTML = `
    📋 ${escHtml(exam.moduleCode)} — ${escHtml(exam.moduleName)}
    <span class="badge">${escHtml(exam.examName)}</span>
    <span class="badge">${escHtml(exam.semester)}</span>`;

  examInfoGrid.innerHTML = [
    { label: 'Module Code',  value: exam.moduleCode },
    { label: 'Module Name',  value: exam.moduleName },
    { label: 'Exam Type',    value: exam.examName },
    { label: 'Semester',     value: exam.semester },
    { label: 'Date',         value: formatDate(exam.date) },
    { label: 'Time',         value: `${formatTime(exam.startTime)} – ${formatTime(exam.endTime)}` },
    { label: 'Venue(s)',     value: getVenueNames(exam) },
    { label: 'Instructor',   value: exam.instructorName },
    { label: 'Invigilator',  value: exam.invigilatorName || '—' },
  ].map(({ label, value }) => `
    <div class="info-item">
      <span class="info-label">${label}</span>
      <span class="info-value">${escHtml(value)}</span>
    </div>`).join('');
}

function renderCoExamsInfo() {
  const coExams = getCoExams();

  if (coExams.length === 0) {
    coExamsAlert.style.display    = 'none';
    aiOptimizeSection.style.display = exam.students.length > 0 ? 'block' : 'none';
    aiCoExamsList.innerHTML = '';
    return;
  }

  const totalOther = coExams.reduce((s, e) => s + e.students.length, 0);
  const capacity   = getTotalCapacity(exam);
  const totalAll   = (exam.students.length) + totalOther;

  coExamsAlert.style.display = 'block';
  coExamsAlert.innerHTML = `
    <div class="conflict-warning">
      ⚠️ <strong>${coExams.length} other exam(s)</strong> share a venue with this exam
      (<strong>${escHtml(getVenueNames(exam))}</strong>) on <strong>${escHtml(formatDate(exam.date))}</strong>:
      <ul style="margin:8px 0 0 20px; font-size:12px; line-height:1.8;">
        ${coExams.map(e => `<li><strong>${escHtml(e.moduleCode)}</strong> — ${escHtml(e.moduleName)} (${escHtml(e.examName)}) — ${e.students.length} student(s)</li>`).join('')}
      </ul>
      <div style="margin-top:8px; font-size:12px;">
        Total students across all exams: <strong>${totalAll}</strong> / Venue capacity: <strong>${capacity}</strong>
        ${totalAll > capacity ? ' <span style="color:#c0392b; font-weight:bold;">⚠️ OVER CAPACITY</span>' : ''}
      </div>
    </div>`;

  aiOptimizeSection.style.display = 'block';
  aiCoExamsList.innerHTML = `
    <div style="font-size:13px; color:#333; margin-bottom:8px;">
      <strong>Exams that will be optimized together:</strong>
      <ul style="margin:6px 0 0 18px; line-height:1.8;">
        <li><strong>${escHtml(exam.moduleCode)}</strong> — ${escHtml(exam.moduleName)} (${escHtml(exam.examName)}) — ${exam.students.length} student(s) <em>(current)</em></li>
        ${coExams.map(e => `<li><strong>${escHtml(e.moduleCode)}</strong> — ${escHtml(e.moduleName)} (${escHtml(e.examName)}) — ${e.students.length} student(s)</li>`).join('')}
      </ul>
    </div>`;
}

// ── Student List Render ───────────────────────────────────
function renderStudentList() {
  const students = exam.students || [];
  const warnedCount = students.filter(s => s.attendanceWarning).length;
  studentCountBadge.textContent = warnedCount > 0
    ? `${students.length} (${warnedCount} attendance warning)`
    : students.length;
  deleteAllStudentsBtn.style.display = students.length > 0 ? 'inline-flex' : 'none';

  if (students.length === 0) {
    studentListCont.innerHTML = `
      <div class="empty-state" style="padding:32px;">
        <div class="empty-state-icon">👥</div>
        <h3>No students yet</h3>
        <p>Paste student data above and click "Parse &amp; Preview" to get started.</p>
      </div>`;
    return;
  }

  const rows = students.map((s, i) => {
    const flagged = !!s.attendanceWarning;
    const seatHtml = `<span style="font-weight:bold; color:#1a3a5c;">${s.seatAssigned || '—'}</span>`;
    const venueLabel = s.venueId
      ? (classroomMap.get(s.venueId)?.name || s.venueId)
      : '—';
    const venueHtml = `<span style="font-size:12px; color:#444;">${escHtml(venueLabel)}</span>`;
    const warnBadge = (flagged ? ' <span class="pill pill-warn" style="margin-left:6px;">⚠️ Attendance Warning</span>' : '') +
      (isDisciplinaryStudent(s.studentId) ? ' <span class="pill pill-disc" title="Disciplinary list: seat fixed to C1 (screen only, never printed)">🔒 Disciplinary · C1</span>' : '');
    const toggleLabel = flagged ? '✓ Clear Warning' : '🚫 Mark Warning';
    const toggleClass = flagged ? 'btn-outline' : 'btn-warn';
    // Use data-* attributes + a delegated click handler instead of inline
    // onclick so student names containing apostrophes / quotes don't break
    // the JS string literal (e.g. "Moh'd Hussein").
    const sid    = escHtml(s.studentId);
    const sname  = escHtml(s.studentName);
    const seat   = escHtml(s.seatAssigned || '');
    const venue  = escHtml(s.venueId || '');
    return `
    <tr${flagged ? ' class="row-warn"' : ''}>
      <td>${i + 1}</td>
      <td>${sid}</td>
      <td>${sname}${warnBadge}</td>
      <td>${venueHtml}</td>
      <td>${seatHtml}</td>
      <td>
        <button class="btn btn-sm btn-outline" data-action="edit-seat"
                data-student-id="${sid}" data-student-name="${sname}" data-seat="${seat}" data-venue="${venue}">
          ✏️ Edit Seat / Venue
        </button>
        <button class="btn btn-sm ${toggleClass}" data-action="toggle-warning"
                data-student-id="${sid}">
          ${toggleLabel}
        </button>
        <button class="btn btn-sm btn-red" data-action="remove-student"
                data-student-id="${sid}">
          🗑️ Remove
        </button>
      </td>
    </tr>`;
  }).join('');

  studentListCont.innerHTML = `
    <div class="table-wrapper">
      <table>
        <thead>
          <tr>
            <th>#</th>
            <th>Student ID</th>
            <th>Student Name</th>
            <th>Venue</th>
            <th>Assigned Seat</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>${rows}</tbody>
      </table>
    </div>`;
}

// Delegated click handler for the student row buttons. Reads values from
// data-* attributes so names with apostrophes/quotes can't break parsing.
studentListCont.addEventListener('click', e => {
  const btn = e.target.closest('button[data-action]');
  if (!btn) return;
  const action = btn.dataset.action;
  const sid    = btn.dataset.studentId;
  if (action === 'edit-seat') {
    openEditSeat(sid, btn.dataset.studentName || '', btn.dataset.seat || '', btn.dataset.venue || '');
  } else if (action === 'toggle-warning') {
    toggleWarningClick(sid);
  } else if (action === 'remove-student') {
    removeStudentClick(sid);
  }
});

// ── Parse Student Data ────────────────────────────────────
parseBtn.addEventListener('click', () => {
  const raw = studentPaste.value.trim();
  if (!raw) {
    showToast('Please paste some student data first.', 'warning');
    return;
  }

  const lines = raw.split('\n').map(l => l.trim()).filter(Boolean);
  parsedStudents = [];
  const errors = [];

  lines.forEach((line, idx) => {
    let parts = line.split('\t').map(p => p.trim()).filter(Boolean);
    if (parts.length < 2) parts = line.split(/\s{2,}/).map(p => p.trim()).filter(Boolean);
    if (parts.length < 2) {
      const match = line.match(/^(\S+)\s+(.+)$/);
      if (match) parts = [match[1].trim(), match[2].trim()];
    }

    if (parts.length >= 2) {
      parsedStudents.push({ studentId: parts[0], studentName: parts.slice(1).join(' ') });
    } else {
      errors.push(`Line ${idx + 1}: Could not parse — "${line}"`);
    }
  });

  const seen = new Set();
  parsedStudents = parsedStudents.filter(s => {
    if (seen.has(s.studentId)) return false;
    seen.add(s.studentId);
    return true;
  });

  if (parsedStudents.length === 0) {
    showToast('No valid students found. Check the format: ID[tab]Name', 'error');
    return;
  }

  previewCount.textContent = parsedStudents.length;
  previewTableBody.innerHTML = parsedStudents.map((s, i) => `
    <tr>
      <td>${i + 1}</td>
      <td>${escHtml(s.studentId)}</td>
      <td>${escHtml(s.studentName)}</td>
      <td><span class="pill pill-green">✓ Valid</span></td>
    </tr>`).join('') + (errors.length > 0 ? `
    <tr>
      <td colspan="4">
        <div class="alert alert-warning" style="margin:8px 0 0;">
          ⚠️ ${errors.length} line(s) could not be parsed and were skipped.
        </div>
      </td>
    </tr>` : '');

  previewCard.style.display = 'block';
  updatePreviewButtons();
  previewCard.scrollIntoView({ behavior: 'smooth', block: 'start' });

  if (errors.length > 0) {
    showToast(`${parsedStudents.length} student(s) parsed, ${errors.length} skipped`, 'warning');
  } else {
    showToast(`${parsedStudents.length} student(s) ready for import`, 'success');
  }
});

// Show "Add to Existing" only when the exam already has students.
// In that case, "Save" becomes the destructive replace path.
function updatePreviewButtons() {
  const hasExisting = (exam?.students?.length || 0) > 0;
  if (hasExisting) {
    addStudentsBtn.style.display = 'inline-flex';
    saveStudentsBtn.innerHTML    = '🔄 Replace All & Reassign Seats';
    saveStudentsBtn.classList.remove('btn-primary');
    saveStudentsBtn.classList.add('btn-red');
    saveModeHint.textContent =
      'Tip: "Add to Existing List" appends new students and skips duplicates. ' +
      '"Replace All" wipes the current list (and seat assignments) before importing.';
  } else {
    addStudentsBtn.style.display = 'none';
    saveStudentsBtn.innerHTML    = '💾 Save Students & Assign Seats';
    saveStudentsBtn.classList.remove('btn-red');
    saveStudentsBtn.classList.add('btn-primary');
    saveModeHint.textContent = '';
  }
}

clearPasteBtn.addEventListener('click', () => {
  studentPaste.value = '';
  parsedStudents = [];
  previewCard.style.display = 'none';
});

cancelPreviewBtn.addEventListener('click', () => {
  previewCard.style.display = 'none';
  parsedStudents = [];
});

// ── Save / Replace Students ───────────────────────────────
// When the exam has existing students, this button replaces the whole list.
// We gate that behind a confirmation modal. When the list is empty, behaves
// as a normal save.
saveStudentsBtn.addEventListener('click', () => {
  if (parsedStudents.length === 0) {
    showToast('No students to save.', 'warning');
    return;
  }

  const existingCount = exam?.students?.length || 0;
  if (existingCount > 0) {
    replaceExistingCount.textContent = existingCount;
    replaceNewCount.textContent      = parsedStudents.length;
    replaceConfirmModal.classList.remove('hidden');
    return;
  }

  if (!requireAuth('save students')) return;
  performReplaceSave();
});

function performReplaceSave() {
  saveStudentsBtn.disabled = true;
  if (addStudentsBtn) addStudentsBtn.disabled = true;
  const originalLabel = saveStudentsBtn.innerHTML;
  saveStudentsBtn.innerHTML = '<span class="spinner"></span> Saving & Assigning Seats…';

  try {
    const updated = saveStudents(examId, parsedStudents);
    if (!updated) throw new Error('Failed to save students');

    exam = updated;
    parsedStudents = [];
    studentPaste.value = '';
    previewCard.style.display = 'none';
    showToast(`✓ ${exam.students.length} student(s) saved and seats assigned`, 'success');
    studentListCont.scrollIntoView({ behavior: 'smooth', block: 'start' });

  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  } finally {
    saveStudentsBtn.disabled = false;
    if (addStudentsBtn) addStudentsBtn.disabled = false;
    saveStudentsBtn.innerHTML = originalLabel;
  }
}

// Replace-confirm modal wiring
closeReplaceConfirmModal.addEventListener('click', () => replaceConfirmModal.classList.add('hidden'));
cancelReplaceConfirmBtn .addEventListener('click', () => replaceConfirmModal.classList.add('hidden'));
replaceConfirmModal     .addEventListener('click', e => { if (e.target === replaceConfirmModal) replaceConfirmModal.classList.add('hidden'); });
confirmReplaceBtn.addEventListener('click', () => {
  if (!requireAuth('replace all students')) return;
  replaceConfirmModal.classList.add('hidden');
  performReplaceSave();
});

// ── Add Students (append + dedupe) ────────────────────────
addStudentsBtn.addEventListener('click', () => {
  if (parsedStudents.length === 0) {
    showToast('No students to add.', 'warning');
    return;
  }

  if (!requireAuth('add students')) return;

  addStudentsBtn.disabled  = true;
  saveStudentsBtn.disabled = true;
  const originalLabel = addStudentsBtn.innerHTML;
  addStudentsBtn.innerHTML = '<span class="spinner"></span> Adding & Reassigning…';

  try {
    const result = addStudents(examId, parsedStudents);
    if (!result) throw new Error('Failed to add students');

    exam = result.exam;
    parsedStudents = [];
    studentPaste.value = '';
    previewCard.style.display = 'none';

    if (result.addedCount === 0) {
      showToast(`No new students added — all ${result.skippedCount} were duplicates.`, 'warning');
    } else if (result.skippedCount > 0) {
      showToast(`✓ Added ${result.addedCount} student(s); skipped ${result.skippedCount} duplicate(s). Click Optimise to re-balance seats.`, 'success', 5000);
    } else {
      showToast(`✓ Added ${result.addedCount} student(s). Click Optimise to re-balance seats.`, 'success', 5000);
    }
    studentListCont.scrollIntoView({ behavior: 'smooth', block: 'start' });

  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  } finally {
    addStudentsBtn.disabled  = false;
    saveStudentsBtn.disabled = false;
    addStudentsBtn.innerHTML = originalLabel;
  }
});

// ── Remove Student ────────────────────────────────────────
function removeStudentClick(studentId) {
  if (!confirm(`Remove student ${studentId} from this exam?`)) return;
  if (!requireAuth('remove a student')) return;

  try {
    const updated = removeStudent(examId, studentId);
    if (!updated) throw new Error('Student not found');

    showToast(`Student ${studentId} removed and seats re-assigned`, 'success');

  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

// ── Toggle Attendance Warning ─────────────────────────────
function toggleWarningClick(studentId) {
  const student = (exam.students || []).find(s => s.studentId === studentId);
  if (!student) return;
  const willFlag = !student.attendanceWarning;
  const promptMsg = willFlag
    ? `Mark ${student.studentName} as Attendance Warning?\n\nThe student keeps their seat assignment. On the attendance sheet, the signature column will display "Attendance Warning" (red). The student will be removed from the seating plan print.`
    : `Clear the Attendance Warning for ${student.studentName}?\n\nThe student will appear normally on the attendance sheet and the seating plan again.`;
  if (!confirm(promptMsg)) return;
  if (!requireAuth('change attendance warning')) return;

  try {
    const result = toggleAttendanceWarning(examId, studentId);
    if (result && result.error) throw new Error(result.error);
    showToast(willFlag
      ? `${student.studentName} marked as Attendance Warning`
      : `Warning cleared for ${student.studentName}`, 'success');
  } catch (err) {
    showToast('Error: ' + err.message, 'error');
  }
}

// ── Edit Seat ─────────────────────────────────────────────
let editSeatStudentId = null;

const editSeatModal       = document.getElementById('editSeatModal');
const editSeatInput       = document.getElementById('editSeatInput');
const editSeatError       = document.getElementById('editSeatError');
const editSeatNameEl      = document.getElementById('editSeatStudentName');
const editSeatIdEl        = document.getElementById('editSeatStudentId');
const editSeatVenueGroup  = document.getElementById('editSeatVenueGroup');
const editSeatVenueSelect = document.getElementById('editSeatVenueSelect');
const saveEditSeatBtn     = document.getElementById('saveEditSeatBtn');
const clearEditSeatBtn    = document.getElementById('clearEditSeatBtn');
const cancelEditSeatBtn   = document.getElementById('cancelEditSeatBtn');
const closeEditSeatBtn    = document.getElementById('closeEditSeatModal');

function openEditSeat(studentId, studentName, currentSeat, currentVenueId) {
  editSeatStudentId = studentId;
  editSeatNameEl.textContent  = studentName;
  editSeatIdEl.textContent    = studentId;
  editSeatInput.value         = currentSeat || '';
  editSeatError.style.display = 'none';
  editSeatError.textContent   = '';

  // Populate venue dropdown with the exam's venues.
  const venueIds = getExamVenueIds(exam);
  editSeatVenueSelect.innerHTML = venueIds.map(vid => {
    const room = classroomMap.get(vid);
    const label = room ? `${room.name} (${room.totalSeats} seats)` : vid;
    return `<option value="${escHtml(vid)}">${escHtml(label)}</option>`;
  }).join('');

  // Default to current venue, else first venue.
  const preselected = currentVenueId && venueIds.includes(currentVenueId)
    ? currentVenueId
    : (venueIds[0] || '');
  if (preselected) editSeatVenueSelect.value = preselected;

  // Hide the venue picker entirely when there's nothing to choose from.
  editSeatVenueGroup.style.display = venueIds.length > 1 ? '' : 'none';

  editSeatModal.classList.remove('hidden');
  editSeatInput.focus();
  editSeatInput.select();
}

function closeEditSeat() {
  editSeatModal.classList.add('hidden');
  editSeatStudentId = null;
}

closeEditSeatBtn.addEventListener('click', closeEditSeat);
cancelEditSeatBtn.addEventListener('click', closeEditSeat);
editSeatModal.addEventListener('click', e => { if (e.target === editSeatModal) closeEditSeat(); });

editSeatInput.addEventListener('keydown', e => {
  if (e.key === 'Enter') saveEditSeatBtn.click();
  if (e.key === 'Escape') closeEditSeat();
});

clearEditSeatBtn.addEventListener('click', () => {
  const studentName = editSeatNameEl.textContent || 'this student';
  if (!confirm(`Clear the seat assignment for ${studentName}?\n\nThe student stays in the exam list but their seat will be freed up so you can assign it to someone else.`)) return;
  if (!requireAuth('clear a seat')) return;

  const newVenueId = editSeatVenueSelect.value || null;
  clearEditSeatBtn.disabled = true;
  saveEditSeatBtn.disabled  = true;
  clearEditSeatBtn.textContent = 'Clearing…';
  editSeatError.style.display = 'none';

  try {
    const result = updateSeat(examId, editSeatStudentId, '', newVenueId);
    if (result && result.error) throw new Error(result.error);

    closeEditSeat();
    showToast(`Seat cleared for ${studentName}`, 'success');

  } catch (err) {
    editSeatError.textContent = err.message;
    editSeatError.style.display = 'block';
  } finally {
    clearEditSeatBtn.disabled = false;
    saveEditSeatBtn.disabled  = false;
    clearEditSeatBtn.textContent = '🧹 Clear Seat';
  }
});

saveEditSeatBtn.addEventListener('click', () => {
  const newSeat    = editSeatInput.value.trim().toUpperCase();
  const newVenueId = editSeatVenueSelect.value || null;
  if (!newSeat) {
    editSeatError.textContent = 'Please enter a seat (e.g. A3).';
    editSeatError.style.display = 'block';
    return;
  }

  if (!requireAuth('change a seat')) return;

  saveEditSeatBtn.disabled = true;
  saveEditSeatBtn.textContent = 'Saving…';
  editSeatError.style.display = 'none';

  try {
    const result = updateSeat(examId, editSeatStudentId, newSeat, newVenueId);

    if (result && result.error) throw new Error(result.error);

    closeEditSeat();
    const venueLabel = newVenueId ? (classroomMap.get(newVenueId)?.name || newVenueId) : '';
    showToast(venueLabel
      ? `Seat updated to ${newSeat} in ${venueLabel}`
      : `Seat updated to ${newSeat}`, 'success');

  } catch (err) {
    editSeatError.textContent = err.message;
    editSeatError.style.display = 'block';
  } finally {
    saveEditSeatBtn.disabled = false;
    saveEditSeatBtn.textContent = '✏️ Update';
  }
});


// ── Seating Optimisation ──────────────────────────────────
aiOptimizeBtn.addEventListener('click', () => {
  const coExams       = getCoExams();
  const totalStudents = exam.students.length + coExams.reduce((s, e) => s + e.students.length, 0);

  if (totalStudents === 0) {
    showToast('No students to optimise. Please add students first.', 'warning');
    return;
  }

  if (!requireAuth('optimise seating')) return;

  aiOptimizeBtn.disabled = true;
  aiOptimizeBtn.innerHTML = '<span class="spinner"></span> Optimising…';
  aiResult.style.display  = 'none';

  try {
    const data = optimizeSeating(examId);

    if (data.error) throw new Error(data.error);

    const sideBySide = data.sideBySide || [];
    const sideBySideHtml = (sideBySide.length ? `
        <div class="alert alert-warning" style="margin-top:8px; font-size:12px;">
          <strong>⚠ Same-module students are still seated side by side</strong> (room too full to separate them):
          <ul style="margin:6px 0 0 18px;">${sideBySide.map(w => `<li>${escHtml(w)}</li>`).join('')}</ul>
        </div>` : '') + ((data.disciplinary || []).length ? `
        <div class="alert alert-warning" style="margin-top:8px; font-size:12px;">
          <strong>🔒 Disciplinary students not on C1</strong> (more of them than rooms):
          <ul style="margin:6px 0 0 18px;">${data.disciplinary.map(w => `<li>${escHtml(w)}</li>`).join('')}</ul>
        </div>` : '');

    aiResult.style.display = 'block';
    aiResult.innerHTML = `
      <div class="ai-result-box">
        <div class="ai-result-title">${sideBySide.length ? '⚠️ Seating Optimised with warnings' : '✅ Seating Optimised'}</div>
        <p style="font-size:13px; color:#333; margin-bottom:8px;">${data.message}</p>
        <p style="font-size:12px; color:#555;">
          ${data.assignments.length} seat assignments applied. Students from different modules are now interleaved.
        </p>${sideBySideHtml}
      </div>`;

    if (sideBySide.length) showToast('Seating optimised, but some same-module students are side by side — see details', 'warning', 8000);
    else showToast('✓ Seating optimised successfully!', 'success');

  } catch (err) {
    aiResult.style.display = 'block';
    aiResult.innerHTML = `<div class="alert alert-error"><strong>Error:</strong> ${escHtml(err.message)}</div>`;
    showToast('Optimisation failed: ' + err.message, 'error');
  } finally {
    aiOptimizeBtn.disabled = false;
    aiOptimizeBtn.innerHTML = '🔀 Optimise Seating for All Exams in This Venue';
  }
});

// ── Delete All Students ───────────────────────────────────
deleteAllStudentsBtn.addEventListener('click', () => deleteAllModal.classList.remove('hidden'));
closeDeleteAllModal.addEventListener('click',  () => deleteAllModal.classList.add('hidden'));
cancelDeleteAllBtn.addEventListener('click',   () => deleteAllModal.classList.add('hidden'));
deleteAllModal.addEventListener('click', e => { if (e.target === deleteAllModal) deleteAllModal.classList.add('hidden'); });

confirmDeleteAllBtn.addEventListener('click', () => {
  if (!requireAuth('delete all students')) return;
  const result = clearStudents(examId);
  if (!result) { showToast('Failed to delete students.', 'error'); return; }
  exam = result;
  deleteAllModal.classList.add('hidden');
  renderStudentList();
  renderCoExamsInfo();
  showToast('All students deleted.', 'success');
});

// ── Init ──────────────────────────────────────────────────
if (examId) {
  setupFileUI(
    document.getElementById('fileStatusDot'),
    document.getElementById('fileStatusText'),
    document.getElementById('connectFileBtn'),
    document.getElementById('exportFileBtn')
  );

  // Reload when data is refreshed from file
  window.addEventListener('examsUpdated', loadAll);

  loadAll();
}
