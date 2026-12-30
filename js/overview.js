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
      pre.hidden = !pre.hidden; t.textContent = pre.hidden ? 'Show SQL' : 'Hide SQL'; return;
    }
    var label = function (txt) { t.textContent = txt; setTimeout(function () { t.textContent = 'Copy SQL'; }, 2500); };
    var fallback = function () {
      var r = document.createRange(); r.selectNodeContents(pre);
      var sel = window.getSelection(); sel.removeAllRanges(); sel.addRange(r);
      try { label(document.execCommand('copy') ? 'Copied' : 'Press Ctrl+C'); } catch (err) { label('Press Ctrl+C'); }
    };
    if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(pre.textContent).then(function () { label('Copied'); }, fallback);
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
