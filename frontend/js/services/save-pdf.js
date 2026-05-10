/* ══════════════════════════════════════════════════════════
   FOE Exam Planner — Save-as-PDF helper
   POSTs current localStorage to /api/pdf and downloads the
   server-rendered PDF. Falls back to window.print() if the
   backend is unreachable (e.g. static hosting).
   ══════════════════════════════════════════════════════════ */

'use strict';

(function () {
  const EXAMS_KEY         = 'eau_exam_planner_v1';
  const PRESENTATIONS_KEY = 'eau_presentations_v1';

  function readJson(key) {
    try { return JSON.parse(localStorage.getItem(key) || 'null'); }
    catch { return null; }
  }

  /**
   * @param {object} opts
   * @param {string}     opts.page       HTML file name (e.g. 'schedule.html')
   * @param {string}     [opts.filename] Download filename without extension
   * @param {object}     [opts.filters]  Form values to apply on the headless render
   * @param {string}     [opts.query]    Query string to forward (default: current page's)
   * @param {HTMLElement}[opts.button]   Button to disable + show progress on
   */
  async function savePagePdf(opts) {
    const button = opts.button || null;
    const original = button ? button.innerHTML : null;
    if (button) {
      button.disabled = true;
      button.innerHTML = '⏳ Generating…';
    }

    const exams         = readJson(EXAMS_KEY) || [];
    const presentations = readJson(PRESENTATIONS_KEY) || [];
    const fileBase = (opts.filename || 'export').replace(/[^a-z0-9\-_.]/gi, '_');

    try {
      const resp = await fetch('/api/pdf', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          page:          opts.page,
          query:         opts.query !== undefined ? opts.query : window.location.search,
          exams,
          presentations,
          filters:       opts.filters || null,
          filename:      fileBase
        })
      });

      if (!resp.ok) throw new Error(`Server returned ${resp.status}`);

      const blob = await resp.blob();
      const url  = URL.createObjectURL(blob);
      const a    = document.createElement('a');
      a.href     = url;
      a.download = `${fileBase}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err) {
      console.error('[savePagePdf]', err);
      alert(
        'Server-side PDF generation failed.\n\n' +
        'This feature requires the Express backend to be running.\n' +
        'Falling back to the browser print dialog — choose "Save as PDF".'
      );
      window.print();
    } finally {
      if (button) {
        button.disabled = false;
        button.innerHTML = original;
      }
    }
  }

  window.savePagePdf = savePagePdf;
})();
