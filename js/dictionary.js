/* ILST Calculation Guide: Dictionary page renderer
 * Draws content whose "kind" is "dictionary" (content/dictionary.json) through the hook in js/app.js.
 * Each entry gets the anchor #<page-id>--<entry key>, e.g. #dictionary--buffer.
 * Entry fields: key, term, aka, summary, sections[], sources[].
 *   section: { side (a key of sideLabels), title, paras | text, formula, table, list, after, example, exampleLabel, links: [{ href, text, note }] }
 *   source:  { text, href, note } for a web page, or { doc, where } for a local document
 */
(function () {
  'use strict';
  var hook = window.ILSTGuide = window.ILSTGuide || { renderers: {} };
  hook.renderers = hook.renderers || {};

  hook.renderers.dictionary = function (page, key, api) {
    var esc = api.esc;
    var sides = page.sideLabels || {};
    var anchor = function (e) { return page.id + '--' + e.key; };
    var entries = page.entries || [];

    var index = entries.length ? '<nav class="dict-index" aria-label="' + esc(page.indexLabel || 'Terms') + '">' +
      '<span class="eyebrow">' + esc(page.indexLabel || 'Terms') + '</span>' +
      '<ul>' + entries.map(function (e) {
        return '<li><a class="dict-chip' + (e.key === key ? ' on' : '') + '" href="#' + esc(anchor(e)) + '">' + esc(e.term) + '</a></li>';
      }).join('') + '</ul></nav>' : '';

    function links(list) {
      if (!list || !list.length) return '';
      return '<ul class="dict-links">' + list.map(function (l) {
        var ext = /^https?:/.test(l.href);
        return '<li><a href="' + esc(l.href) + '"' + (ext ? ' target="_blank" rel="noopener"' : '') + '>' + esc(l.text) + (ext ? ' ↗' : '') + '</a>' +
          (l.note ? ' <span>' + esc(l.note) + '</span>' : '') + '</li>';
      }).join('') + '</ul>';
    }
    function section(s) {
      var label = sides[s.side] || '';
      return '<section class="dict-sec' + (s.side ? ' dict-sec-' + esc(s.side) : '') + '">' +
        (label ? '<span class="eyebrow dict-side">' + esc(label) + '</span>' : '') +
        (s.title ? '<h3 class="dict-sec-title">' + esc(s.title) + '</h3>' : '') +
        api.explain(s) + links(s.links) + '</section>';
    }
    function sources(list) {
      if (!list || !list.length) return '';
      return '<div class="sources"><div class="eyebrow">' + esc(page.sourcesLabel || 'Sources') + '</div><ul>' + list.map(function (s) {
        if (s.href) return '<li><a href="' + esc(s.href) + '" target="_blank" rel="noopener">' + esc(s.text) + ' ↗</a>' + (s.note ? ' · ' + esc(s.note) : '') + '</li>';
        return '<li><code>' + esc(s.doc) + '</code>' + (s.where ? ' · ' + esc(s.where) : '') + '</li>';
      }).join('') + '</ul></div>';
    }
    var body = entries.map(function (e) {
      return '<article class="dict-entry" id="' + esc(anchor(e)) + '">' +
        '<header class="dict-head"><h2 class="dict-term"><a href="#' + esc(anchor(e)) + '">' + esc(e.term) + '</a></h2>' +
          (e.aka ? '<p class="dict-aka">' + esc(e.aka) + '</p>' : '') + '</header>' +
        (e.summary ? '<section class="plain">' + api.h2(page.summaryLabel || 'In plain language') + '<p>' + esc(e.summary) + '</p></section>' : '') +
        (e.sections || []).map(section).join('') +
        sources(e.sources) +
      '</article>';
    }).join('');

    return '<main class="main" id="main">' +
      '<div class="main-head"><div class="eyebrow">' + esc(page.title || '') + '</div><h1>' + esc(page.name) + '</h1>' +
        (page.intro ? '<p>' + esc(page.intro) + '</p>' : '') + '</div>' +
      '<div class="main-body">' + index + body + '</div>' +
    '</main>';
  };
})();
