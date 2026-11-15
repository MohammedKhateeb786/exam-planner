const express = require('express');
const router = express.Router();
const puppeteer = require('puppeteer');

const EXAMS_KEY         = 'eau_exam_planner_v1';
const PRESENTATIONS_KEY = 'eau_presentations_v1';

// Reuse one browser instance across requests — saves ~1s per call after warm-up.
let _browserPromise = null;
function getBrowser() {
  if (!_browserPromise) {
    _browserPromise = puppeteer.launch({
      headless: true,
      args: ['--no-sandbox', '--disable-setuid-sandbox']
    }).catch((err) => {
      _browserPromise = null;
      throw err;
    });
  }
  return _browserPromise;
}

/**
 * Per-page PDF config. Matches each page's @media print / @page rule.
 *   format / landscape   → puppeteer page.pdf() args
 *   waitFor              → optional CSS selector waited on before capture
 *   readyText            → optional text whose disappearance signals readiness
 *                          (used to defeat "Loading…" placeholders)
 */
const PAGE_CONFIG = {
  'schedule.html':              { format: 'A3', landscape: false },
  'schedule-invigilators.html': { format: 'A3', landscape: true  },
  'presentation-schedule.html': { format: 'A3', landscape: false },
  'attendance-print.html':      { format: 'A4', landscape: false, waitFor: '#printContent .print-page' },
  'seating-print.html':         { format: 'A4', landscape: false, waitFor: '#printContent .print-page' },
  'invigilator-report.html':    { format: 'A3', landscape: true  },
  'shared-modules.html':        { format: 'A4', landscape: true  },
  'shared-venues.html':         { format: 'A4', landscape: false }
};

router.post('/', async (req, res) => {
  const {
    page: targetPage = 'schedule.html',
    query = '',
    exams,
    presentations,
    filters,
    filename
  } = req.body || {};

  const cfg = PAGE_CONFIG[targetPage];
  if (!cfg) return res.status(400).json({ error: `Unsupported page: ${targetPage}` });
  if (!Array.isArray(exams)) return res.status(400).json({ error: 'Body must include exams array' });

  const origin = `${req.protocol}://${req.get('host')}`;
  const qs = query ? (query.startsWith('?') ? query : `?${query}`) : '';
  const url = `${origin}/${targetPage}${qs}`;

  let pdfPage;
  try {
    const browser = await getBrowser();
    pdfPage = await browser.newPage();

    // Bind localStorage to the origin first, then inject app data.
    await pdfPage.goto(`${origin}/index.html`, { waitUntil: 'domcontentloaded' });
    await pdfPage.evaluate((examsKey, presKey, ex, pr) => {
      localStorage.setItem(examsKey, JSON.stringify(ex || []));
      if (Array.isArray(pr)) localStorage.setItem(presKey, JSON.stringify(pr));
    }, EXAMS_KEY, PRESENTATIONS_KEY, exams, presentations);

    await pdfPage.goto(url, { waitUntil: 'networkidle0' });

    // Apply form filters (e.g. examType, semester on schedule.html).
    if (filters && typeof filters === 'object') {
      await pdfPage.evaluate((f) => {
        for (const [id, v] of Object.entries(f)) {
          if (v == null) continue;
          const el = document.getElementById(id);
          if (el) {
            el.value = v;
            el.dispatchEvent(new Event('change', { bubbles: true }));
          }
        }
      }, filters);
      await new Promise(r => setTimeout(r, 200));
    }

    // Wait for content to render — defeats "Loading…" placeholders.
    if (cfg.waitFor) {
      await pdfPage.waitForSelector(cfg.waitFor, { timeout: 10000 }).catch(() => {});
    } else {
      // Generic: wait for any element containing the literal text "Loading" to vanish.
      await pdfPage.waitForFunction(() => {
        const nodes = Array.from(document.querySelectorAll('body *'));
        return !nodes.some(n => /loading/i.test(n.textContent || '') && n.children.length === 0);
      }, { timeout: 10000 }).catch(() => {});
    }

    await pdfPage.emulateMediaType('print');

    const pdf = await pdfPage.pdf({
      format: cfg.format,
      landscape: !!cfg.landscape,
      printBackground: true,
      preferCSSPageSize: true
    });

    const buf = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
    const safeName = (filename || 'export').replace(/[^a-z0-9\-_.]/gi, '_');
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Length', buf.length);
    res.setHeader('Content-Disposition', `attachment; filename="${safeName}.pdf"`);
    res.end(buf);
  } catch (err) {
    console.error('[pdf] generation failed:', err);
    res.status(500).json({ error: 'PDF generation failed', detail: err.message });
  } finally {
    if (pdfPage) await pdfPage.close().catch(() => {});
  }
});

/**
 * Batch render — used by "Download All Sheets" on the exam list.
 * Body: { exams, presentations, jobs: [{ page, examId }] }
 * Reuses one tab (data injected once) and returns each PDF as base64:
 *   { results: [{ page, examId, pdf } | { page, examId, error }] }
 * The client sends small batches so it can show progress and build the ZIP.
 */
router.post('/batch', async (req, res) => {
  const { exams, presentations, jobs } = req.body || {};
  if (!Array.isArray(exams)) return res.status(400).json({ error: 'Body must include exams array' });
  if (!Array.isArray(jobs))  return res.status(400).json({ error: 'Body must include jobs array' });

  const origin = `${req.protocol}://${req.get('host')}`;
  const results = [];

  let pdfPage;
  try {
    const browser = await getBrowser();
    pdfPage = await browser.newPage();

    await pdfPage.goto(`${origin}/index.html`, { waitUntil: 'domcontentloaded' });
    await pdfPage.evaluate((examsKey, presKey, ex, pr) => {
      localStorage.setItem(examsKey, JSON.stringify(ex || []));
      if (Array.isArray(pr)) localStorage.setItem(presKey, JSON.stringify(pr));
    }, EXAMS_KEY, PRESENTATIONS_KEY, exams, presentations);
    await pdfPage.emulateMediaType('print');

    for (const job of jobs) {
      const { page: targetPage, examId } = job || {};
      const cfg = PAGE_CONFIG[targetPage];
      if (!cfg || !examId) {
        results.push({ page: targetPage, examId, error: 'Invalid job' });
        continue;
      }
      try {
        await pdfPage.goto(`${origin}/${targetPage}?examId=${encodeURIComponent(examId)}`, { waitUntil: 'networkidle0' });
        if (cfg.waitFor) await pdfPage.waitForSelector(cfg.waitFor, { timeout: 10000 }).catch(() => {});
        const pdf = await pdfPage.pdf({
          format: cfg.format,
          landscape: !!cfg.landscape,
          printBackground: true,
          preferCSSPageSize: true
        });
        const buf = Buffer.isBuffer(pdf) ? pdf : Buffer.from(pdf);
        results.push({ page: targetPage, examId, pdf: buf.toString('base64') });
      } catch (err) {
        results.push({ page: targetPage, examId, error: err.message });
      }
    }

    res.json({ results });
  } catch (err) {
    console.error('[pdf] batch generation failed:', err);
    res.status(500).json({ error: 'PDF generation failed', detail: err.message });
  } finally {
    if (pdfPage) await pdfPage.close().catch(() => {});
  }
});

module.exports = router;
