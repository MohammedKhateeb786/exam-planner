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
  {"id":"G_08_10","name":"G08/10","columnRows":{"A":[1,2,3,4,5,6,9,10,11,12,13,14],"B":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"C":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"D":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"E":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"F":[1,2,3,4,5,6,8,9,10,11,12,13,14]}},
  {"id":"G_04_06","name":"G04/06","columnRows":{"A":[1,2,3,4,5,6,9,10,11,12,13,14],"B":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"C":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"D":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"E":[1,2,3,4,5,6,7,8,9,10,11,12,13,14],"F":[1,2,3,4,5,6,8,9,10,11,12,13,14]}},
  {"id":"G02","name":"G02","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G05","name":"G05","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5,6]},
  {"id":"G09","name":"G09","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G11","name":"G11","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5]},
  {"id":"G12","name":"G12","columns":["A","B","C","D","E","F"],"rows":[1,2,3,4,5,6]},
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
  {"id":"Lab_01","name":"Lab 01","columns":["A","C","F","H"],"rows":[1,2,3,4,5]},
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

// Students with an attendance warning sit no exam: they never hold a seat, so
// the optimiser can give their seat to someone else. They keep a venueId (the
// room whose attendance sheet lists them as "Failed Due To Attendance").
function _isWarned(s) { return !!(s && s.attendanceWarning); }

// A warned student's room: the one they had if it is still an exam venue,
// else the exam's first venue.
function _warnedVenue(exam, s) {
  const v = _getVenueIds(exam);
  return v.includes(s.venueId) ? s.venueId : (v[0] || null);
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

  const sorted = exam.students.filter(s => !_isWarned(s)).sort((a, b) => {
    const la = (a.studentName || '').trim().split(' ').pop().toLowerCase();
    const lb = (b.studentName || '').trim().split(' ').pop().toLowerCase();
    return la.localeCompare(lb);
  });

  const validVenueIds = venueIds.filter(id => classroomMap.has(id));
  // Warned students: no seat, listed at the end of their room's sheet.
  const result = [];
  const warned = exam.students.filter(_isWarned).map(s => ({ ...s, venueId: _warnedVenue(exam, s), seatAssigned: null }));
  if (warned.length) {
    const out = _assignSeatsMultiVenue({ ...exam, students: sorted }, allExams);
    return [...out, ...warned];
  }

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

// ── Data file format ──────────────────────────────────────
// exams.json is { exams: [...], disciplinary: [{ studentId, studentName }] }.
// Older files are a bare array of exams; both are read. The disciplinary list
// is personal data, so it is never in the code: it comes only from this file.
const _DISC_KEY  = 'eau_disciplinary_v1';
const _DIRTY_KEY = 'eau_exam_planner_dirty';     // changes not yet saved to a file (manual Save mode)
const _LOADED_KEY = 'eau_exam_planner_loaded';   // "name · time" of the last file opened
let _discCache = null;

function _disciplinaryList() {
  try { const l = JSON.parse(localStorage.getItem(_DISC_KEY) || '[]'); return Array.isArray(l) ? l : []; }
  catch { return []; }
}
function _disciplinaryMap() {
  if (!_discCache) _discCache = new Map(_disciplinaryList()
    .filter(d => d && d.studentId)
    .map(d => [String(d.studentId).trim(), d.studentName || '']));
  return _discCache;
}
window.addEventListener('storage', e => { if (e.key === _DISC_KEY) _discCache = null; });

// Store a loaded data file in localStorage. Returns true if anything changed.
function _applyDataFile(data) {
  const exams = Array.isArray(data) ? data : (data && Array.isArray(data.exams) ? data.exams : null);
  if (!exams) throw new Error('This is not an exams.json file');
  let changed = false;
  const text = JSON.stringify(exams);
  if (text !== localStorage.getItem(_LS_KEY)) { localStorage.setItem(_LS_KEY, text); changed = true; }
  if (!Array.isArray(data) && Array.isArray(data.disciplinary)) {
    const d = JSON.stringify(data.disciplinary);
    if (d !== localStorage.getItem(_DISC_KEY)) { localStorage.setItem(_DISC_KEY, d); _discCache = null; changed = true; }
  }
  return changed;
}

function _dataFileText(pretty) {
  return JSON.stringify({ exams: getExams(), disciplinary: _disciplinaryList() }, null, pretty ? 2 : 0);
}

function _saveExams(exams) {
  localStorage.setItem(_LS_KEY, JSON.stringify(exams));
  if (_SERVER_SYNC) _queueServerSave();   // auto-save to data/exams.json via local server
  else _syncToFile(exams);                // write to the connected file, or flag for manual Save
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
        body: _dataFileText(false)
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
    if (_applyDataFile(data)) window.dispatchEvent(new CustomEvent('examsUpdated'));
    _setStatus('synced', '✓ Connected to exams.json');
  } catch {
    _setStatus('error', '⚠ Server offline — browser copy only');
  }
}

// ── File System Access API (Chrome / Edge) ────────────────
const _IDB_NAME  = 'EAUExamPlanner';
const _IDB_STORE = 'handles';
const _IDB_KEY   = 'examsFile';

// Manual Save mode: no local server and no File System Access API (Safari on
// iPad). The file is opened with a normal file picker; changes stay in the
// browser and are flagged until the user taps Save, which hands the file to
// the share sheet ("Save to Files" → OneDrive) or downloads it.
const _MANUAL_SAVE = !_SERVER_SYNC && !window.showOpenFilePicker;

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

function _hasUnsaved() { return !_SERVER_SYNC && !!localStorage.getItem(_DIRTY_KEY); }

function _markDirty() {
  localStorage.setItem(_DIRTY_KEY, '1');
  _setStatus('dirty', _MANUAL_SAVE ? '● Unsaved changes — tap Save' : '● Not saved to file yet');
}

function _markSaved(text) {
  localStorage.removeItem(_DIRTY_KEY);
  _setStatus('synced', text);
}

const _nowLabel = () => new Date().toLocaleString('en-GB',
  { day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });

async function _writeHandle(handle) {
  const writable = await handle.createWritable();
  await writable.write(_dataFileText(true));
  await writable.close();
}

async function _syncToFile() {
  if (!_fileHandle) { _markDirty(); return; }
  try {
    if (await _fileHandle.queryPermission({ mode: 'readwrite' }) !== 'granted') { _markDirty(); return; }
    await _writeHandle(_fileHandle);
    _markSaved('✓ Synced with file');
  } catch { _markDirty(); }
}

// Read a connected file into the browser — unless the browser holds changes
// that never reached it, in which case those are written to the file instead.
async function _loadOrPushHandle(handle) {
  if (_hasUnsaved()) { await _writeHandle(handle); return; }
  const data = JSON.parse(await (await handle.getFile()).text());
  if (_applyDataFile(data)) window.dispatchEvent(new CustomEvent('examsUpdated'));
}

// Status UI
let _statusDot  = null;
let _statusText = null;
let _connectBtn = null;
let _exportBtn  = null;
let _statusFile = null;
let _lastStatus = null;

function _setStatus(state, text) {
  _lastStatus = [state, text];
  if (_statusDot)  { _statusDot.className = 'file-dot file-dot-' + state; }
  if (_statusText) { _statusText.textContent = text; }
  if (_connectBtn) {
    if (_SERVER_SYNC) {
      _connectBtn.textContent = '🔄 Reload from exams.json';
    } else if (_MANUAL_SAVE) {
      _connectBtn.textContent = '📂 Open exams.json';
    } else if (state === 'needs-perm') {
      _connectBtn.textContent = '🔑 Reconnect to file';
    } else if (state === 'synced') {
      _connectBtn.textContent = '📂 Change file';
    } else {
      _connectBtn.textContent = '📂 Connect exams.json';
    }
  }
  if (_exportBtn) {
    _exportBtn.textContent = _MANUAL_SAVE ? '💾 Save exams.json' : '⬇️ Export JSON backup';
    _exportBtn.classList.toggle('sidebar-file-btn-alert', _MANUAL_SAVE && state === 'dirty');
  }
  if (_statusFile) {
    const name = _SERVER_SYNC ? 'frontend/data/exams.json'
      : (_fileHandle && _fileHandle.name) ? _fileHandle.name
      : _MANUAL_SAVE ? (localStorage.getItem(_LOADED_KEY) || '') : '';
    _statusFile.textContent = name;
    _statusFile.style.display = name ? '' : 'none';
  }
}

// Called once on page load to wire up sidebar elements
function setupFileUI(dotEl, textEl, connectEl, exportEl) {
  _statusDot  = dotEl;
  _statusText = textEl;
  _connectBtn = connectEl;
  _exportBtn  = exportEl || null;
  _statusFile = document.getElementById('filePathText');
  if (exportEl) exportEl.addEventListener('click', exportJsonFile);
  if (connectEl) connectEl.addEventListener('click', handleConnectClick);
  // Keep whatever status the load already reached (it may finish before the page wires up)
  if (_lastStatus) _setStatus(..._lastStatus);
  else _setStatus('none', 'Not connected');
}

async function handleConnectClick() {
  if (_SERVER_SYNC) { await _loadFromServer(); return; }
  if (_MANUAL_SAVE) {
    if (_hasUnsaved() && !confirm('You have changes that are not saved to a file yet.\n\nOpening a file will replace them. Continue?')) return;
    importJsonFile();
    return;
  }
  if (_needsPermBtn) {
    await reconnectFile();
  } else {
    await connectToFile();
  }
}

// Page load: restore the file handle silently (Chrome / Edge), or show where
// the browser copy came from (manual Save mode).
async function _tryRestoreHandle() {
  if (_MANUAL_SAVE) {
    if (_hasUnsaved()) _markDirty();
    else if (localStorage.getItem(_LOADED_KEY)) _setStatus('synced', '✓ File loaded');
    else _setStatus('none', 'No file opened');
    return;
  }
  const handle = await _getHandleIDB();
  if (!handle) { _hasUnsaved() ? _markDirty() : _setStatus('none', 'Not connected'); return; }

  const perm = await handle.queryPermission({ mode: 'readwrite' });
  if (perm === 'granted') {
    _fileHandle = handle;
    _needsPermBtn = false;
    try { await _loadOrPushHandle(handle); } catch {}
    _markSaved('✓ Synced with file');
  } else {
    _needsPermBtn = true;
    _setStatus('needs-perm', 'Click to reconnect');
  }
}

// Connect to a new file (requires user gesture)
async function connectToFile() {
  if (!window.showOpenFilePicker) { importJsonFile(); return false; }
  try {
    const [handle] = await window.showOpenFilePicker({
      types: [{ description: 'JSON files', accept: { 'application/json': ['.json'] } }],
      excludeAcceptAllOption: true,
      multiple: false
    });
    const perm = await handle.requestPermission({ mode: 'readwrite' });
    if (perm !== 'granted') { alert('Read-write permission is required to save.'); return false; }

    // A newly picked file always replaces the browser copy
    const data = JSON.parse(await (await handle.getFile()).text());
    _applyDataFile(data);

    _fileHandle   = handle;
    _needsPermBtn = false;
    await _saveHandleIDB(handle);
    _markSaved('✓ Synced with file');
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
    await _loadOrPushHandle(handle);
    _markSaved('✓ Synced with file');
    return true;
  } catch { return false; }
}

// Open a file with a normal file picker (Safari on iPad: Files app / OneDrive)
function importJsonFile(callback) {
  const input = document.createElement('input');
  input.type   = 'file';
  input.accept = '.json,application/json';
  input.style.display = 'none';
  document.body.appendChild(input);
  input.onchange = e => {
    const file = e.target.files[0];
    input.remove();
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
      try {
        _applyDataFile(JSON.parse(ev.target.result));
        localStorage.setItem(_LOADED_KEY, `${file.name} · opened ${_nowLabel()}`);
        _markSaved('✓ File loaded');
        window.dispatchEvent(new CustomEvent('examsUpdated'));
        callback && callback();
      } catch (err) { alert('Could not open this file: ' + err.message); }
    };
    reader.readAsText(file);
  };
  input.click();
}

// Save the data file. Safari on iPad: share sheet ("Save to Files" → pick the
// OneDrive folder). Elsewhere, or if sharing a file is not possible: download.
async function exportJsonFile() {
  const text = _dataFileText(true);
  if (_MANUAL_SAVE && typeof File === 'function' && navigator.canShare) {
    const file = new File([text], 'exams.json', { type: 'application/json' });
    if (navigator.canShare({ files: [file] })) {
      try {
        await navigator.share({ files: [file] });
        localStorage.setItem(_LOADED_KEY, `exams.json · saved ${_nowLabel()}`);
        _markSaved('✓ Saved');
        return;
      } catch (e) {
        if (e.name === 'AbortError') return;   // share sheet closed without saving
      }
    }
  }
  const blob = new Blob([text], { type: 'application/json' });
  const a    = document.createElement('a');
  a.href     = URL.createObjectURL(blob);
  a.download = 'exams.json';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 10000);
  if (_MANUAL_SAVE) {
    localStorage.setItem(_LOADED_KEY, `exams.json · downloaded ${_nowLabel()}`);
    _markSaved('✓ Downloaded');
  }
}

// ── "No data loaded" notice (hosted site, nothing opened yet) ─
function _updateNoDataNotice() {
  if (_SERVER_SYNC) return;
  const main = document.querySelector('.main-content');
  if (!main) return;
  let box = document.getElementById('noDataNotice');
  if (getExams().length) { if (box) box.remove(); return; }
  if (box) return;
  box = document.createElement('div');
  box.id = 'noDataNotice';
  box.className = 'no-data-notice no-print';
  box.innerHTML = '<div><strong>No data loaded.</strong> Open your <code>exams.json</code> file ' +
    '(for example from OneDrive in the Files app) to start.</div>' +
    '<button type="button" class="btn btn-primary btn-sm">📂 Open exams.json</button>';
  box.querySelector('button').addEventListener('click', handleConnectClick);
  const page = main.querySelector('.page-container, .vm-content');
  const topbar = main.querySelector('.topbar');
  if (page) page.prepend(box);
  else if (topbar) topbar.after(box);
  else main.prepend(box);
}
document.addEventListener('DOMContentLoaded', _updateNoDataNotice);
window.addEventListener('examsUpdated', _updateNoDataNotice);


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
  // Linked parts: re-seat all parts together so seats match across parts.
  const linked = _linkedGroup(exams, exam);
  if (linked) _optimizeLinkedIn(exams, linked);
  else _pinDisciplinaryIn(exams, [exam]);
  _saveExams(exams);
  return exams[idx];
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
  if (!clearSeat && _isWarned(exam.students[si])) {
    return { error: 'This student has an attendance warning and does not get a seat. Clear the warning first.' };
  }

  if (newVenueId && !examVenueIds.includes(newVenueId)) {
    return { error: `Venue ${newVenueId} is not assigned to this exam` };
  }

  // Clearing the seat frees it up for another student. Keep the student
  // in the exam roster but null out the seat assignment.
  if (clearSeat) {
    // Linked parts: clear the student's seat in every part they sit.
    for (const p of (_linkedGroup(exams, exam) || [exam])) {
      const s = (p.students || []).find(x => x.studentId === studentId);
      if (s && p !== exam) s.seatAssigned = null;
    }
    exam.students[si].seatAssigned = null;
    if (newVenueId) exam.students[si].venueId = newVenueId;
    exams[idx] = exam;
    _saveExams(exams);
    return exam;
  }

  const venueId = newVenueId || exam.students[si].venueId || examVenueIds[0];

  // Multi-part module: the student keeps one seat across every part they sit,
  // so check and apply the change in all of those parts.
  const linked = _linkedGroup(exams, exam);
  if (linked) {
    const mine = linked.filter(p => (p.students || []).some(s => s.studentId === studentId && !_isWarned(s)));
    const ids  = new Set(linked.map(p => p.id));
    for (const p of mine) {
      if (!_getVenueIds(p).includes(venueId)) return { error: `Venue ${venueId} is not assigned to linked part ${p.moduleCode}` };
      const clash = exams.find(e => e.date === p.date && e.startTime < p.endTime && p.startTime < e.endTime &&
        (e.students || []).some(s => s.seatAssigned === newSeat && s.venueId === venueId &&
          !(ids.has(e.id) && s.studentId === studentId)));
      if (clash) return { error: `Seat ${newSeat} is taken in ${venueId} during ${p.moduleCode} (by ${clash.moduleCode})` };
    }
    for (const p of mine) {
      const s = p.students.find(x => x.studentId === studentId);
      s.seatAssigned = newSeat;
      s.venueId      = venueId;
    }
    _saveExams(exams);
    return exams[idx];
  }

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
  // Linked parts: leave everyone else where they are (re-seating this part
  // alone would break same-seat-in-every-part).
  if (_getVenueIds(exam).length > 0 && !_linkedGroup(exams, exam)) {
    exam.students = _assignSeatsMultiVenue(exam, exams);
    exams[idx] = exam;
    _pinDisciplinaryIn(exams, [exam]);
  }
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

  const flag = !exam.students[si].attendanceWarning;
  // Marking a warning vacates the seat (the next optimise reuses it); the
  // student stays on their room's attendance sheet. Clearing it leaves the
  // student without a seat until the next Optimise Seating.
  exam.students[si] = {
    ...exam.students[si],
    attendanceWarning: flag,
    ...(flag ? { seatAssigned: null, venueId: _warnedVenue(exam, exam.students[si]) } : {})
  };
  exams[idx] = exam;
  _saveExams(exams);
  return exam;
}

// ── Seating optimisation ──────────────────────────────────
// Venues whose physical layout already enforces separation (e.g. columns are
// already A,C,E) — skip the alternate-column stride so all columns are used.
const _NO_ALTERNATE_VENUES = new Set([
  'G18','G19','G20','G21','G22','G23','G24','G25','G26','F16','MSTeam','Aerodynamics_Workshop'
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

// ── Linked parts (multi-part AME modules) ─────────────────
// Parts of one MOD module sat on the same day share a base code: MOD7M + MOD7E,
// MOD9M_GCAA + MOD9M_EASA + MOD9E, MOD10M_GCAA … MOD10E_EASA, and the EASA
// audit sheets MOD8 + MOD8M_EASA, MOD16 + MOD16M_EASA (one paper, two sheets).
// A student must keep the SAME venue and seat in every part they sit, even a
// resit student who sits only some of the parts.
function _linkedBase(code) {
  const m = /^(MOD\d+)/i.exec(code || '');
  return m ? m[1].toUpperCase() : null;
}

// Parts linked to `exam` (same date, same base code, connected through shared
// venues — separate sections in other rooms stay separate). Null when the
// exam has no other part.
function _linkedGroup(exams, exam) {
  const base = _linkedBase(exam.moduleCode);
  if (!base || _getVenueIds(exam).length === 0) return null;
  const cands = exams.filter(e => e.date === exam.date && _linkedBase(e.moduleCode) === base && _getVenueIds(e).length);
  const group = [exam];
  const venues = new Set(_getVenueIds(exam));
  let grew = true;
  while (grew) {
    grew = false;
    for (const e of cands) {
      if (group.includes(e) || !_getVenueIds(e).some(v => venues.has(v))) continue;
      group.push(e);
      _getVenueIds(e).forEach(v => venues.add(v));
      grew = true;
    }
  }
  const parts = new Set(group.map(e => `${e.moduleCode}|${e.startTime}|${e.endTime}`));
  return parts.size > 1 ? group : null;
}

// Ids of every exam that belongs to a multi-part linked group.
function _linkedExamIds(exams) {
  const ids = new Set();
  for (const e of exams) {
    if (ids.has(e.id)) continue;
    const g = _linkedGroup(exams, e);
    if (g) g.forEach(x => ids.add(x.id));
  }
  return ids;
}

// `count` free seats of `cols`, spread evenly (same idea as spreadSeats in
// _optimizeSeatingIn): per-column share by free seats, rows evenly spaced.
function _spreadFreeSeats(classroom, cols, blocked, count) {
  const rowsOf = col => classroom.columnRows ? classroom.columnRows[col] : classroom.rows;
  const free  = cols.map(col => rowsOf(col).map(r => `${col}${r}`).filter(s => !blocked.has(s)));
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
}

// Seat all parts of a linked group together. Each student gets ONE venue +
// seat used in every part they sit. Two students may share a seat only when
// none of their parts overlap in time (e.g. a part-1-only resit and a
// part-2-only resit), which is used only when the rooms would otherwise be full.
function _optimizeLinkedIn(exams, group) {
  const classroomMap = new Map(getClassrooms().map(c => [c.id, c]));
  const parts = [...group].sort((a, b) => a.startTime.localeCompare(b.startTime) || a.endTime.localeCompare(b.endTime));
  const groupIds = new Set(parts.map(p => p.id));
  const partVenues = new Map(parts.map(p => [p.id, new Set(_getVenueIds(p).filter(v => classroomMap.has(v)))]));
  const V = [...new Set(parts.flatMap(p => _getVenueIds(p)))].filter(v => classroomMap.has(v)).sort((a, b) => a.localeCompare(b));
  if (V.length === 0) return { error: 'Venue not found' };
  const partById = new Map(parts.map(p => [p.id, p]));
  const overlap  = (a, b) => a.startTime < b.endTime && b.startTime < a.endTime;

  // Union of students across parts (by student ID).
  const byId = new Map();
  for (const p of parts) {
    for (const s of p.students || []) {
      if (_isWarned(s)) continue;   // no seat for attendance-warning entries
      if (!byId.has(s.studentId)) byId.set(s.studentId, { studentId: s.studentId, studentName: s.studentName || '', parts: new Set() });
      byId.get(s.studentId).parts.add(p.id);
    }
  }
  const students = [...byId.values()];
  if (students.length === 0) return { error: 'No students to optimise' };
  const vBit = new Map(V.map((v, i) => [v, i]));
  for (const st of students) {
    st.compat = V.filter(v => [...st.parts].every(pid => partVenues.get(pid).has(v)));
    st.mask = st.compat.reduce((m, v) => m | (1 << vBit.get(v)), 0);
  }
  const conflict = (a, b) => {
    for (const x of a) for (const y of b) if (x === y || overlap(partById.get(x), partById.get(y))) return true;
    return false;
  };

  // Seats held by other (non-linked) exams overlapping a part that uses the venue.
  const blockedByVenue = new Map(V.map(v => [v, new Map()]));
  for (const e of exams) {
    if (groupIds.has(e.id) || e.date !== parts[0].date) continue;
    for (const s of e.students || []) {
      if (!s.seatAssigned || !blockedByVenue.has(s.venueId)) continue;
      if (parts.some(p => partVenues.get(p.id).has(s.venueId) && overlap(p, e))) blockedByVenue.get(s.venueId).set(s.seatAssigned, e.moduleCode || e.id);
    }
  }
  const cap = new Map(V.map(v => [v, _generateAllSeats(classroomMap.get(v)).filter(s => !blockedByVenue.get(v).has(s)).length]));

  // Phase A — decide seat-sharing and how many seats each venue gets.
  // Most restricted students first, then those sitting the most parts.
  const slots = [];          // { members, parts:Set, mask, venue }
  const load  = new Map(V.map(v => [v, 0]));
  const unplaced = [];
  const orderA = [...students].sort((a, b) =>
    a.compat.length - b.compat.length || b.parts.size - a.parts.size || a.studentName.localeCompare(b.studentName));
  for (const st of orderA) {
    const open = st.compat.filter(v => load.get(v) < cap.get(v));
    if (open.length) {
      const v = open.reduce((best, x) => load.get(x) / cap.get(x) < load.get(best) / cap.get(best) ? x : best);
      load.set(v, load.get(v) + 1);
      slots.push({ members: [st], parts: new Set(st.parts), mask: st.mask, venue: v });
      continue;
    }
    // Rooms full: share a seat with someone whose parts never overlap this student's.
    const share = slots
      .filter(sl => st.compat.includes(sl.venue) && !conflict(sl.parts, st.parts))
      .sort((a, b) => a.parts.size - b.parts.size)[0];
    if (share) { share.members.push(st); st.parts.forEach(p => share.parts.add(p)); share.mask &= st.mask; continue; }
    // Still no seat: free one by letting two placed seats S and T (no overlapping
    // parts) share, then give S's seat to this student.
    let freed = false;
    for (const S of slots) {
      if (freed) break;
      if (!st.compat.includes(S.venue)) continue;
      for (const T of slots) {
        if (T === S || !(S.mask & (1 << vBit.get(T.venue))) || conflict(S.parts, T.parts)) continue;
        T.members.push(...S.members); S.parts.forEach(p => T.parts.add(p)); T.mask &= S.mask;
        S.members = [st]; S.parts = new Set(st.parts); S.mask = st.mask;
        freed = true;
        break;
      }
    }
    if (!freed) unplaced.push(st);
  }

  // Phase B — keep name order across rooms (first room gets the first names)
  // while respecting each seat's allowed rooms (Hall's condition check).
  slots.forEach(sl => { sl.name = sl.members.slice().sort((a, b) => b.parts.size - a.parts.size)[0].studentName; });
  const byName = [...slots].sort((a, b) => a.name.localeCompare(b.name));
  if (V.length <= 16) {
    const rem = V.map(v => load.get(v));
    const feasible = (from) => {
      const types = new Map();
      for (let i = from; i < byName.length; i++) types.set(byName[i].mask, (types.get(byName[i].mask) || 0) + 1);
      for (let U = 1; U < (1 << V.length); U++) {
        let need = 0, have = 0;
        for (const [m, c] of types) if ((m & ~U) === 0) need += c;
        for (let i = 0; i < V.length; i++) if (U & (1 << i)) have += rem[i];
        if (need > have) return false;
      }
      return true;
    };
    const pick = [];
    let ok = true;
    for (let i = 0; i < byName.length && ok; i++) {
      let chosen = -1;
      for (let vi = 0; vi < V.length; vi++) {
        if (!(byName[i].mask & (1 << vi)) || rem[vi] <= 0) continue;
        rem[vi]--;
        if (feasible(i + 1)) { chosen = vi; break; }
        rem[vi]++;
      }
      if (chosen < 0) ok = false; else pick.push(V[chosen]);
    }
    if (ok) byName.forEach((sl, i) => { sl.venue = pick[i]; });
  }

  // Lay out each venue: spread over the room, alternate columns unless the
  // room is already spaced (G18–G26 …), names front to back.
  const seatOf = new Map();   // studentId → { venueId, seat }
  const venueErrors = [];
  for (const v of V) {
    const room = classroomMap.get(v);
    const blocked = blockedByVenue.get(v);
    const list = byName.filter(sl => sl.venue === v);
    if (!list.length) continue;
    const columns = room.columnRows ? Object.keys(room.columnRows) : room.columns;
    const skipAlt = _NO_ALTERNATE_VENUES.has(v);
    const altCols = skipAlt ? columns : columns.filter((_, ci) => ci % 2 === 0);
    const nonAlt  = skipAlt ? [] : columns.filter((_, ci) => ci % 2 === 1);
    const seats = _spreadFreeSeats(room, altCols, blocked, list.length);
    if (seats.length < list.length) {
      const used = new Set(seats);
      _generateAllSeats(room).filter(s => !blocked.has(s) && !used.has(s) && nonAlt.includes(s.match(/^[A-Z]+/)[0])).forEach(s => seats.push(s));
    }
    list.forEach((sl, i) => sl.members.forEach(st => seatOf.set(st.studentId, { venueId: v, seat: seats[i] || null })));
  }
  if (unplaced.length) venueErrors.push(`${unplaced.length} student(s) could not be seated — not enough seats in the rooms shared by all their parts`);

  // Apply the same seat to every part.
  const assignments = [];
  for (const p of parts) {
    const order = _getVenueIds(p);
    p.students = (p.students || []).map(s => {
      if (_isWarned(s)) return { ...s, seatAssigned: null, venueId: _warnedVenue(p, s) };
      const a = seatOf.get(s.studentId);
      if (a && a.seat) { assignments.push({ examId: p.id, studentId: s.studentId, seat: a.seat, venueId: a.venueId }); return { ...s, seatAssigned: a.seat, venueId: a.venueId }; }
      return { ...s, seatAssigned: null, venueId: null };
    }).sort((a, b) => {
      const viA = order.indexOf(a.venueId), viB = order.indexOf(b.venueId);
      if (viA !== viB) return (viA === -1 ? 999 : viA) - (viB === -1 ? 999 : viB);
      const sA = a.seatAssigned || '', sB = b.seatAssigned || '';
      if (sA.charAt(0) !== sB.charAt(0)) return sA.charAt(0).localeCompare(sB.charAt(0));
      return (parseInt(sA.slice(1)) || 0) - (parseInt(sB.slice(1)) || 0);
    });
  }

  // Disciplinary students → seat C1 in every part they sit.
  const disciplinary = _pinDisciplinaryIn(exams, parts);

  const pairs = [];
  for (const p of parts) pairs.push(..._findSideBySide(exams, p.date, p.startTime, p.endTime, _getVenueIds(p)));
  const seen = new Set();
  const sideBySide = _sideBySideWarnings(pairs.filter(x => { const k = x.venueId + x.seats; if (seen.has(k)) return false; seen.add(k); return true; }));
  const shared = slots.filter(sl => sl.members.length > 1).length;
  const warnSuffix = venueErrors.length ? ` (warnings: ${venueErrors.join('; ')})` : '';
  return {
    success: true,
    message: `Linked parts ${parts.map(p => p.moduleCode).join(', ')} seated together — ${seatOf.size} students keep the same seat in every part they sit${shared ? ` (${shared} seat(s) shared by students whose parts don't overlap)` : ''}${warnSuffix}`,
    assignments, venueErrors, sideBySide, disciplinary, linkedParts: parts.map(p => p.moduleCode)
  };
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

  // Multi-part module → seat all parts together (same seat in every part).
  const linked = _linkedGroup(exams, exam);
  if (linked) return _optimizeLinkedIn(exams, linked);
  // Exams of other linked groups keep their seats: treated as locked below.
  const linkedIds = _linkedExamIds(exams);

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
    if (sameSlot && !linkedIds.has(e.id)) continue; // handled by the co-exam interleaving path
    // String compare works for HH:MM. Half-open overlap on the same date.
    const overlaps = sameSlot || (e.startTime < exam.endTime && exam.startTime < e.endTime);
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
    .flatMap(e => e.students.filter(s => !_isWarned(s)).map(s => ({ ...s, examId: e.id })))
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
      if (thisGroupIds.has(e.id) || linkedIds.has(e.id)) continue;
      const mKey = e.moduleCode || e.id;
      if (!_getVenueIds(e).includes(venueId)) continue;
      if (e.date !== exam.date || e.startTime !== exam.startTime || e.endTime !== exam.endTime) continue;
      // Students with no room yet (e.g. added after the last optimise) belong
      // to their exam's first venue — include them so they get a seat too.
      const homeVenue = _getVenueIds(e)[0];
      const vStudents = e.students
        .filter(s => !_isWarned(s) && (s.venueId === venueId || (!s.venueId && venueId === homeVenue)))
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
      if (_isWarned(student)) return { ...student, seatAssigned: null, venueId: _warnedVenue(exams[eIdx], student) };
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

  // Disciplinary students → seat C1 (swapping with whoever got it).
  const disciplinary = _pinDisciplinaryIn(exams, [...involvedExamIds].map(id => exams[examIndexMap.get(id)]).filter(Boolean));

  const sideBySide = _sideBySideWarnings(
    _findSideBySide(exams, exam.date, exam.startTime, exam.endTime, validVenueIds)
  );

  const warnSuffix = venueErrors.length ? ` (warnings: ${venueErrors.join('; ')})` : '';
  return {
    success: true,
    message: `Seating optimized across ${validVenueIds.length} venue(s) — ${allAssignments.length} students redistributed evenly and seated in alternate columns${warnSuffix}`,
    assignments: allAssignments,
    venueErrors,
    sideBySide,
    disciplinary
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

// ── Disciplinary students (fixed seat C1) ─────────────────
// Students on the disciplinary list (Disciplinary_list.xlsx: attempted to
// cheat) always sit in seat C1 of their room, whatever the optimiser does.
// When several sit the same exam, they are spread over its rooms so each gets
// a C1 (the C1 holder there swaps seats with them). When there are more of
// them than rooms, the extra ones get another front-row seat, as far as
// possible from the others and never beside one. Shown on screen only — the
// attendance sheet and seating plan never mention it.
// The list itself is personal data, so it is not in the code: it lives in the
// data file (exams.json → "disciplinary": [{ studentId, studentName }]) and in
// localStorage (eau_disciplinary_v1) once that file is loaded.
const _PIN_SEAT = 'C1';

// Coordinator exception: on these dates, disciplinary students in non-ABAME
// exams sit in row 1 of a column their own module (batch) occupies, in any
// column, instead of C1 / E1. ABAME-only exams keep the C1 rule.
const _ROW1_RULE_DATES = new Set(['2026-12-17']);
function _rowOneRule(unit) {
  const ex = unit.entries[0].exam;
  if (!_ROW1_RULE_DATES.has(ex.date)) return false;
  const progs = Array.isArray(ex.programs) ? ex.programs : (ex.program ? [ex.program] : []);
  return !(progs.length === 1 && progs[0] === 'ABAME');
}

function isDisciplinaryStudent(studentId) {
  return _disciplinaryMap().has(String(studentId || '').trim());
}
function _disciplinaryName(studentId) {
  return _disciplinaryMap().get(String(studentId || '').trim()) || '';
}

const _seatCol = seat => (/^[A-Z]+/.exec(seat || '') || [''])[0];
const _seatRow = seat => parseInt(String(seat || '').replace(/^[A-Z]+/, ''), 10) || 0;

// One student's seat as a unit: every linked part they sit (same seat in
// all), else just this exam. `allowed` = rooms used by all of those exams.
function _seatUnit(exams, exam, studentId) {
  const parts = _linkedGroup(exams, exam) || [exam];
  const entries = [];
  for (const p of parts) {
    const s = (p.students || []).find(x => x.studentId === studentId);
    if (s && !_isWarned(s)) entries.push({ exam: p, s });
  }
  const allowed = new Set(_getVenueIds(entries[0].exam));
  for (const en of entries.slice(1)) for (const v of [...allowed]) if (!_getVenueIds(en.exam).includes(v)) allowed.delete(v);
  const seated = entries.find(en => en.s.seatAssigned) || entries[0];
  return { studentId, entries, allowed, venue: seated.s.venueId, seat: seated.s.seatAssigned };
}

// Students of any exam overlapping the unit's time holding venue/seat.
function _seatHolders(exams, unit, venueId, seat) {
  const own = new Set(unit.entries.map(en => en.s));
  const out = [];
  for (const e of exams) {
    if (!unit.entries.some(en => en.exam.date === e.date && e.startTime < en.exam.endTime && en.exam.startTime < e.endTime)) continue;
    for (const s of e.students || []) {
      if (!own.has(s) && s.venueId === venueId && s.seatAssigned === seat) out.push({ exam: e, s });
    }
  }
  return out;
}

// Seats of disciplinary students (other than the unit) in a room during the unit's time.
function _disciplinarySeatsNear(exams, unit, venueId) {
  const own = new Set(unit.entries.map(en => en.s));
  const seats = new Set();
  for (const e of exams) {
    if (!unit.entries.some(en => en.exam.date === e.date && e.startTime < en.exam.endTime && en.exam.startTime < e.endTime)) continue;
    for (const s of e.students || []) {
      if (!own.has(s) && s.venueId === venueId && s.seatAssigned && isDisciplinaryStudent(s.studentId)) seats.add(s.seatAssigned);
    }
  }
  return seats;
}

// Same-module students directly beside a seat (normal rooms only).
function _besideSame(exams, unit, room, seat) {
  if (_NO_ALTERNATE_VENUES.has(room.id)) return 0;
  const cols = room.columnRows ? Object.keys(room.columnRows) : room.columns;
  const ci = cols.indexOf(_seatCol(seat));
  const row = _seatRow(seat);
  const codes = new Set(unit.entries.map(en => en.exam.moduleCode));
  let n = 0;
  for (const nc of [cols[ci - 1], cols[ci + 1]]) {
    if (!nc) continue;
    n += _seatHolders(exams, unit, room.id, `${nc}${row}`).filter(h => codes.has(h.exam.moduleCode)).length;
  }
  return n;
}

// Pin every disciplinary student seated in `scope` exams to C1 (or a front-row
// seat). Mutates `exams`; returns notes for the students who could not get C1.
function _pinDisciplinaryIn(exams, scope) {
  const classroomMap = new Map(getClassrooms().map(c => [c.id, c]));
  const units = [];
  const seen = new Set();
  for (const e of scope) {
    for (const s of e.students || []) {
      if (!isDisciplinaryStudent(s.studentId) || !s.venueId || !s.seatAssigned) continue;
      const u = _seatUnit(exams, e, s.studentId);
      const key = s.studentId + '|' + u.entries.map(en => en.exam.id).sort().join(',');
      if (seen.has(key)) continue;
      seen.add(key);
      units.push(u);
    }
  }
  if (!units.length) return [];

  const touched = new Set();
  // Move unit u to venue/seat. Students holding that seat move to u's old
  // seat (a swap) or to another free seat of their room. All-or-nothing.
  const tryMove = (u, venueId, seat) => {
    if (u.venue === venueId && u.seat === seat) return true;
    const holders = _seatHolders(exams, u, venueId, seat);
    if (holders.some(h => isDisciplinaryStudent(h.s.studentId))) return false;
    const snap = [];
    const remember = en => { snap.push([en.s, en.s.venueId, en.s.seatAssigned]); touched.add(en.exam); };
    const rollback = () => { for (const [s, v, st] of snap.reverse()) { s.venueId = v; s.seatAssigned = st; } };
    const old = { venue: u.venue, seat: u.seat };
    u.entries.forEach(en => { remember(en); en.s.seatAssigned = null; });
    const avoid = `${venueId}|${seat}`;
    for (const h of holders) {
      if (h.s.venueId !== venueId || h.s.seatAssigned !== seat) continue;   // already moved with its unit
      const hu = _seatUnit(exams, h.exam, h.s.studentId);
      const room = classroomMap.get(hu.venue);
      const cands = [];
      if (hu.allowed.has(old.venue) && classroomMap.has(old.venue)) cands.push([old.venue, old.seat]);
      if (room) _generateAllSeats(room).forEach(st => cands.push([room.id, st]));
      let best = null;
      for (const [v, st] of cands) {
        if (`${v}|${st}` === avoid || _seatHolders(exams, hu, v, st).length) continue;
        if (v === old.venue && st === old.seat) { best = [v, st]; break; }   // clean swap
        const score = _besideSame(exams, hu, classroomMap.get(v), st);
        if (!best || score < best[2]) best = [v, st, score];
        if (score === 0) break;
      }
      if (!best) { rollback(); return false; }
      hu.entries.forEach(en => { remember(en); en.s.venueId = best[0]; en.s.seatAssigned = best[1]; });
    }
    u.entries.forEach(en => { en.s.venueId = venueId; en.s.seatAssigned = seat; });
    u.venue = venueId;
    u.seat = seat;
    return true;
  };

  const c1Free = (u, v) => {
    const room = classroomMap.get(v);
    return room && _generateAllSeats(room).includes(_PIN_SEAT) &&
      !_seatHolders(exams, u, v, _PIN_SEAT).some(h => isDisciplinaryStudent(h.s.studentId));
  };

  // Row-1 rule (see _ROW1_RULE_DATES): row 1 of a column where the student's
  // own module sits in their room, instead of C1. Columns with the most
  // classmates first, then the one nearest their current seat. Never beside
  // another disciplinary student. Returns the seat taken, or null.
  const pinRowOne = u => {
    const room = classroomMap.get(u.venue);
    if (!room) return null;
    const cols = room.columnRows ? Object.keys(room.columnRows) : room.columns;
    const hasRow1 = col => (room.columnRows ? room.columnRows[col] : room.rows || []).includes(1);
    const codes = new Set(u.entries.map(en => en.exam.moduleCode));
    const own = new Set(u.entries.map(en => en.s));
    const mates = new Map();
    for (const e of exams) {
      if (!codes.has(e.moduleCode) || !u.entries.some(en => en.exam.date === e.date && e.startTime < en.exam.endTime && en.exam.startTime < e.endTime)) continue;
      for (const s of e.students || []) {
        if (own.has(s) || s.venueId !== u.venue || !s.seatAssigned) continue;
        const c = _seatCol(s.seatAssigned);
        mates.set(c, (mates.get(c) || 0) + 1);
      }
    }
    const cur = cols.indexOf(_seatCol(u.seat));
    const others = [..._disciplinarySeatsNear(exams, u, u.venue)].filter(s => _seatRow(s) === 1).map(s => cols.indexOf(_seatCol(s)));
    const ok = ci => !others.some(o => Math.abs(o - ci) <= 1);   // not on or beside another one
    const batchCols = cols.map((c, ci) => ({ c, ci, n: mates.get(c) || 0 }))
      .filter(x => x.n > 0 && hasRow1(x.c) && ok(x.ci))
      .sort((a, b) => b.n - a.n || Math.abs(a.ci - cur) - Math.abs(b.ci - cur));
    if (batchCols.length && u.seat === `${_seatCol(u.seat)}1` && batchCols.some(x => x.c === _seatCol(u.seat))) return u.seat;
    for (const x of batchCols) if (tryMove(u, u.venue, `${x.c}1`)) return u.seat;
    // No classmates' column free: any free row-1 seat in the room, nearest first
    const any = cols.map((c, ci) => ({ c, ci })).filter(x => hasRow1(x.c) && ok(x.ci))
      .sort((a, b) => Math.abs(a.ci - cur) - Math.abs(b.ci - cur));
    for (const x of any) if (tryMove(u, u.venue, `${x.c}1`)) return null;
    return null;
  };

  // Already on C1 first (they stay), then the most restricted.
  units.sort((a, b) => (b.seat === _PIN_SEAT) - (a.seat === _PIN_SEAT) || a.allowed.size - b.allowed.size || b.entries.length - a.entries.length);
  const notes = [];
  // Row-1-rule students go first, so the C1 logic below works around them.
  const rowOne = units.filter(_rowOneRule);
  for (const u of rowOne) {
    if (pinRowOne(u)) continue;
    const name = _disciplinaryName(u.studentId) || u.studentId;
    const roomName = classroomMap.get(u.venue)?.name || u.venue;
    notes.push(`${name} (${u.studentId}) — ${u.entries.map(en => en.exam.moduleCode).join(' + ')} ${u.entries[0].exam.date}: ` +
      `no row-1 seat free in a column of their module, seated at ${u.seat} (${roomName})`);
  }
  for (const u of units) {
    if (_rowOneRule(u)) continue;
    if (u.seat === _PIN_SEAT && c1Free(u, u.venue)) continue;
    // C1: own room first, then the room with the fewest disciplinary students.
    const rooms = [...u.allowed].filter(v => c1Free(u, v))
      .sort((a, b) => (b === u.venue) - (a === u.venue) || _disciplinarySeatsNear(exams, u, a).size - _disciplinarySeatsNear(exams, u, b).size);
    if (rooms.some(v => tryMove(u, v, _PIN_SEAT))) continue;

    // No C1 left: another row-1 seat (a column's first seat only where the
    // room has no row 1 left), far from — never beside — the others, and
    // preferably not beside a classmate.
    const opts = [];
    for (const v of u.allowed) {
      const room = classroomMap.get(v);
      if (!room) continue;
      const cols = room.columnRows ? Object.keys(room.columnRows) : room.columns;
      const rowsOf = col => room.columnRows ? room.columnRows[col] : room.rows;
      const others = [..._disciplinarySeatsNear(exams, u, v)];
      for (let ci = 0; ci < cols.length; ci++) {
        const rows = rowsOf(cols[ci]);
        if (!rows || !rows.length) continue;
        const seat = `${cols[ci]}${Math.min(...rows)}`;
        if (seat === _PIN_SEAT || others.includes(seat)) continue;
        const dist = others.length ? Math.min(...others.map(o => _seatRow(o) === _seatRow(seat) ? Math.abs(cols.indexOf(_seatCol(o)) - ci) : 99)) : 99;
        if (dist === 1 && !_NO_ALTERNATE_VENUES.has(v)) continue;   // never beside another disciplinary student
        opts.push({ v, seat, dist, own: v === u.venue, ci, row1: _seatRow(seat) === 1, beside: _besideSame(exams, u, room, seat) });
      }
    }
    // Seat priority after C1: E1 first, A1 last, other row-1 seats in between.
    const rank = s => s === 'E1' ? 0 : s === 'A1' ? 2 : 1;
    opts.sort((a, b) => b.row1 - a.row1 || rank(a.seat) - rank(b.seat) || Math.min(b.dist, 3) - Math.min(a.dist, 3) || a.beside - b.beside ||
      b.dist - a.dist || b.own - a.own || a.ci - b.ci);
    const name = _disciplinaryName(u.studentId) || u.studentId;
    const label = `${name} (${u.studentId}) — ${u.entries.map(en => en.exam.moduleCode).join(' + ')} ${u.entries[0].exam.date}`;
    const roomName = v => classroomMap.get(v)?.name || v;
    const done = opts.find(o => (u.venue === o.v && u.seat === o.seat) || tryMove(u, o.v, o.seat));
    if (done) notes.push(`${label}: no free C1, seated at front-row ${done.seat} (${roomName(done.v)})`);
    else notes.push(`${label}: could not be moved to C1 or the front row, stays at ${u.seat} (${roomName(u.venue)})`);
  }

  // A pinned seat can land a student beside classmates (e.g. in a column-split
  // room). Repair: swap other students between seats while that lowers the
  // room's same-module side-by-side pairs. Disciplinary students never move.
  const repaired = new Set();
  for (const u of units) {
    const room = classroomMap.get(u.venue);
    const ex0 = u.entries[0].exam;
    const key = `${ex0.date}|${ex0.startTime}|${ex0.endTime}|${u.venue}`;
    if (!room || _NO_ALTERNATE_VENUES.has(u.venue) || repaired.has(key)) continue;
    repaired.add(key);
    _repairSideBySide(exams, ex0, room, touched);
  }
  touched.forEach(_sortBySeat);
  return notes;
}

// Hill-climb: swap two non-disciplinary students (different modules, same
// room) when it reduces the same-module side-by-side pairs in the room.
function _repairSideBySide(exams, refExam, room, touched) {
  const pairsNow = () => _findSideBySide(exams, refExam.date, refExam.startTime, refExam.endTime, [room.id]);
  let pairs = pairsNow();
  for (let iter = 0; iter < 40 && pairs.length; iter++) {
    const live = [];
    for (const e of exams) {
      if (e.date !== refExam.date || !(e.startTime < refExam.endTime && refExam.startTime < e.endTime)) continue;
      for (const s of e.students || []) if (s.venueId === room.id && s.seatAssigned) live.push({ exam: e, s });
    }
    const atSeat = new Map(live.map(x => [x.s.seatAssigned, x]));
    let improved = false;
    for (const p of pairs) {
      for (const seat of p.seats.split('/')) {
        const a = atSeat.get(seat);
        if (!a || isDisciplinaryStudent(a.s.studentId)) continue;
        const ua = _seatUnit(exams, a.exam, a.s.studentId);
        for (const b of live) {
          if (b === a || b.exam.moduleCode === a.exam.moduleCode || isDisciplinaryStudent(b.s.studentId)) continue;
          const ub = _seatUnit(exams, b.exam, b.s.studentId);
          const sa = a.s.seatAssigned, sb = b.s.seatAssigned;
          const ownB = new Set(ub.entries.map(en => en.s)), ownA = new Set(ua.entries.map(en => en.s));
          if (_seatHolders(exams, ua, room.id, sb).some(h => !ownB.has(h.s))) continue;
          if (_seatHolders(exams, ub, room.id, sa).some(h => !ownA.has(h.s))) continue;
          ua.entries.forEach(en => { en.s.seatAssigned = sb; });
          ub.entries.forEach(en => { en.s.seatAssigned = sa; });
          const next = pairsNow();
          if (next.length < pairs.length) {
            ua.entries.concat(ub.entries).forEach(en => touched.add(en.exam));
            pairs = next;
            improved = true;
            break;
          }
          ua.entries.forEach(en => { en.s.seatAssigned = sa; });
          ub.entries.forEach(en => { en.s.seatAssigned = sb; });
        }
        if (improved) break;
      }
      if (improved) break;
    }
    if (!improved) break;
  }
}

// Order an exam's students by venue (exam order), then column, then row.
function _sortBySeat(exam) {
  const order = _getVenueIds(exam);
  exam.students = (exam.students || []).slice().sort((a, b) => {
    const viA = order.indexOf(a.venueId), viB = order.indexOf(b.venueId);
    if (viA !== viB) return (viA === -1 ? 999 : viA) - (viB === -1 ? 999 : viB);
    const cA = _seatCol(a.seatAssigned), cB = _seatCol(b.seatAssigned);
    if (cA !== cB) return cA.localeCompare(cB);
    return _seatRow(a.seatAssigned) - _seatRow(b.seatAssigned);
  });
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
    (_linkedGroup(exams, e) || []).forEach(g => covered.add(g.id));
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

  // Final pass: later passes may have re-laid out rooms, so pin the
  // disciplinary students once more over the finished layout.
  const disciplinary = optimised > 0 ? _pinDisciplinaryIn(exams, exams) : [];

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
    n + (_getVenueIds(e).length ? (e.students || []).filter(s => !s.seatAssigned && !_isWarned(s)).length : 0), 0);

  return {
    success: optimised > 0,
    optimised, total: ordered.length, days, venues, seated, unseated,
    failures, warnings: [...warnings], sideBySide, disciplinary
  };
}

// ── Auto-init: load from the local server, else restore file handle silently ─
(async () => {
  if (_SERVER_SYNC) await _loadFromServer();
  else await _tryRestoreHandle();
})();
