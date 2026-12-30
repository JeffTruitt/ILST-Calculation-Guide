/* ILST Calculation Guide: Start here (overview) page renderer
 * Draws content whose "kind" is "overview" (content/overview.json) through the hook in js/app.js.
 * Anchors: #overview (top, the reservoir) and #overview--report (the report view).
 * The two graphics are HTML in content/overview.json (reservoirHtml, reportHtml), from the Claude Design canvas
 * "ILST guide landing page: sources and uses". Links are plain hashes such as #loans--rollover.
 */
(function () {
  'use strict';
  var hook = window.ILSTGuide = window.ILSTGuide || { renderers: {} };
  hook.renderers = hook.renderers || {};

  function fit(root) {
    (root || document).querySelectorAll('.ovw-scale').forEach(function (box) {
      var art = box.firstElementChild; if (!art) return;
      var s = Math.min(1, box.clientWidth / 1600);
      art.style.transform = 'scale(' + s + ')';
      box.style.height = Math.ceil(1070 * s) + 'px';
    });
  }
  window.addEventListener('resize', function () { fit(); });
  document.addEventListener('click', function (e) {
    var t = e.target.closest && e.target.closest('[data-ovw-copy],[data-ovw-toggle]');
    if (!t) return;
    var sec = t.closest('section'), pre = sec && sec.querySelector('[data-ovw-sql]');
    if (!pre) return;
    if (t.hasAttribute('data-ovw-toggle')) {
      pre.hidden = !pre.hidden; t.textContent = pre.hidden ? 'SHOW SQL' : 'HIDE SQL';
      t.setAttribute('aria-expanded', String(!pre.hidden)); return;
    }
    var label = function (txt, ok) {
      t.textContent = txt; t.classList.toggle('done', !!ok);
      clearTimeout(t._ovwT);
      t._ovwT = setTimeout(function () { t.textContent = 'COPY SQL'; t.classList.remove('done'); }, 2500);
    };
    var fallback = function () {
      var r = document.createRange(); r.selectNodeContents(pre);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try { if (document.execCommand('copy')) label('COPIED', true); else label('PRESS CTRL+C'); } catch (err) { label('PRESS CTRL+C'); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(pre.textContent).then(function () { label('COPIED', true); }, fallback);
    else fallback();
  });

  hook.renderers.overview = function (page, key, api) {
    // fit() shrinks the reservoir after app.js has already scrolled to the tab anchor, so scroll again
    setTimeout(function () {
      fit();
      var target = key && document.getElementById('overview--' + key);
      if (target) target.scrollIntoView();
    }, 0);
    return '<div class="main ovw-main">' +
      '<div class="ovw-scale" id="overview--reservoir">' + (page.reservoirHtml || '') + '</div>' +
      '<div id="overview--report">' + (page.reportHtml || '') + '</div>' +
    '</div>';
  };
})();
