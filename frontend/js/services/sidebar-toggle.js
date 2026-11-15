/* ══════════════════════════════════════════════════════════
   Sidebar toggle — sidebar is hidden by default and slides in
   over the page when the ☰ button in the top bar is clicked.
   ══════════════════════════════════════════════════════════ */
(function () {
  'use strict';

  document.addEventListener('DOMContentLoaded', function () {
    var sidebar = document.querySelector('.sidebar');
    if (!sidebar) return;

    var btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'sidebar-toggle-btn no-print';
    btn.title = 'Show menu';
    btn.setAttribute('aria-label', 'Toggle menu');
    btn.setAttribute('aria-expanded', 'false');
    btn.innerHTML = '<span></span><span></span><span></span>';

    // Put the button at the left of the top bar; pages without one get a floating button
    var topbar = document.querySelector('.main-content .topbar');
    if (topbar) {
      var left = document.createElement('div');
      left.className = 'topbar-left';
      var first = topbar.firstElementChild;
      topbar.insertBefore(left, first);
      left.appendChild(btn);
      if (first) left.appendChild(first);
    } else {
      btn.classList.add('sidebar-toggle-floating');
      document.body.appendChild(btn);
    }

    var backdrop = document.createElement('div');
    backdrop.className = 'sidebar-backdrop no-print';
    document.body.appendChild(backdrop);

    function setOpen(open) {
      document.body.classList.toggle('sidebar-open', open);
      btn.setAttribute('aria-expanded', open ? 'true' : 'false');
      btn.title = open ? 'Hide menu' : 'Show menu';
    }

    btn.addEventListener('click', function () {
      setOpen(!document.body.classList.contains('sidebar-open'));
    });
    backdrop.addEventListener('click', function () { setOpen(false); });
    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape') setOpen(false);
    });
  });
}());
