/* ══════════════════════════════════════════════════════════
   FOE Exam Planner — Venue Map Page
   Left:  Schedule grouped by (date, time, venue) — one row per
          time-slot per venue, with all modules running in that
          slot listed in the last column.
   Right: Color-coded seat map for the selected slot, showing
          which exam occupies each seat in that venue.
══════════════════════════════════════════════════════════ */

'use strict';

/* ── Helpers ──────────────────────────────────────────── */
function escHtml(str) {
  return String(str || '').replace(/[&<>"']/g, c => ({
    '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'
  }[c]));
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  const [y, m, d] = dateStr.split('-');
  const months = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec'];
  return `${parseInt(d)} ${months[parseInt(m)-1]} ${y}`;
}

function getDayName(dateStr) {
  if (!dateStr) return '—';
  const days = ['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  return days[new Date(dateStr).getDay()];
}

function formatTime(t) {
  if (!t) return '';
  const [h, min] = t.split(':');
  const hour = parseInt(h);
  const ampm = hour >= 12 ? 'PM' : 'AM';
  const h12 = hour % 12 || 12;
  return `${h12}:${min} ${ampm}`;
}

function getVenueIds(exam) {
  if (Array.isArray(exam.venueIds) && exam.venueIds.length) return exam.venueIds;
  if (exam.venueId) return [exam.venueId];
  return [];
}

function getColumns(classroom) {
  return classroom.columnRows ? Object.keys(classroom.columnRows) : (classroom.columns || []);
}

function getAllRows(classroom) {
  if (classroom.columnRows) {
    const set = new Set(Object.values(classroom.columnRows).flat());
    return [...set].sort((a, b) => a - b);
  }
  return [...(classroom.rows || [])].sort((a, b) => a - b);
}

/* ── Color assignment (one distinct color per module) ──
   Collisions are eliminated by giving each unique module
   its own palette slot. The first N modules use a curated
   high-contrast list; any beyond that fall back to a
   golden-ratio HSL generator that guarantees separation. */
const BASE_PALETTE = [
  '#e6194B', '#3cb44b', '#4363d8', '#f58231', '#911eb4',
  '#42d4f4', '#f032e6', '#9A6324', '#800000', '#808000',
  '#000075', '#469990', '#bfef45', '#fabed4', '#aaffc3',
  '#dcbeff', '#ffd8b1', '#a9a9a9', '#1f618d', '#cb4335'
];
const GOLDEN = 0.61803398875;

function generateColor(i) {
  // Vary hue (golden-ratio), saturation, and lightness to keep
  // overflow colors distinct from each other AND from the base palette.
  const hue = ((i * GOLDEN * 360) + 23) % 360;
  const sat = 55 + (i % 4) * 8;        // 55, 63, 71, 79
  const lig = 42 + ((i + 1) % 3) * 6;  // 42, 48, 54
  return `hsl(${Math.round(hue)}, ${sat}%, ${lig}%)`;
}

let moduleColorMap = new Map();   // moduleCode → color

function rebuildModuleColorMap(exams) {
  const codes = [...new Set(
    exams.map(e => String(e.moduleCode || '').toUpperCase()).filter(Boolean)
  )].sort();
  moduleColorMap = new Map();
  codes.forEach((code, i) => {
    moduleColorMap.set(code, i < BASE_PALETTE.length ? BASE_PALETTE[i] : generateColor(i));
  });
}

function colorFor(moduleCode) {
  const key = String(moduleCode || '').toUpperCase();
  return moduleColorMap.get(key) || '#7f8c8d';
}

/* ── Shared-venue filter (matches Shared Venues page) ─── */
const SHARED_VENUE_IDS = new Set([
  'F101', 'G_04_06', 'G_08_10', 'Exam_Hall_1', 'Exam_Hall_2'
]);
let labVenueIds = new Set();   // populated at init from classroom names

function isSharedVenueId(id) {
  return SHARED_VENUE_IDS.has(id) || labVenueIds.has(id);
}

/* ── Venue scope: 'all' venues in use, or 'shared' only ── */
const SCOPE_KEY = 'eau_venue_map_scope';
let venueScope = 'all';
try { if (localStorage.getItem(SCOPE_KEY) === 'shared') venueScope = 'shared'; } catch {}

function isVenueInScope(id) {
  return venueScope === 'all' || isSharedVenueId(id);
}

function setupScopeToggle() {
  const group = document.getElementById('venueScope');
  if (!group) return;
  const sync = () => {
    group.querySelectorAll('.filter-chip').forEach(b =>
      b.classList.toggle('active', b.dataset.scope === venueScope));
    const header = document.getElementById('scheduleCardHeader');
    if (header) header.textContent = venueScope === 'all' ? 'Schedule by Venue (all venues in use)' : 'Schedule by Shared Venue';
  };
  group.addEventListener('click', e => {
    const btn = e.target.closest('.filter-chip');
    if (!btn || btn.dataset.scope === venueScope) return;
    venueScope = btn.dataset.scope;
    try { localStorage.setItem(SCOPE_KEY, venueScope); } catch {}
    sync();
    refresh();
  });
  sync();
}

/* ── State ────────────────────────────────────────────── */
let allExams      = [];
let allClassrooms = [];
let classroomMap  = new Map();
let allSlots      = [];
let selectedKey   = null;

/* ── Slot grouping ────────────────────────────────────── */
/* A "slot" = one (date, startTime, endTime, venueId) group.
   It carries all exams that run in that venue at that time. */
function buildSlots(exams) {
  const map = new Map();   // key → slot
  for (const exam of exams) {
    const venueIds = getVenueIds(exam);
    if (!venueIds.length) continue;
    if (!exam.date || !exam.startTime || !exam.endTime) continue;
    for (const vid of venueIds) {
      if (!isVenueInScope(vid)) continue;
      const key = `${exam.date}|${exam.startTime}|${exam.endTime}|${vid}`;
      if (!map.has(key)) {
        map.set(key, {
          key,
          date: exam.date,
          startTime: exam.startTime,
          endTime: exam.endTime,
          venueId: vid,
          venueName: (classroomMap.get(vid) && classroomMap.get(vid).name) || vid,
          exams: []
        });
      }
      map.get(key).exams.push(exam);
    }
  }
  // Sort: date, startTime, endTime, then venueName — endTime keeps each
  // time slot's rows contiguous so the merged (rowspan) time cell lines up.
  return [...map.values()].sort((a, b) => {
    if (a.date !== b.date)           return a.date.localeCompare(b.date);
    if (a.startTime !== b.startTime) return a.startTime.localeCompare(b.startTime);
    if (a.endTime !== b.endTime)     return a.endTime.localeCompare(b.endTime);
    return a.venueName.localeCompare(b.venueName);
  });
}

/* ── Schedule table ───────────────────────────────────── */
function renderTable() {
  const tbody = document.getElementById('scheduleTableBody');
  if (!allSlots.length) {
    tbody.innerHTML = `<tr><td colspan="5" style="text-align:center;padding:24px;color:#888;font-style:italic;">No exams in ${venueScope === 'all' ? 'any venue' : 'shared venues'} yet.</td></tr>`;
    return;
  }

  // Compute rowspans for date and (date+time) so identical values merge visually.
  const rowSpan = (slots, fn) => {
    const counts = new Map();
    for (const s of slots) { const k = fn(s); counts.set(k, (counts.get(k)||0)+1); }
    const seen = new Set();
    return slots.map(s => {
      const k = fn(s);
      if (seen.has(k)) return 0;
      seen.add(k);
      return counts.get(k);
    });
  };
  const dateSpans = rowSpan(allSlots, s => s.date);
  const timeSpans = rowSpan(allSlots, s => `${s.date}|${s.startTime}|${s.endTime}`);

  let html = '';
  allSlots.forEach((slot, i) => {
    const modulesHtml = slot.exams.map(e => {
      const code = e.moduleCode || '—';
      const name = e.moduleName || '';
      const tip  = name ? `${code} — ${name}` : code;
      return `<span class="module-pill" style="background:${colorFor(code)};" title="${escHtml(tip)}">${escHtml(code)}</span>`;
    }).join('');

    const dateCell = dateSpans[i]
      ? `<td class="nowrap" rowspan="${dateSpans[i]}">${escHtml(formatDate(slot.date))}</td>
         <td class="nowrap" rowspan="${dateSpans[i]}">${escHtml(getDayName(slot.date))}</td>` : '';
    const timeCell = timeSpans[i]
      ? `<td class="nowrap" rowspan="${timeSpans[i]}">${escHtml(formatTime(slot.startTime))} – ${escHtml(formatTime(slot.endTime))}</td>` : '';

    html += `<tr data-key="${escHtml(slot.key)}"${slot.key === selectedKey ? ' class="selected"' : ''}>
      ${dateCell}
      ${timeCell}
      <td class="venue-cell nowrap">${escHtml(slot.venueName)}</td>
      <td class="modules-cell">${modulesHtml || '—'}</td>
    </tr>`;
  });
  tbody.innerHTML = html;

  tbody.querySelectorAll('tr[data-key]').forEach(tr => {
    tr.addEventListener('click', () => {
      const key = tr.dataset.key;
      tbody.querySelectorAll('tr.selected').forEach(r => r.classList.remove('selected'));
      tr.classList.add('selected');
      selectedKey = key;
      const slot = allSlots.find(s => s.key === key);
      if (slot) renderSeatMap(slot);
      // Portrait iPad: the map sits below the table, so bring it into view
      if (slot && window.matchMedia('(max-width: 1023px)').matches) {
        document.getElementById('mapPanelHeader').scrollIntoView({ behavior: 'smooth', block: 'start' });
      }
    });
  });
}

/* ── Seat map (right side) ────────────────────────────── */
function renderSeatMap(slot) {
  const header = document.getElementById('mapPanelHeader');
  const body   = document.getElementById('mapPanelBody');
  const classroom = classroomMap.get(slot.venueId);

  const venueLabel = classroom ? classroom.name : slot.venueId;
  header.innerHTML = `${escHtml(venueLabel)} <span style="font-size:11px;font-weight:400;opacity:0.85;margin-left:8px;">${escHtml(formatDate(slot.date))} · ${escHtml(formatTime(slot.startTime))}–${escHtml(formatTime(slot.endTime))}</span>`;

  if (!classroom) {
    body.innerHTML = `<p class="no-seats-msg">Venue "${escHtml(slot.venueId)}" not found in classroom definitions.</p>`;
    return;
  }
  if (slot.venueId === 'MSTeam' || (!getColumns(classroom).length || !getAllRows(classroom).length)) {
    // Virtual / no-fixed-seat venues — just show the module list
    const list = slot.exams.map(e => {
      const taken = (e.students || []).filter(s => (s.venueId || slot.venueId) === slot.venueId).length;
      return `<li><span class="module-pill" style="background:${colorFor(e.moduleCode)};">${escHtml(e.moduleCode || '—')}</span> ${escHtml(e.moduleName || '')} <span style="color:#666;">(${taken} students)</span></li>`;
    }).join('');
    body.innerHTML = `<p class="no-seats-msg">No fixed seats — virtual / open venue.</p>
      <ul style="font-size:13px; line-height:1.7; padding-left:18px; margin:8px 0 0;">${list}</ul>`;
    return;
  }

  // Build seat → {moduleCode, moduleName, studentName, studentId} map
  const seatToInfo = new Map();
  const moduleStats = new Map();   // code → { name, count }
  for (const exam of slot.exams) {
    const code = exam.moduleCode || '—';
    if (!moduleStats.has(code)) moduleStats.set(code, { name: exam.moduleName || '', count: 0 });
    for (const stu of (exam.students || [])) {
      // Only students whose venueId matches this slot's venue
      const sv = stu.venueId || exam.venueId || null;
      if (sv !== slot.venueId) continue;
      moduleStats.get(code).count++;
      if (!stu.seatAssigned) continue;
      seatToInfo.set(stu.seatAssigned, {
        moduleCode: code,
        moduleName: exam.moduleName || '',
        studentName: stu.studentName || '',
        studentId: stu.studentId || ''
      });
    }
  }

  const columns = getColumns(classroom);
  const allRows = getAllRows(classroom);
  const validSeats = new Set();
  if (classroom.columnRows) {
    for (const [col, rows] of Object.entries(classroom.columnRows))
      for (const row of rows) validSeats.add(`${col}${row}`);
  } else {
    for (const col of classroom.columns)
      for (const row of classroom.rows) validSeats.add(`${col}${row}`);
  }

  const totalSeats   = validSeats.size;
  const occupiedSeat = seatToInfo.size;

  // Legend
  let legendHtml = '';
  for (const [code, info] of moduleStats) {
    const placedHere = [...seatToInfo.values()].filter(v => v.moduleCode === code).length;
    legendHtml += `<span class="legend-item">
      <span class="legend-swatch" style="background:${colorFor(code)};"></span>
      <strong>${escHtml(code)}</strong>${info.name ? ` <span style="color:#666;">— ${escHtml(info.name)}</span>` : ''}
      <span class="legend-count">(${placedHere} seated / ${info.count} total)</span>
    </span>`;
  }

  // Meta
  const meta = `<div class="map-meta">
    <strong>Modules:</strong> ${moduleStats.size} ·
    <strong>Occupied seats:</strong> ${occupiedSeat} / ${totalSeats}
  </div>
  <div class="map-legend">${legendHtml}</div>`;

  // Grid
  const isLarge = columns.length > 8 || allRows.length > 10;
  const cellW   = isLarge ? 22 : 28;
  const cellCls = isLarge ? 'seat-cell seat-sm' : 'seat-cell';
  const gridCols = `24px repeat(${columns.length}, ${cellW}px)`;

  let grid = `<div class="seat-grid" style="grid-template-columns:${gridCols}">`;
  grid += '<div class="grid-corner"></div>';
  for (const col of columns) grid += `<div class="col-header">${escHtml(col)}</div>`;
  for (const row of allRows) {
    grid += `<div class="row-header">${row}</div>`;
    for (const col of columns) {
      const id = `${col}${row}`;
      if (!validSeats.has(id)) {
        grid += `<div class="${cellCls} gap" title="—"></div>`;
        continue;
      }
      const info = seatToInfo.get(id);
      if (info) {
        const bg = colorFor(info.moduleCode);
        const data = `data-seat="${escHtml(id)}" data-module-code="${escHtml(info.moduleCode)}" data-module-name="${escHtml(info.moduleName)}" data-student-name="${escHtml(info.studentName)}" data-student-id="${escHtml(info.studentId)}" data-color="${bg}"`;
        const disc = isDisciplinaryStudent(info.studentId) ? ' seat-disc' : '';
        grid += `<div class="${cellCls} occupied${disc}" style="background:${bg};" ${data}>${isLarge ? '' : escHtml(id)}</div>`;
      } else {
        grid += `<div class="${cellCls} empty" data-seat="${escHtml(id)}" data-empty="1">${isLarge ? '' : escHtml(id)}</div>`;
      }
    }
  }
  grid += '</div>';

  body.innerHTML = meta + grid;
  attachSeatHover(body);
}

/* ── Floating tooltip (shows module on seat hover) ────── */
function attachSeatHover(container) {
  const tt = document.getElementById('seatTooltip');
  if (!tt) return;

  const grid = container.querySelector('.seat-grid');
  if (!grid) return;

  const move = (e) => {
    const x = e.clientX, y = e.clientY;
    // Position with a small offset; flip sides if near the right/bottom edge
    const ttRect = tt.getBoundingClientRect();
    const pad = 14;
    let left = x + pad;
    let top  = y + pad;
    if (left + ttRect.width  > window.innerWidth)  left = x - ttRect.width  - pad;
    if (top  + ttRect.height > window.innerHeight) top  = y - ttRect.height - pad;
    tt.style.left = left + 'px';
    tt.style.top  = top  + 'px';
  };

  grid.addEventListener('mouseover', (e) => {
    const cell = e.target.closest('.seat-cell');
    if (!cell || !grid.contains(cell)) return;
    const seat = cell.dataset.seat;
    if (!seat) return;

    if (cell.dataset.empty === '1') {
      tt.innerHTML = `<div class="tt-seat">${escHtml(seat)}</div><div style="opacity:0.7;font-size:11px;">Empty seat</div>`;
    } else {
      const code = cell.dataset.moduleCode || '';
      const name = cell.dataset.moduleName || '';
      const sn   = cell.dataset.studentName || '';
      const sid  = cell.dataset.studentId || '';
      const bg   = cell.dataset.color || '#555';
      tt.innerHTML = `
        <div class="tt-seat">${escHtml(seat)}</div>
        <div class="tt-row">
          <span class="tt-label">Module</span>
          <span class="tt-pill" style="background:${bg};">${escHtml(code)}</span>
          ${name ? ` <span style="opacity:0.85;">${escHtml(name)}</span>` : ''}
        </div>
        ${sn ? `<div class="tt-row"><span class="tt-label">Student</span>${escHtml(sn)}${sid ? ` <span style="opacity:0.7;">(${escHtml(sid)})</span>` : ''}</div>` : ''}
        ${isDisciplinaryStudent(sid) ? '<div class="tt-row" style="color:#ffb4b4;font-weight:600;">🔒 Disciplinary list (seat fixed)</div>' : ''}
      `;
    }
    tt.classList.add('visible');
    move(e);
  });

  grid.addEventListener('mousemove', (e) => {
    if (!tt.classList.contains('visible')) return;
    if (!e.target.closest('.seat-cell')) return;
    move(e);
  });

  grid.addEventListener('mouseleave', () => {
    tt.classList.remove('visible');
  });
}

/* ── Stats bar ────────────────────────────────────────── */
function updateStats() {
  document.getElementById('totalSlotsCount').textContent  = allSlots.length.toLocaleString();
  const venues = new Set(allSlots.map(s => s.venueId));
  document.getElementById('usedVenuesCount').textContent  = venues.size.toLocaleString();
  let seated = 0;
  for (const slot of allSlots) {
    for (const exam of slot.exams) {
      for (const stu of (exam.students || [])) {
        if (stu.seatAssigned && (stu.venueId || exam.venueId) === slot.venueId) seated++;
      }
    }
  }
  document.getElementById('seatedStudentsCount').textContent = seated.toLocaleString();
}

/* ── Refresh ──────────────────────────────────────────── */
function refresh() {
  allExams = getExams();
  rebuildModuleColorMap(allExams);
  allSlots = buildSlots(allExams);
  renderTable();
  updateStats();
  // Re-render the right pane if a slot was previously selected
  if (selectedKey) {
    const slot = allSlots.find(s => s.key === selectedKey);
    if (slot) renderSeatMap(slot);
    else {
      selectedKey = null;
      document.getElementById('mapPanelHeader').textContent = 'Venue Seat Map';
      document.getElementById('mapPanelBody').innerHTML = '<p class="select-prompt">← Click a row to view its color-coded seat map.</p>';
    }
  }
}

/* ── Init ─────────────────────────────────────────────── */
(function init() {
  setupFileUI(
    document.getElementById('fileStatusDot'),
    document.getElementById('fileStatusText'),
    document.getElementById('connectFileBtn'),
    document.getElementById('exportFileBtn')
  );

  allClassrooms = getClassrooms();
  classroomMap  = new Map(allClassrooms.map(c => [c.id, c]));
  labVenueIds   = new Set(
    allClassrooms.filter(c => (c.name || '').toLowerCase().includes('lab')).map(c => c.id)
  );

  setupScopeToggle();
  refresh();
  window.addEventListener('examsUpdated', refresh);
})();
