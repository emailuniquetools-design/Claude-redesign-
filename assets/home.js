/* Home page: search + "I have a…" filter. Works without it too (the full list is plain HTML). */
(function () {
  var q = document.getElementById('q');
  var chips = Array.prototype.slice.call(document.querySelectorAll('.chip'));
  var groups = Array.prototype.slice.call(document.querySelectorAll('[data-group]'));
  var status = document.getElementById('status');
  var empty = document.getElementById('empty');
  var total = document.querySelectorAll('.tool').length;
  var active = null;

  var LABEL = { pdf: 'a PDF', image: 'an image', audio: 'an audio file', video: 'a video', text: 'text or HTML', font: 'a font', none: 'no file' };

  function esc(s) { return s.replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }

  function apply() {
    var terms = q.value.toLowerCase().trim().split(/\s+/).filter(Boolean);
    var shown = 0;
    groups.forEach(function (g) {
      var any = 0;
      g.querySelectorAll('li').forEach(function (li) {
        var a = li.firstElementChild;
        var hay = a.dataset.name + ' ' + a.dataset.desc + ' ' + g.querySelector('h2').textContent.toLowerCase();
        var ok = terms.every(function (t) { return hay.indexOf(t) > -1; });
        if (ok && active) ok = (' ' + a.dataset.in + ' ').indexOf(' ' + active + ' ') > -1;
        li.hidden = !ok;
        if (ok) any++;
        var nm = a.querySelector('.tool-name'), orig = nm.dataset.t || (nm.dataset.t = nm.textContent);
        nm.innerHTML = ok && terms.length ? terms.reduce(function (h, t) {
          return h.replace(new RegExp('(' + t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&') + ')', 'ig'), '<mark>$1</mark>');
        }, esc(orig)) : esc(orig);
      });
      g.hidden = !any;
      g.querySelector('[data-count]').textContent = any;
      shown += any;
    });
    empty.hidden = shown > 0;
    var parts = [];
    if (active) parts.push('for ' + LABEL[active]);
    if (terms.length) parts.push('matching “' + q.value.trim() + '”');
    status.textContent = parts.length ? shown + (shown === 1 ? ' tool ' : ' tools ') + parts.join(' ') : '';
    var u = new URL(location.href);
    q.value.trim() ? u.searchParams.set('q', q.value.trim()) : u.searchParams.delete('q');
    active ? u.searchParams.set('have', active) : u.searchParams.delete('have');
    history.replaceState(null, '', u);
  }

  function setChip(v) {
    active = (active === v) ? null : v;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.in === active)); });
    apply();
  }

  chips.forEach(function (c) { c.addEventListener('click', function () { setChip(c.dataset.in); }); });
  q.addEventListener('input', apply);
  document.getElementById('reset').addEventListener('click', function () {
    q.value = ''; active = null;
    chips.forEach(function (c) { c.setAttribute('aria-pressed', 'false'); });
    apply(); q.focus();
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === '/' && document.activeElement !== q && !/input|textarea|select/i.test(document.activeElement.tagName)) {
      e.preventDefault(); q.focus();
    }
  });

  var p = new URLSearchParams(location.search);
  if (p.get('q')) q.value = p.get('q');
  if (p.get('have') && LABEL[p.get('have')]) { active = p.get('have'); chips.forEach(function (c) { c.setAttribute('aria-pressed', String(c.dataset.in === active)); }); }
  if (q.value || active) apply();
})();
