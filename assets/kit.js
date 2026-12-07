/* Unique Tools kit: tiny helpers shared by every tool. Exposes window.UT. */
(function () {
  var UT = window.UT = {};

  /* Third-party libraries, loaded only when a tool asks for them. Versions are pinned. */
  var LIBS = {
    pdfjs:   { url: 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.min.js', global: 'pdfjsLib',
               after: function () { pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js'; } },
    pdflib:  { url: 'https://cdnjs.cloudflare.com/ajax/libs/pdf-lib/1.17.1/pdf-lib.min.js', global: 'PDFLib' },
    jszip:   { url: 'https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js', global: 'JSZip' },
    jspdf:   { url: 'https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js', global: 'jspdf' },
    xlsx:    { url: 'https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js', global: 'XLSX' },
    qrcode:  { url: 'https://cdn.jsdelivr.net/npm/qrcode@1.5.3/build/qrcode.min.js', global: 'QRCode' },
    jsqr:    { url: 'https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.js', global: 'jsQR' },
    opentype:{ url: 'https://cdnjs.cloudflare.com/ajax/libs/opentype.js/1.3.4/opentype.min.js', global: 'opentype' },
    lamejs:  { url: 'https://unpkg.com/lamejs@1.2.0/lame.min.js', global: 'lamejs' },
    sortable:{ url: 'https://cdn.jsdelivr.net/npm/sortablejs@1.15.0/Sortable.min.js', global: 'Sortable' }
  };
  var pending = {};
  /* UT.lib('pdfjs', 'pdflib') -> Promise that resolves when all are ready. Rejects with a readable Error. */
  UT.lib = function () {
    return Promise.all([].slice.call(arguments).map(function (name) {
      var L = LIBS[name];
      if (!L) return Promise.reject(new Error('Unknown library ' + name));
      if (window[L.global]) { if (L.after && !L._done) { L.after(); L._done = true; } return Promise.resolve(); }
      return pending[name] || (pending[name] = new Promise(function (res, rej) {
        var s = document.createElement('script');
        s.src = L.url; s.async = true;
        s.onload = function () { if (L.after) { L.after(); L._done = true; } res(); };
        s.onerror = function () { delete pending[name]; rej(new Error('Could not load a helper library. Check your internet connection and try again.')); };
        document.head.appendChild(s);
      }));
    }));
  };

  UT.$ = function (sel, root) { return (root || document).querySelector(sel); };
  UT.$$ = function (sel, root) { return [].slice.call((root || document).querySelectorAll(sel)); };

  UT.esc = function (s) { return String(s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };

  UT.bytes = function (n) {
    if (n < 1024) return n + ' B';
    var u = ['KB', 'MB', 'GB'], i = -1;
    do { n /= 1024; i++; } while (n >= 1024 && i < 2);
    return n.toFixed(n < 10 ? 1 : 0) + ' ' + u[i];
  };

  var toastEl, toastTimer;
  UT.toast = function (msg) {
    if (!toastEl) { toastEl = document.createElement('div'); toastEl.className = 'toast'; toastEl.setAttribute('role', 'status'); document.body.appendChild(toastEl); }
    toastEl.textContent = msg; toastEl.classList.add('show');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { toastEl.classList.remove('show'); }, 2200);
  };

  UT.copy = function (text, doneMsg) {
    var ok = function () { UT.toast(doneMsg || 'Copied'); };
    if (navigator.clipboard && window.isSecureContext) {
      return navigator.clipboard.writeText(text).then(ok, fallback);
    }
    function fallback() {
      var t = document.createElement('textarea'); t.value = text; t.style.position = 'fixed'; t.style.opacity = '0';
      document.body.appendChild(t); t.select();
      try { document.execCommand('copy'); ok(); } catch (e) { UT.toast('Copy failed. Select the text and copy it yourself.'); }
      t.remove();
    }
    fallback();
  };

  /* UT.save(blobOrString, 'name.ext', 'mime') downloads a file. */
  UT.save = function (data, name, type) {
    var blob = data instanceof Blob ? data : new Blob([data], { type: type || 'application/octet-stream' });
    var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name;
    document.body.appendChild(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
  };

  UT.read = function (file, as) {
    return new Promise(function (res, rej) {
      var r = new FileReader(); r.onload = function () { res(r.result); }; r.onerror = function () { rej(new Error('Could not read ' + file.name)); };
      as === 'text' ? r.readAsText(file) : as === 'dataurl' ? r.readAsDataURL(file) : r.readAsArrayBuffer(file);
    });
  };

  UT.image = function (fileOrUrl) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = typeof fileOrUrl === 'string' ? fileOrUrl : URL.createObjectURL(fileOrUrl);
      img.onload = function () { res(img); }; img.onerror = function () { rej(new Error('That file could not be opened as an image.')); };
      img.src = url;
    });
  };

  UT.canvasBlob = function (canvas, type, q) {
    return new Promise(function (res, rej) { canvas.toBlob(function (b) { b ? res(b) : rej(new Error('Could not create the image.')); }, type || 'image/png', q); });
  };

  /* Drop zone: <label class="drop"><input type="file" ...>…</label>
     UT.drop(labelEl, { multiple, accept: 'application/pdf'|['image/'...] , onFiles(files) }) */
  UT.drop = function (el, opts) {
    opts = opts || {};
    var input = el.querySelector('input[type=file]');
    if (opts.multiple) input.multiple = true;
    function accepted(f) {
      if (!opts.accept) return true;
      var a = [].concat(opts.accept);
      return a.some(function (p) { return p.charAt(0) === '.' ? f.name.toLowerCase().slice(-p.length) === p.toLowerCase() : f.type.indexOf(p) === 0; });
    }
    function handle(list) {
      var files = [].slice.call(list).filter(accepted);
      if (!files.length) { UT.toast('That file type is not supported here.'); return; }
      if (!opts.multiple) files = files.slice(0, 1);
      opts.onFiles(files);
    }
    input.addEventListener('change', function () { if (input.files.length) handle(input.files); input.value = ''; });
    ['dragenter', 'dragover'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.preventDefault(); el.classList.add('over'); }); });
    ['dragleave', 'drop'].forEach(function (ev) { el.addEventListener(ev, function (e) { e.preventDefault(); el.classList.remove('over'); }); });
    el.addEventListener('drop', function (e) { if (e.dataTransfer && e.dataTransfer.files.length) handle(e.dataTransfer.files); });
  };

  /* Show a readable error in an element with class "error" (creates it if needed). */
  UT.fail = function (el, err) {
    el.className = 'error'; el.hidden = false; el.textContent = (err && err.message) ? err.message : String(err);
  };

  /* Segmented control helper: UT.seg(containerEl, onChange) -> get()/set(v). Buttons need data-v. */
  UT.seg = function (el, onChange) {
    var btns = UT.$$('button', el), val = null;
    function set(v, silent) { val = v; btns.forEach(function (b) { b.setAttribute('aria-pressed', String(b.dataset.v === v)); }); if (!silent && onChange) onChange(v); }
    btns.forEach(function (b) { b.type = 'button'; b.addEventListener('click', function () { set(b.dataset.v); }); });
    var pre = btns.filter(function (b) { return b.getAttribute('aria-pressed') === 'true'; })[0] || btns[0];
    set(pre.dataset.v, true);
    return { get: function () { return val; }, set: set };
  };
})();
