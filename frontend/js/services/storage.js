/* ══════════════════════════════════════════════════════════
   EAU Exam Planner — Shared Storage Layer
   Replaces all /api/* fetch calls.
   Persistence: localStorage (instant) + File System Access
   API (auto-syncs back to data/exams.json when connected).
══════════════════════════════════════════════════════════ */

'use strict';

// ── Embedded classrooms data (static — never changes) ─────
const _CLASSROOMS_RAW = [
  {"id":"Exam_Hall_1","name":"Exam Hall 1","columns":["A","B","C","D","E","F","G","H","I","J","K"],"rows":[1,2,3,4,5,6,7,8,9,10,11]},
  {"id":"Exam_Hall_2","name":"Exam Hall 2","columnRows":{"A":[1,2,3,4,5,6,7,8,9,10,11,12],"B":[1,2,3,4,5,6,7,8,9,10,11,12],"C":[1,2,3,4,5,6,7,8,9,10,11,12],"D":[1,2,3,4,5,6,7,8,9,10,11,12],"E":[1,2,3,4,5,6,7,8],"F":[1,2,3,4,5,6,7,8],"G":[1,2,3,4,5,6,7,8],"H":[1,2,3,4,5,6,7,8],"I":[3,4,5,6],"J":[1,2,3,4,5,6],"K":[1,2,3,4]}},
  {"id":"G_08_10","name":"G08/10","columnRows":{"A":[1,2,3,4,5,6,9,10,11,12],"B":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"C":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"D":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"E":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"F":[1,2,3,4,5,6,8,9,10,11,12,13]}},
  {"id":"G_04_06","name":"G04/06","columnRows":{"A":[1,2,3,4,5,6,9,10,11,12],"B":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"C":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"D":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"E":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"F":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"G":[1,2,3,4,5,6,8,9,10,11,12,13]}},
  {"id":"G02","name":"G02","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G05","name":"G05","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G09","name":"G09","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G11","name":"G11","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G12","name":"G12","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G13","name":"G13","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G14","name":"G14","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G15","name":"G15","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G16","name":"G16","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G17","name":"G17","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G18","name":"G18","columns":["A","C","E"],"rows":[1,2,3,4,5]},
  {"id":"G19","name":"G19","columns":["A","C","E"],"rows":[1,2,3,4,5]},
  {"id":"G20","name":"G20","columns":["A","C","E"],"rows":[1,2,3,4,5]},
  {"id":"G21","name":"G21","columns":["A","C","E"],"rows":[1,2,3,4,5]},
  {"id":"G22","name":"G22","columns":["A","C","E"],"rows":[1,2,3,4,5]},
  {"id":"G23","name":"G23","columns":["A","C","E"],"rows":[1,2,3,4,5]},
  {"id":"G24","name":"G24","columns":["A","C","E"],"rows":[1,2,3,4,5]},
  {"id":"G25","name":"G25","columns":["A","C","E"],"rows":[1,2,3,4,5]},
  {"id":"G26","name":"G26","columns":["A","C","E"],"rows":[1,2,3,4,5]},
  {"id":"Lab_02","name":"Lab 02","columns":["A","C","F","H"],"rows":[1,2,3,4,5]},
  {"id":"Lab_03","name":"Lab 03","columns":["A","C","F","H"],"rows":[1,2,3,4,5]},
  {"id":"Lab_04","name":"Lab 04","columns":["A","C","F","H"],"rows":[1,2,3,4,5]},
  {"id":"Lab_05","name":"Lab 05","columns":["A","C","F","H"],"rows":[1,2,3,4,5]},
  {"id":"Lab_06","name":"Lab 06","columns":["A","C","F","H"],"rows":[1,2,3,4,5]},
  {"id":"Lab_07","name":"Lab 07","columns":["A","C","F","H"],"rows":[1,2,3,4,5]},
  {"id":"Lab_08","name":"Lab 08","columns":["A","C","F","H"],"rows":[1,2,3,4,5]},
  {"id":"F101","name":"F101","columns":["A","B","C","D","E","F","G"],"rows":[1,2,3,4,5,6]},
  {"id":"F16","name":"F16","columns":["A","C","E"],"rows":[1,2,3,4,5]},
  {"id":"MSTeam","name":"MSTeam","columns":[],"rows":[]},
  {"id":"Aerodynamics_Workshop","name":"Aerodynamics Workshop","columns":[],"rows":[]}
];

// ── Helpers ───────────────────────────────────────────────
function _computeSeats(c) {
  if (c.columnRows) return Object.values(c.columnRows).reduce((s, r) => s + r.length, 0);
  return (c.columns || []).length * (c.rows || []).length;
}

function getClassrooms() {
  return _CLASSROOMS_RAW.map(c => ({ ...c, totalSeats: _computeSeats(c) }));
}

function _genId() {
  if (crypto && crypto.randomUUID) return 'exam-' + crypto.randomUUID();
  return 'exam-' + 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
    const r = Math.random() * 16 | 0;
    return (c === 'x' ? r : (r & 0x3 | 0x8)).toString(16);
  });
}

function _getVenueIds(exam) {
  if (exam.venueIds && exam.venueIds.length) return exam.venueIds;
  if (exam.venueId) return [exam.venueId];
  return [];
}

function _generateAllSeats(classroom) {
  const seats = [];
  if (classroom.columnRows) {
    for (const [col, rows] of Object.entries(classroom.columnRows))
      for (const row of rows) seats.push(`${col}${row}`);
  } else {
    for (const col of classroom.columns)
      for (const row of classroom.rows) seats.push(`${col}${row}`);
  }
  return seats;
}

// ── Seating assignment (ported from server/routes/exams.js) ─
function _assignSeatsMultiVenue(exam, allExams) {
  const classrooms = getClassrooms();
  const venueIds   = _getVenueIds(exam);

  // Single O(E×S) pass to build taken-seat sets for all venues at once.
  // Previously this was O(V×E×S) — rebuilt inside the venue loop.
  const takenByVenue = new Map();
  for (const e of allExams) {
    if (e.id === exam.id || e.date !== exam.date) continue;
    if (e.startTime !== exam.startTime || e.endTime !== exam.endTime) continue;
    for (const s of e.students) {
      if (!s.seatAssigned) continue;
      const seatVenueId = s.venueId || e.venueId || null;
      if (!seatVenueId) continue;
      if (!takenByVenue.has(seatVenueId)) takenByVenue.set(seatVenueId, new Set());
      takenByVenue.get(seatVenueId).add(s.seatAssigned);
    }
  }

  // O(1) classroom lookup instead of O(C) .find() per venue
  const classroomMap = new Map(classrooms.map(c => [c.id, c]));

  const sorted = [...exam.students].sort((a, b) => {
    const la = (a.studentName || '').trim().split(' ').pop().toLowerCase();
    const lb = (b.studentName || '').trim().split(' ').pop().toLowerCase();
    return la.localeCompare(lb);
  });

  const validVenueIds = venueIds.filter(id => classroomMap.has(id));
  const result = [];

  if (validVenueIds.length === 0) {
    return sorted.map(s => ({ ...s, venueId: venueIds[0] || null, seatAssigned: null }));
  }

  // Distribute students evenly across venues.
  // First (n % v) venues get one extra student so no venue is more than 1 ahead.
  const n     = sorted.length;
  const v     = validVenueIds.length;
  const base  = Math.floor(n / v);
  const extra = n % v;
  const shares = validVenueIds.map((_, i) => base + (i < extra ? 1 : 0));

  let si = 0;
  for (let vi = 0; vi < validVenueIds.length; vi++) {
    const venueId  = validVenueIds[vi];
    const classroom = classroomMap.get(venueId);
    const taken    = takenByVenue.get(venueId) || new Set();
    const available = _generateAllSeats(classroom).filter(s => !taken.has(s));
    const share    = shares[vi];

    for (let k = 0, seati = 0; k < share && si < n; k++, si++, seati++) {
      result.push({ ...sorted[si], venueId, seatAssigned: seati < available.length ? available[seati] : null });
    }
  }

  // Safety: any students left over (all venues over capacity) → unassigned
  while (si < n) {
    result.push({ ...sorted[si], venueId: venueIds[0] || null, seatAssigned: null });
    si++;
  }

  return result;
}

// ── localStorage ──────────────────────────────────────────
const _LS_KEY = 'eau_exam_planner_v1';

function getExams() {
  try { return JSON.parse(localStorage.getItem(_LS_KEY) || '[]'); } catch { return []; }
}

function _saveExams(exams) {
  localStorage.setItem(_LS_KEY, JSON.stringify(exams));
  if (_SERVER_SYNC) _queueServerSave();   // auto-save to data/exams.json via local server
  else _syncToFile(exams);                // fire-and-forget write to connected file
  window.dispatchEvent(new CustomEvent('examsUpdated'));
}

// ── Local server auto-save ────────────────────────────────
// When the app is opened from the local Express server (npm start),
// data/exams.json is the source of truth: it is loaded on every page
// open and every change is written straight back to it.
const _SERVER_SYNC = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname);
const _UNSAVED_KEY = 'eau_exam_planner_unsaved';   // set while changes are not yet in the file
const _RETRY_MS    = 10000;

let _serverSaving  = false;
let _serverPending = false;
let _retryTimer    = null;

async function _queueServerSave() {
  localStorage.setItem(_UNSAVED_KEY, '1');
  if (_serverSaving) { _serverPending = true; return; }
  _serverSaving = true;
  clearTimeout(_retryTimer);
  try {
    do {
      _serverPending = false;
      // Always send the latest copy, so rapid edits collapse into one write
      const res = await fetch('/api/exams', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: localStorage.getItem(_LS_KEY) || '[]'
      });
      if (!res.ok) {
        const body = await res.json().catch(() => ({}));
        throw new Error(body.error || res.statusText);
      }
    } while (_serverPending);
    localStorage.removeItem(_UNSAVED_KEY);
    _setStatus('synced', '✓ Saved to exams.json');
  } catch {
    _setStatus('error', '⚠ Not saved — is the server running?');
    _retryTimer = setTimeout(_queueServerSave, _RETRY_MS);
  } finally {
    _serverSaving = false;
  }
}

async function _loadFromServer() {
  // Changes made while the server was down win over the file — push them first
  if (localStorage.getItem(_UNSAVED_KEY)) { await _queueServerSave(); return; }
  try {
    const res = await fetch('/api/exams', { cache: 'no-store' });
    if (!res.ok) throw new Error(res.statusText);
    const data = await res.json();
    if (!Array.isArray(data)) throw new Error('exams.json is not a list');
    const text = JSON.stringify(data);
    if (text !== localStorage.getItem(_LS_KEY)) {
      localStorage.setItem(_LS_KEY, text);
      window.dispatchEvent(new CustomEvent('examsUpdated'));
    }
    _setStatus('synced', '✓ Connected to exams.json');
  } catch {
    _setStatus('error', '⚠ Server offline — browser copy only');
  }
}

// ── File System Access API ────────────────────────────────
const _IDB_NAME  = 'EAUExamPlanner';
const _IDB_STORE = 'handles';
const _IDB_KEY   = 'examsFile';

let _fileHandle    = null;
let _needsPermBtn  = false;  // true when we have a handle but need permission

function _openIDB() {
  return new Promise((resolve, reject) => {
    const req = indexedDB.open(_IDB_NAME, 1);
    req.onupgradeneeded = e => e.target.result.createObjectStore(_IDB_STORE);
    req.onsuccess = e => resolve(e.target.result);
    req.onerror   = () => reject(req.error);
  });
}

async function _saveHandleIDB(handle) {
  try {
    const db = await _openIDB();
    const tx = db.transaction(_IDB_STORE, 'readwrite');
    tx.objectStore(_IDB_STORE).put(handle, _IDB_KEY);
    await new Promise((res, rej) => { tx.oncomplete = res; tx.onerror = rej; });
  } catch {}
}

async function _getHandleIDB() {
  try {
    const db = await _openIDB();
    return new Promise(resolve => {
      const req = db.transaction(_IDB_STORE).objectStore(_IDB_STORE).get(_IDB_KEY);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror   = () => resolve(null);
    });
  } catch { return null; }
}

async function _syncToFile(exams) {
  if (!_fileHandle) return;
  try {
    if (await _fileHandle.queryPermission({ mode: 'readwrite' }) !== 'granted') return;
    const writable = await _fileHandle.createWritable();
    await writable.write(JSON.stringify(exams, null, 2));
    await writable.close();
    _setStatus('synced', '✓ Synced with file');
  } catch {}
}

// Status UI
let _statusDot  = null;
let _statusText = null;
let _connectBtn = null;
let _statusFile = null;
let _lastStatus = null;

function _setStatus(state, text) {
  _lastStatus = [state, text];
  if (_statusDot)  { _statusDot.className = 'file-dot file-dot-' + state; }
  if (_statusText) { _statusText.textContent = text; }
  if (_connectBtn) {
    if (_SERVER_SYNC) {
      _connectBtn.textContent = '🔄 Reload from exams.json';
    } else if (state === 'needs-perm') {
      _connectBtn.textContent = '🔑 Reconnect to file';
    } else if (state === 'synced') {
      _connectBtn.textContent = '📂 Change file';
    } else {
      _connectBtn.textContent = '📂 Connect exams.json';
    }
  }
  if (_statusFile) {
    const name = _SERVER_SYNC ? 'frontend/data/exams.json'
      : (_fileHandle && _fileHandle.name) ? _fileHandle.name : '';
    _statusFile.textContent = name;
    _statusFile.style.display = name ? '' : 'none';
  }
}

// Called once on page load to wire up sidebar elements
function setupFileUI(dotEl, textEl, connectEl, exportEl) {
  _statusDot  = dotEl;
  _statusText = textEl;
  _connectBtn = connectEl;
  _statusFile = document.getElementById('filePathText');
  if (exportEl) exportEl.addEventListener('click', exportJsonFile);
  if (connectEl) connectEl.addEventListener('click', handleConnectClick);
  // Keep whatever status the load already reached (it may finish before the page wires up)
  if (_lastStatus) _setStatus(..._lastStatus);
  else _setStatus('none', 'Not connected');
}

async function handleConnectClick() {
  if (_SERVER_SYNC) { await _loadFromServer(); return; }
  if (!window.showOpenFilePicker) {
    // Fallback for browsers without File System Access API
    importJsonFile(() => {
      _setStatus('none', 'Imported (local only)');
      window.dispatchEvent(new CustomEvent('examsUpdated'));
    });
    return;
  }
  if (_needsPermBtn) {
    await reconnectFile();
  } else {
    await connectToFile();
  }
}

// Try to restore handle on page load (no user gesture needed for queryPermission)
async function _tryRestoreHandle() {
  if (!window.showOpenFilePicker) { _setStatus('none', 'Local storage only'); return; }
  const handle = await _getHandleIDB();
  if (!handle) { _setStatus('none', 'Not connected'); return; }

  const perm = await handle.queryPermission({ mode: 'readwrite' });
  if (perm === 'granted') {
    _fileHandle = handle;
    _needsPermBtn = false;
    try {
      const file = await handle.getFile();
      const text = await file.text();
      const data = JSON.parse(text);
      localStorage.setItem(_LS_KEY, JSON.stringify(data));
      window.dispatchEvent(new CustomEvent('examsUpdated'));
    } catch {}
    _setStatus('synced', '✓ Synced with file');
  } else {
    _needsPermBtn = true;
    _setStatus('needs-perm', 'Click to reconnect');
  }
}

// Connect to a new file (requires user gesture)
async function connectToFile() {
  if (!window.showOpenFilePicker) {
    alert('File System Access API not supported.\nUse Import/Export buttons instead.');
    return false;
  }
  try {
    const [handle] = await window.showOpenFilePicker({
      types: [{ description: 'JSON files', accept: { 'application/json': ['.json'] } }],
      excludeAcceptAllOption: true,
      multiple: false
    });
    const perm = await handle.requestPermission({ mode: 'readwrite' });
    if (perm !== 'granted') { alert('Read-write permission is required to save.'); return false; }

    const file = await handle.getFile();
    const text = await file.text();
    const data = JSON.parse(text);
    localStorage.setItem(_LS_KEY, JSON.stringify(data));

    _fileHandle   = handle;
    _needsPermBtn = false;
    await _saveHandleIDB(handle);
    _setStatus('synced', '✓ Synced with file');
    window.dispatchEvent(new CustomEvent('examsUpdated'));
    return true;
  } catch (e) {
    if (e.name !== 'AbortError') alert('Could not connect: ' + e.message);
    return false;
  }
}

// Re-request permission on an existing stored handle
async function reconnectFile() {
  const handle = await _getHandleIDB();
  if (!handle) { return connectToFile(); }
  try {
    const perm = await handle.requestPermission({ mode: 'readwrite' });
    if (perm !== 'granted') return false;
    _fileHandle   = handle;
    _needsPermBtn = false;
    const file = await handle.getFile();
    const text = await file.text();
    const data = JSON.parse(text);
    localStorage.setItem(_LS_KEY, JSON.stringify(data));
    _setStatus('synced', '✓ Synced with file');
    window.dispatchEvent(new CustomEvent('examsUpdated'));
    return true;
  } catch { return false; }
}

// Manual import from a picked file (fallback when FSA not available)
function importJsonFile(callback) {
  const input = document.createElement('input');
  input.type   = 'file';
  input.accept = '.json,application/json';
  input.onchange = e => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        const data = JSON.parse(ev.target.result);
        localStorage.setItem(_LS_KEY, JSON.stringify(data));
        _setStatus('none', 'Imported (local only)');
        callback && callback();
      } catch (err) { alert('Invalid JSON file: ' + err.message); }
    };
    reader.readAsText(file);
  };
  input.click();
}

// Download current data as exams.json
function exportJsonFile() {
  const exams = getExams();
  const blob  = new Blob([JSON.stringify(exams, null, 2)], { type: 'application/json' });
  const a     = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = 'exams.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  URL.revokeObjectURL(a.href);
}

// ── CRUD — Exams ──────────────────────────────────────────

function getExam(id) {
  return getExams().find(e => e.id === id) || null;
}

function createExam(payload) {
  const exams    = getExams();
  const venueIds = Array.isArray(payload.venueIds) ? payload.venueIds
                 : (payload.venueId ? [payload.venueId] : []);
  const exam = {
    id:             _genId(),
    moduleCode:     payload.moduleCode     || '',
    moduleName:     payload.moduleName     || '',
    examName:       payload.examName       || 'Final',
    semester:       payload.semester       || '',
    date:           payload.date           || '',
    startTime:      payload.startTime      || '',
    endTime:        payload.endTime        || '',
    instructorName: payload.instructorName || '',
    invigilatorName:payload.invigilatorName|| '',
    venueIds,
    venueId:        venueIds[0]            || '',
    programs:       Array.isArray(payload.programs) ? payload.programs : (payload.program ? [payload.program] : []),
    students:       [],
    createdAt:      new Date().toISOString()
  };
  exams.push(exam);
  _saveExams(exams);
  return exam;
}

function updateExam(id, payload) {
  const exams = getExams();
  const idx   = exams.findIndex(e => e.id === id);
  if (idx === -1) return null;
  const cur      = exams[idx];
  const venueIds = Array.isArray(payload.venueIds) ? payload.venueIds
                 : (cur.venueIds || (cur.venueId ? [cur.venueId] : []));
  const updated  = {
    ...cur,
    moduleCode:      payload.moduleCode      ?? cur.moduleCode,
    moduleName:      payload.moduleName      ?? cur.moduleName,
    examName:        payload.examName        ?? cur.examName,
    semester:        payload.semester        ?? cur.semester,
    date:            payload.date            ?? cur.date,
    startTime:       payload.startTime       ?? cur.startTime,
    endTime:         payload.endTime         ?? cur.endTime,
    instructorName:  payload.instructorName  ?? cur.instructorName,
    invigilatorName: payload.invigilatorName ?? cur.invigilatorName,
    venueIds,
    venueId:         venueIds[0]             || '',
    programs:        Array.isArray(payload.programs) ? payload.programs : (payload.program ? [payload.program] : (Array.isArray(cur.programs) ? cur.programs : (cur.program ? [cur.program] : [])))
  };
  // Venues assigned for the first time (exam was created without one) →
  // seat the students already imported.
  if (_getVenueIds(cur).length === 0 && venueIds.length > 0 && (updated.students || []).length > 0) {
    updated.students = _assignSeatsMultiVenue(updated, exams);
  }
  exams[idx] = updated;
  _saveExams(exams);
  return updated;
}

function deleteExam(id) {
  const exams = getExams();
  const idx   = exams.findIndex(e => e.id === id);
  if (idx === -1) return false;
  exams.splice(idx, 1);
  _saveExams(exams);
  return true;
}

function deleteAllExams() {
  const count = getExams().length;
  _saveExams([]);
  return count;
}

// ── CRUD — Students ───────────────────────────────────────

function saveStudents(examId, students) {
  const exams = getExams();
  const idx   = exams.findIndex(e => e.id === examId);
  if (idx === -1) return null;
  const exam  = exams[idx];
  exam.students = students.map(s => ({
    studentId:    s.studentId,
    studentName:  s.studentName,
    seatAssigned: null,
    venueId:      null
  }));
  exam.students = _assignSeatsMultiVenue(exam, exams);
  exams[idx] = exam;
  _saveExams(exams);
  return exam;
}

// Append new students, deduping by studentId. Existing seat assignments are
// preserved untouched — new students are added with seatAssigned=null and
// only get seats when the user clicks Optimise Seating (which re-runs the
// alternate-column assignment over the full list).
function addStudents(examId, students) {
  const exams = getExams();
  const idx   = exams.findIndex(e => e.id === examId);
  if (idx === -1) return null;
  const exam  = exams[idx];
  const existing = exam.students || [];
  const existingIds = new Set(existing.map(s => s.studentId));

  const fresh = [];
  let skipped = 0;
  for (const s of students) {
    if (existingIds.has(s.studentId)) { skipped++; continue; }
    existingIds.add(s.studentId);
    fresh.push({
      studentId:    s.studentId,
      studentName:  s.studentName,
      seatAssigned: null,
      venueId:      null
    });
  }

  if (fresh.length === 0) {
    return { exam, addedCount: 0, skippedCount: skipped };
  }

  exam.students = [...existing, ...fresh];
  exams[idx] = exam;
  _saveExams(exams);
  return { exam, addedCount: fresh.length, skippedCount: skipped };
}

function updateSeat(examId, studentId, newSeat, newVenueId) {
  const exams = getExams();
  const idx   = exams.findIndex(e => e.id === examId);
  if (idx === -1) return { error: 'Exam not found' };
  const exam  = exams[idx];
  const si    = exam.students.findIndex(s => s.studentId === studentId);
  if (si === -1) return { error: 'Student not found' };

  const examVenueIds = _getVenueIds(exam);
  const clearSeat = newSeat === null || newSeat === undefined || newSeat === '';

  if (newVenueId && !examVenueIds.includes(newVenueId)) {
    return { error: `Venue ${newVenueId} is not assigned to this exam` };
  }

  // Clearing the seat frees it up for another student. Keep the student
  // in the exam roster but null out the seat assignment.
  if (clearSeat) {
    exam.students[si].seatAssigned = null;
    if (newVenueId) exam.students[si].venueId = newVenueId;
    exams[idx] = exam;
    _saveExams(exams);
    return exam;
  }

  const venueId = newVenueId || exam.students[si].venueId || examVenueIds[0];

  // Only consider exams in the same venue AND same time slot. Two exams in
  // the same venue at different times can reuse seat numbers (the room turns
  // over between sessions). Matches the filter used by _assignSeatsMultiVenue.
  const conflict = exams.find(e => {
    const evids = _getVenueIds(e);
    if (!evids.includes(venueId)) return false;
    if (e.date !== exam.date) return false;
    if (e.startTime !== exam.startTime || e.endTime !== exam.endTime) return false;
    return e.students.some(s => {
      if (e.id === examId && s.studentId === studentId) return false;
      return s.seatAssigned === newSeat && s.venueId === venueId;
    });
  });
  if (conflict) return { error: `Seat ${newSeat} is already assigned to another student in this venue at this time` };

  exam.students[si].seatAssigned = newSeat;
  exam.students[si].venueId      = venueId;
  exams[idx] = exam;
  _saveExams(exams);
  return exam;
}

function removeStudent(examId, studentId) {
  const exams  = getExams();
  const idx    = exams.findIndex(e => e.id === examId);
  if (idx === -1) return null;
  const exam   = exams[idx];
  const before = exam.students.length;
  exam.students = exam.students.filter(s => s.studentId !== studentId);
  if (exam.students.length === before) return null;
  if (_getVenueIds(exam).length > 0) exam.students = _assignSeatsMultiVenue(exam, exams);
  exams[idx] = exam;
  _saveExams(exams);
  return exam;
}

function clearStudents(examId) {
  const exams = getExams();
  const idx   = exams.findIndex(e => e.id === examId);
  if (idx === -1) return null;
  exams[idx].students = [];
  _saveExams(exams);
  return exams[idx];
}

// Toggle the attendance-warning flag on a single student.
// The student keeps their seat assignment — the flag only changes how the
// student is rendered: the attendance sheet shows "Attendance Warning" in
// the signature column (red), and the seating plan filters them out.
function toggleAttendanceWarning(examId, studentId) {
  const exams = getExams();
  const idx   = exams.findIndex(e => e.id === examId);
  if (idx === -1) return { error: 'Exam not found' };
  const exam  = exams[idx];
  const si    = exam.students.findIndex(s => s.studentId === studentId);
  if (si === -1) return { error: 'Student not found' };

  exam.students[si] = {
    ...exam.students[si],
    attendanceWarning: !exam.students[si].attendanceWarning
  };
  exams[idx] = exam;
  _saveExams(exams);
  return exam;
}

// ── Seating optimisation ──────────────────────────────────
// Venues whose physical layout already enforces separation (e.g. columns are
// already A,C,E) — skip the alternate-column stride so all columns are used.
const _NO_ALTERNATE_VENUES = new Set([
  'G19','G20','G21','G22','G23','G24','G25','G26','F16','MSTeam','Aerodynamics_Workshop'
]);

// Exams optimised together with `exam`: same module code, date and time slot,
// AND sharing at least one venue (program-split entries of one sitting).
// Same-code exams in different rooms (e.g. separate sections) stay separate.
function _moduleGroup(exams, exam) {
  const key    = exam.moduleCode || exam.id;
  const venues = new Set(_getVenueIds(exam));
  return exams.filter(e =>
    e.id === exam.id || (
      (e.moduleCode || e.id) === key &&
      e.date      === exam.date      &&
      e.startTime === exam.startTime &&
      e.endTime   === exam.endTime   &&
      _getVenueIds(e).some(v => venues.has(v))
    )
  );
}

function optimizeSeating(examId) {
  const exams  = getExams();
  const result = _optimizeSeatingIn(exams, examId);
  if (result.success) _saveExams(exams);
  return result;
}

// Core of optimizeSeating: mutates `exams` in place and does NOT save, so
// optimizeAllSeating can run many passes and save once at the end.
function _optimizeSeatingIn(exams, examId) {
  const classrooms   = getClassrooms();
  const examIdx      = exams.findIndex(e => e.id === examId);
  if (examIdx === -1) return { error: 'Exam not found' };

  const exam         = exams[examIdx];
  const venueIds     = _getVenueIds(exam);
  if (venueIds.length === 0) return { error: 'No venue assigned' };

  const classroomMap = new Map(classrooms.map(c => [c.id, c]));
  const examIndexMap = new Map(exams.map((ex, i) => [ex.id, i]));
  const validVenueIds = venueIds.filter(id => classroomMap.has(id));
  if (validVenueIds.length === 0) return { error: 'Venue not found' };

  // Per-venue map (seat → module) of seats locked by other exams that overlap
  // this exam's time window but are NOT co-exams (different start/end). Co-exams
  // are re-distributed together below; non-co-exam overlaps must be respected
  // so optimize never overwrites their existing seat assignments.
  const blockedByVenue = new Map();
  for (const e of exams) {
    if (e.id === exam.id) continue;
    if (e.date !== exam.date) continue;
    const sameSlot = e.startTime === exam.startTime && e.endTime === exam.endTime;
    if (sameSlot) continue; // handled by the co-exam interleaving path
    // String compare works for HH:MM. Half-open overlap on the same date.
    const overlaps = e.startTime < exam.endTime && exam.startTime < e.endTime;
    if (!overlaps) continue;
    for (const s of e.students) {
      if (!s.seatAssigned) continue;
      const seatVenueId = s.venueId || e.venueId || null;
      if (!seatVenueId || !validVenueIds.includes(seatVenueId)) continue;
      if (!blockedByVenue.has(seatVenueId)) blockedByVenue.set(seatVenueId, new Map());
      blockedByVenue.get(seatVenueId).set(s.seatAssigned, e.moduleCode || e.id);
    }
  }

  // Collect ALL students from this module (merges program-split entries).
  // Sort alphabetically by last name — venue assignment is redone from scratch
  // so the current venueId on each student is intentionally ignored here.
  const thisModuleKey   = exam.moduleCode || exam.id;
  const thisModuleExams = _moduleGroup(exams, exam);
  const thisGroupIds    = new Set(thisModuleExams.map(e => e.id));
  const allModuleStudents = thisModuleExams
    .flatMap(e => e.students.map(s => ({ ...s, examId: e.id })))
    .sort((a, b) => (a.studentName || '').localeCompare(b.studentName || ''));

  const n = allModuleStudents.length;
  if (n === 0) return { error: 'No students to optimise' };

  // Evenly distribute this module's students across venues (same logic as _assignSeatsMultiVenue).
  // First (n % v) venues get one extra student.
  const v     = validVenueIds.length;
  const base  = Math.floor(n / v);
  const extra = n % v;
  const shares = validVenueIds.map((_, i) => base + (i < extra ? 1 : 0));

  const allAssignments = [];
  const venueErrors    = [];

  let studentOffset = 0;
  for (let vi = 0; vi < validVenueIds.length; vi++) {
    const venueId   = validVenueIds[vi];
    const classroom = classroomMap.get(venueId);
    const share     = shares[vi];

    // This module's slice for this venue
    const thisVenueStudents = allModuleStudents.slice(studentOffset, studentOffset + share);
    studentOffset += share;

    // Other modules already assigned to this venue (for interleaving).
    // Their venueId is trusted as-is — they're managed by their own optimize call.
    const otherQueues = new Map();
    for (const e of exams) {
      if (thisGroupIds.has(e.id)) continue;
      const mKey = e.moduleCode || e.id;
      if (!_getVenueIds(e).includes(venueId)) continue;
      if (e.date !== exam.date || e.startTime !== exam.startTime || e.endTime !== exam.endTime) continue;
      // Students with no room yet (e.g. added after the last optimise) belong
      // to their exam's first venue — include them so they get a seat too.
      const homeVenue = _getVenueIds(e)[0];
      const vStudents = e.students
        .filter(s => s.venueId === venueId || (!s.venueId && venueId === homeVenue))
        .map(s => ({ ...s, examId: e.id }));
      if (!vStudents.length) continue;
      if (!otherQueues.has(mKey)) otherQueues.set(mKey, []);
      otherQueues.get(mKey).push(...vStudents);
    }
    for (const q of otherQueues.values()) {
      q.sort((a, b) => (a.studentName || '').localeCompare(b.studentName || ''));
    }

    // Build queue list: sort all modules by student count descending so the
    // largest module gets the lowest column index (most columns when uneven).
    // Each queue carries its module key so neighbours can be compared.
    const allQueues = [];
    if (thisVenueStudents.length > 0) allQueues.push(Object.assign(thisVenueStudents, { mKey: thisModuleKey }));
    for (const [mKey, q] of otherQueues) allQueues.push(Object.assign(q, { mKey }));
    const queues = allQueues.sort((a, b) => b.length - a.length);
    if (queues.length === 0) continue;

    const blocked      = blockedByVenue.get(venueId) || new Map();
    const totalInVenue = queues.reduce((s, q) => s + q.length, 0);
    const allSeatsRaw  = _generateAllSeats(classroom);
    const allSeats     = allSeatsRaw.filter(s => !blocked.has(s));
    if (totalInVenue > allSeats.length) {
      const blockedNote = blocked.size ? ` (${blocked.size} blocked by overlapping exam)` : '';
      venueErrors.push(`${classroom.name}: ${totalInVenue} students, ${allSeats.length} seats${blockedNote}`);
      continue;
    }

    const columns       = classroom.columnRows ? Object.keys(classroom.columnRows) : classroom.columns;
    const skipAlternate = _NO_ALTERNATE_VENUES.has(venueId);
    const rowsOf        = col => classroom.columnRows ? classroom.columnRows[col] : classroom.rows;

    // Free (non-blocked) seats of the given columns, column-major order.
    const buildAllSeats = (cols) => {
      const seats = [];
      for (const col of cols) {
        for (const row of rowsOf(col)) {
          const seat = `${col}${row}`;
          if (!blocked.has(seat)) seats.push(seat);
        }
      }
      return seats;
    };

    // Pick `count` free seats spread evenly over `cols`, so a small group in
    // a big room is not packed to one side: each column gets a share in
    // proportion to its free seats (largest remainder), and within a column
    // the chosen rows are spaced evenly from the front. Column-major order.
    const spreadSeats = (cols, count) => {
      const free  = cols.map(col => buildAllSeats([col]));
      const total = free.reduce((s, f) => s + f.length, 0);
      if (count >= total) return free.flat();
      const exact  = free.map(f => count * f.length / total);
      const quotas = exact.map(Math.floor);
      let rest = count - quotas.reduce((s, q) => s + q, 0);
      const byRemainder = exact.map((x, i) => [x - Math.floor(x), i]).sort((a, b) => b[0] - a[0]);
      for (let k = 0; rest > 0; k++, rest--) quotas[byRemainder[k % byRemainder.length][1]]++;
      return free.flatMap((f, i) => {
        const q = Math.min(quotas[i], f.length);
        return Array.from({ length: q }, (_, k) => f[Math.floor(k * f.length / q)]);
      });
    };

    // A plan is a list of { student, seat }. Queues are alphabetical and
    // seats column-major, so each module stays in name order front to back.
    const planSequential = (qIdx, seatList, ptr, plan) => {
      for (const seat of seatList) {
        if (ptr[qIdx] >= queues[qIdx].length) break;
        plan.push({ student: queues[qIdx][ptr[qIdx]++], seat, mKey: queues[qIdx].mKey });
      }
    };

    // Overflow: any student the rule could not place goes to any free seat
    // (the side-by-side check reports the resulting pairs). Without this,
    // leftovers would keep a stale seatAssigned and could collide.
    const planOverflow = (ptr, plan) => {
      const used = new Set(plan.map(p => p.seat));
      const remaining = allSeats.filter(s => !used.has(s));
      for (let qi = 0; qi < queues.length; qi++) {
        const before = plan.length;
        planSequential(qi, remaining, ptr, plan);
        remaining.splice(0, plan.length - before);
      }
    };

    // Rule: never seat a student directly beside (same row, neighbouring
    // column) a student of the same module — including students of
    // overlapping exams already locked in this venue. Walk `seatList` column
    // by column, front to back. Each seat keeps the module of the previous
    // seat in its column when allowed (tidy column blocks); otherwise it takes
    // the module with the most students left. A seat where no module is
    // allowed stays empty.
    const planNeighbourRule = (seatList) => {
      const ptr  = queues.map(() => 0);
      const plan = [];
      const seatModule = new Map(blocked);   // seat → module key
      const wanted = new Set(seatList);
      for (let ci = 0; ci < columns.length; ci++) {
        const col  = columns[ci];
        const prev = ci > 0 ? columns[ci - 1] : null;
        let above = -1;
        for (const row of rowsOf(col)) {
          const seat = `${col}${row}`;
          if (blocked.has(seat)) { above = -1; continue; }
          if (!wanted.has(seat)) continue;
          const leftModule = prev ? seatModule.get(`${prev}${row}`) : undefined;
          const allowed = qi => ptr[qi] < queues[qi].length && queues[qi].mKey !== leftModule;
          let pick = above >= 0 && allowed(above) ? above : -1;
          if (pick < 0) {
            for (let qi = 0; qi < queues.length; qi++) {
              if (!allowed(qi)) continue;
              const left = queues[qi].length - ptr[qi];
              if (pick < 0 || left > queues[pick].length - ptr[pick]) pick = qi;
            }
          }
          if (pick >= 0) {
            plan.push({ student: queues[pick][ptr[pick]++], seat, mKey: queues[pick].mKey });
            seatModule.set(seat, queues[pick].mKey);
          }
          above = pick;
        }
      }
      planOverflow(ptr, plan);
      return plan;
    };

    // Column split: put every module wholly on the even or the odd columns,
    // choosing the split whose fuller side is least full, then spread each
    // side over its columns (modules one after another, in name order).
    // Returns null when no split fits.
    const planColumnSplit = () => {
      const evenCols = columns.filter((_, ci) => ci % 2 === 0);
      const oddCols  = columns.filter((_, ci) => ci % 2 === 1);
      const evenCap  = buildAllSeats(evenCols).length;
      const oddCap   = buildAllSeats(oddCols).length;
      if (!evenCap || !oddCap || queues.length > 12) return null;
      let best = null;
      for (let mask = 0; mask < (1 << queues.length); mask++) {
        let evenLoad = 0, oddLoad = 0;
        queues.forEach((q, qi) => { if (mask & (1 << qi)) oddLoad += q.length; else evenLoad += q.length; });
        if (evenLoad > evenCap || oddLoad > oddCap) continue;
        const fullness = Math.max(evenLoad / evenCap, oddLoad / oddCap);
        if (!best || fullness < best.fullness) best = { mask, evenLoad, oddLoad, fullness };
      }
      if (!best) return null;
      const ptr  = queues.map(() => 0);
      const plan = [];
      const fillSide = (cols, load, onOdd) => {
        const seats = spreadSeats(cols, load);
        let used = 0;
        queues.forEach((q, qi) => {
          if (Boolean(best.mask & (1 << qi)) !== onOdd) return;
          const before = plan.length;
          planSequential(qi, seats.slice(used), ptr, plan);
          used += plan.length - before;
        });
      };
      fillSide(evenCols, best.evenLoad, false);
      fillSide(oddCols,  best.oddLoad,  true);
      planOverflow(ptr, plan);
      return plan;
    };

    // Same-module side-by-side pairs a plan would create (blocked seats included).
    const countPairs = (plan) => {
      const seatModule = new Map(blocked);
      for (const p of plan) seatModule.set(p.seat, p.mKey);
      let pairs = 0;
      for (let ci = 1; ci < columns.length; ci++) {
        for (const row of rowsOf(columns[ci])) {
          const m = seatModule.get(`${columns[ci]}${row}`);
          if (m && seatModule.get(`${columns[ci - 1]}${row}`) === m) pairs++;
        }
      }
      return pairs;
    };

    let plan;
    if (queues.length === 1) {
      // ── Single module ────────────────────────────────────────
      // Use alternate columns (A, C, E …), spread evenly across all of them;
      // spill into the in-between columns only if the room is too full.
      const altCols    = skipAlternate ? columns : columns.filter((_, ci) => ci % 2 === 0);
      const nonAltCols = skipAlternate ? []      : columns.filter((_, ci) => ci % 2 === 1);
      const ptr = [0];
      plan = [];
      planSequential(0, spreadSeats(altCols, totalInVenue), ptr, plan);
      planSequential(0, buildAllSeats(nonAltCols), ptr, plan);

      // When an overlapping exam already occupies seats here, its students can
      // act as separators: try the neighbour rule too and keep whichever
      // layout leaves the fewest same-module side-by-side pairs.
      if (!skipAlternate && blocked.size) {
        for (const alt of [planNeighbourRule(spreadSeats(columns, totalInVenue)), planNeighbourRule(allSeats)]) {
          if (countPairs(alt) < countPairs(plan)) plan = alt;
        }
      }

    } else if (skipAlternate) {
      // ── Exempt venues (G19–G26 …) ────────────────────────────
      // Physical layout already provides column separation; interleave
      // modules seat by seat over a spread-out set of seats.
      const ptr = queues.map(() => 0);
      plan = [];
      let qi = 0;
      for (const seat of spreadSeats(columns, totalInVenue)) {
        let tries = 0;
        while (tries < queues.length && ptr[qi] >= queues[qi].length) {
          qi = (qi + 1) % queues.length;
          tries++;
        }
        if (tries === queues.length) break;
        plan.push({ student: queues[qi][ptr[qi]++], seat, mKey: queues[qi].mKey });
        qi = (qi + 1) % queues.length;
      }
      planOverflow(ptr, plan);

    } else {
      // ── Multiple modules, normal venue ───────────────────────
      // Candidates, best first on ties:
      //   1. Column split — give each module either the even (A, C, E …) or
      //      odd (B, D, F …) columns, then spread each side over its columns.
      //      Neighbouring columns then always hold different modules.
      //   2. Spread seats over the whole room + neighbour rule.
      //   3. Packed (front-first) + neighbour rule — for very full rooms.
      // The one with the fewest same-module side-by-side pairs wins.
      const candidates = [];
      const split = planColumnSplit();
      if (split) candidates.push(split);
      candidates.push(planNeighbourRule(spreadSeats(columns, totalInVenue)));
      candidates.push(planNeighbourRule(allSeats));
      plan = candidates.reduce((best, c) => countPairs(c) < countPairs(best) ? c : best);
    }

    for (const p of plan) {
      allAssignments.push({ examId: p.student.examId, studentId: p.student.studentId, seat: p.seat, venueId });
    }
  }

  if (allAssignments.length === 0) {
    return { error: venueErrors.length ? venueErrors.join('; ') : 'No students to optimise' };
  }

  // Apply: update seatAssigned + venueId for every student that received an assignment.
  // Students in involved exams whose seat lives in one of THIS optimize call's
  // venues but who didn't get a fresh assignment have their seat cleared, so
  // stale assignments can't collide with newly placed students.
  const assignmentMap   = new Map(allAssignments.map(a => [`${a.examId}::${a.studentId}`, a]));
  const involvedExamIds = new Set(allAssignments.map(a => a.examId));
  const venueIdSet      = new Set(validVenueIds);

  for (const eid of involvedExamIds) {
    const eIdx = examIndexMap.get(eid);
    if (eIdx === undefined) continue;
    exams[eIdx].students = exams[eIdx].students.map(student => {
      const asgn = assignmentMap.get(`${eid}::${student.studentId}`);
      if (asgn) return { ...student, seatAssigned: asgn.seat, venueId: asgn.venueId };
      if (student.venueId && venueIdSet.has(student.venueId)) {
        return { ...student, seatAssigned: '', venueId: '' };
      }
      return student;
    }).sort((a, b) => {
      // Sort by venue order first, then by seat within each venue
      const viA = validVenueIds.indexOf(a.venueId), viB = validVenueIds.indexOf(b.venueId);
      if (viA !== viB) return (viA === -1 ? 999 : viA) - (viB === -1 ? 999 : viB);
      const sA = a.seatAssigned || '', sB = b.seatAssigned || '';
      const colA = sA.charAt(0), colB = sB.charAt(0);
      const rowA = parseInt(sA.slice(1)) || 0, rowB = parseInt(sB.slice(1)) || 0;
      if (colA !== colB) return colA.localeCompare(colB);
      return rowA - rowB;
    });
  }

  const sideBySide = _sideBySideWarnings(
    _findSideBySide(exams, exam.date, exam.startTime, exam.endTime, validVenueIds)
  );

  const warnSuffix = venueErrors.length ? ` (warnings: ${venueErrors.join('; ')})` : '';
  return {
    success: true,
    message: `Seating optimized across ${validVenueIds.length} venue(s) — ${allAssignments.length} students redistributed evenly and seated in alternate columns${warnSuffix}`,
    assignments: allAssignments,
    venueErrors,
    sideBySide
  };
}

// Same-module students seated directly beside each other (same row,
// neighbouring columns) in the given venues, across every exam overlapping
// the slot. Venues in _NO_ALTERNATE_VENUES are skipped — their columns are
// physically separated already.
function _findSideBySide(exams, date, startTime, endTime, venueIds) {
  const classroomMap = new Map(getClassrooms().map(c => [c.id, c]));
  const pairs = [];
  for (const venueId of venueIds) {
    const room = classroomMap.get(venueId);
    if (!room || _NO_ALTERNATE_VENUES.has(venueId)) continue;
    const seatModule = new Map();
    for (const e of exams) {
      if (e.date !== date || !(e.startTime < endTime && startTime < e.endTime)) continue;
      for (const s of e.students || []) {
        if (s.venueId === venueId && s.seatAssigned) seatModule.set(s.seatAssigned, e.moduleCode || e.id);
      }
    }
    const cols = room.columnRows ? Object.keys(room.columnRows) : room.columns;
    for (let ci = 1; ci < cols.length; ci++) {
      const rows = room.columnRows ? room.columnRows[cols[ci]] : room.rows;
      for (const row of rows) {
        const left  = `${cols[ci - 1]}${row}`;
        const right = `${cols[ci]}${row}`;
        const m = seatModule.get(right);
        if (m && seatModule.get(left) === m) {
          pairs.push({ date, venueId, venueName: room.name, module: m, seats: `${left}/${right}` });
        }
      }
    }
  }
  return pairs;
}

// One readable line per venue + module, e.g. "G08/10 — EAE2810 side by side at D6/E6, D7/E7"
function _sideBySideWarnings(pairs, withDate) {
  const byKey = new Map();
  for (const p of pairs) {
    const key = `${withDate ? p.date + ' ' : ''}${p.venueName} — ${p.module}`;
    if (!byKey.has(key)) byKey.set(key, []);
    byKey.get(key).push(p.seats);
  }
  return [...byKey].map(([key, seats]) => `${key} side by side at ${seats.join(', ')}`);
}

// Optimise every exam on every day in every venue in one go.
// Runs the per-module optimiser once per module group (see _moduleGroup),
// in chronological order. Each pass re-lays out every venue it touches
// (including other modules already seated there), so after all passes every
// venue/slot is consistently interleaved. Saves once at the end.
function optimizeAllSeating() {
  const exams = getExams();

  const groups  = [];
  const covered = new Set();
  for (const e of exams) {
    if (covered.has(e.id)) continue;
    if (!e.students || e.students.length === 0) continue;
    if (_getVenueIds(e).length === 0) continue;
    _moduleGroup(exams, e).forEach(g => covered.add(g.id));
    groups.push(e);
  }
  if (groups.length === 0) return { error: 'No exams with students and venues to optimise' };

  const ordered = groups.sort((a, b) =>
    (a.date || '').localeCompare(b.date || '') ||
    (a.startTime || '').localeCompare(b.startTime || '') ||
    (a.moduleCode || '').localeCompare(b.moduleCode || '')
  );

  let optimised = 0;
  const failures = [];
  const warnings = new Set();
  for (const e of ordered) {
    const r = _optimizeSeatingIn(exams, e.id);
    const label = `${e.moduleCode || e.examName || e.id} (${e.date} ${e.startTime})`;
    if (r.success) {
      optimised++;
      (r.venueErrors || []).forEach(w => warnings.add(`${e.date} ${e.startTime} — ${w}`));
    } else {
      failures.push(`${label}: ${r.error}`);
    }
  }

  if (optimised > 0) _saveExams(exams);

  // Side-by-side check on the FINAL layout (later passes re-lay out venues,
  // so per-pass results would be stale). Overlapping slots can report the
  // same pair twice — dedupe by date + venue + seats.
  const seenPairs = new Set();
  const sideBySidePairs = [];
  const slots = new Set(ordered.map(e => [e.date, e.startTime, e.endTime].join('|')));
  for (const slot of slots) {
    const [date, startTime, endTime] = slot.split('|');
    const slotVenues = [...new Set(exams
      .filter(e => e.date === date && e.startTime === startTime && e.endTime === endTime)
      .flatMap(e => _getVenueIds(e)))];
    for (const p of _findSideBySide(exams, date, startTime, endTime, slotVenues)) {
      const key = `${p.date}|${p.venueId}|${p.seats}`;
      if (seenPairs.has(key)) continue;
      seenPairs.add(key);
      sideBySidePairs.push(p);
    }
  }
  const sideBySide = _sideBySideWarnings(sideBySidePairs, true);

  const days   = new Set(ordered.map(e => e.date)).size;
  const venues = new Set(ordered.flatMap(e => _getVenueIds(e))).size;
  const seated = exams.reduce((n, e) => n + (e.students || []).filter(s => s.seatAssigned).length, 0);
  const unseated = exams.reduce((n, e) =>
    n + (_getVenueIds(e).length ? (e.students || []).filter(s => !s.seatAssigned).length : 0), 0);

  return {
    success: optimised > 0,
    optimised, total: ordered.length, days, venues, seated, unseated,
    failures, warnings: [...warnings], sideBySide
  };
}

// ── Auto-init: load from the local server, else restore file handle silently ─
(async () => {
  if (_SERVER_SYNC) await _loadFromServer();
  else await _tryRestoreHandle();
})();
