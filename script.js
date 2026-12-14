/* State of AI in IT 2027 – Webflow page behaviour.
   Markup and styles live in Webflow; this file renders charts from data attributes,
   and adds reveal-on-scroll, theme toggle, hero waves, active TOC link and count-ups.
   ES5 only. */
(function () {
  var root = document.querySelector('.page_wrapper.in-soa27');
  if (!root) return;
  var reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var hasIO = 'IntersectionObserver' in window;

  function each(sel, fn, scope) {
    var list = (scope || document).querySelectorAll(sel);
    for (var i = 0; i < list.length; i++) fn(list[i], i);
  }
  function esc(s) {
    return String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  /* ---------- theme (Webflow variable mode on .is-dark combo) ---------- */
  var KEY = 'soai27-theme';
  function setTheme(t) {
    if (t === 'dark') root.classList.add('is-dark'); else root.classList.remove('is-dark');
    each('[data-soa-theme]', function (b) {
      b.setAttribute('aria-pressed', String(b.getAttribute('data-soa-theme') === t));
    });
    if (drawWaves) drawWaves.recolor();
  }
  // no stored choice = follow the OS setting (and its live changes)
  var sys = window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)');
  var saved = null;
  try { var s = localStorage.getItem(KEY); if (s === 'dark' || s === 'light') saved = s; } catch (e) {}
  if (!saved) saved = sys && sys.matches ? 'dark' : 'light';
  if (sys && sys.addEventListener) sys.addEventListener('change', function (e) {
    var picked = null;
    try { picked = localStorage.getItem(KEY); } catch (err) {}
    if (!picked) setTheme(e.matches ? 'dark' : 'light');
  });
  each('[data-soa-theme]', function (b) {
    b.setAttribute('role', 'button');
    b.addEventListener('click', function (e) {
      e.preventDefault();
      var t = b.getAttribute('data-soa-theme');
      try { localStorage.setItem(KEY, t); } catch (err) {}
      if (root.classList.contains('is-dark') === (t === 'dark')) return;
      // crossfade the whole page; browsers without View Transitions just switch
      if (document.startViewTransition && !reduce) document.startViewTransition(function () { setTheme(t); });
      else setTheme(t);
    });
  });

  /* ---------- charts ---------- */
  // data-soa-data="Label|value|optional note;Label|value"
  function parse(str) {
    var rows = [];
    (str || '').split(';').forEach(function (part) {
      var bits = part.split('|');
      if (bits.length < 2) return;
      var v = parseFloat(bits[1]);
      if (isNaN(v)) return;
      rows.push({ l: bits[0].trim(), v: v, n: bits[2] ? bits[2].trim() : '' });
    });
    return rows;
  }
  function maxOf(rows) { var m = 0; rows.forEach(function (r) { if (r.v > m) m = r.v; }); return m; }

  var BC = ['var(--soa27c-1)', 'var(--soa27c-2)', 'var(--soa27c-3)'];
  var FILL = ['var(--soa27c-1)', 'url(#soa27-ph2)', 'url(#soa27-pd3)', 'var(--soa27c-2)', 'url(#soa27-ph21)', 'url(#soa27-pc3)'];

  function rowChart(rows) {
    var mx = maxOf(rows), sc = mx * 1.22 || 1;
    return '<div class="soa27c-hb">' + rows.map(function (r, i) {
      var w = (r.v / sc * 100).toFixed(1);
      return '<div class="soa27c-hr"><div class="soa27c-nm">' + esc(r.l) + '</div><div class="soa27c-track" style="--w:' + w + '">' +
        '<div class="soa27c-bar' + (r.v === mx ? ' is-lead' : '') + '" style="--bc:' + BC[i % 3] + ';transition-delay:' + (i * 70) + 'ms"></div>' +
        '<span class="soa27c-val" style="transition-delay:' + (i * 70) + 'ms">' + r.v + '%</span></div></div>';
    }).join('') + '</div>';
  }
  function colChart(rows) {
    var mx = maxOf(rows), sc = mx * 1.12 || 1;
    return '<div class="soa27c-cw"><div class="soa27c-cb">' + rows.map(function (r, i) {
      return '<div class="soa27c-cc"><div class="soa27c-vb' + (r.v === mx ? ' is-lead' : '') + '" style="--bc:' + BC[i % 3] + ';--h:' + (r.v / sc * 100).toFixed(1) + ';transition-delay:' + (i * 80) + 'ms">' +
        '<em style="transition-delay:' + (700 + i * 80) + 'ms">' + r.v + '%</em></div></div>';
    }).join('') + '</div><div class="soa27c-cl">' + rows.map(function (r) { return '<span>' + esc(r.l) + '</span>'; }).join('') + '</div></div>';
  }
  function pieChart(rows) {
    var C = 2 * Math.PI * 70, gap = 3, tot = 0, start = 0, top = rows[0];
    rows.forEach(function (r) { tot += r.v; if (r.v > top.v) top = r; });
    var circles = rows.map(function (r, i) {
      var len = C * r.v / tot;
      var o = '<circle class="soa27c-dsl" cx="100" cy="100" r="70" style="stroke:' + FILL[i % 6] + ';transition-delay:' + (i * 130) + 'ms" stroke-dasharray="0 440" stroke-dashoffset="' + (-start).toFixed(2) +
        '" data-len="' + Math.max(len - gap, 1).toFixed(1) + '" data-c="' + C.toFixed(1) + '"/>';
      start += len;
      return o;
    }).join('');
    var lab = top.l.length <= 16 ? top.l : 'top response';
    return '<div class="soa27c-donut"><div class="soa27c-dwrap"><svg viewBox="0 0 200 200" role="img" aria-label="Donut chart">' + circles + '</svg>' +
      '<div class="soa27c-dc"><b><span data-soa-count="' + top.v + '">' + top.v + '</span>%</b><span>' + esc(lab) + '</span></div></div>' +
      '<ul class="soa27c-leg">' + rows.map(function (r, i) {
        return '<li><span class="soa27c-sw soa27c-f' + (i % 6) + '"></span><span>' + esc(r.l) + (r.n ? '<small>' + esc(r.n) + '</small>' : '') + '</span><b>' + r.v + '%</b></li>';
      }).join('') + '</ul></div>';
  }
  var RENDER = { row: rowChart, col: colChart, pie: pieChart };

  // shared SVG fill patterns for donut slices
  var defs = document.createElement('div');
  defs.setAttribute('aria-hidden', 'true');
  defs.style.cssText = 'position:absolute;width:0;height:0;overflow:hidden';
  var pat = '';
  [1, 2, 3].forEach(function (n) {
    var c = 'var(--soa27c-' + n + ')';
    pat += '<pattern id="soa27-ph' + n + '" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><rect width="1.2" height="8" style="fill:' + c + '"/></pattern>' +
      '<pattern id="soa27-ph2' + n + '" width="8" height="8" patternUnits="userSpaceOnUse" patternTransform="rotate(-45)"><rect width="1.2" height="8" style="fill:' + c + '"/></pattern>' +
      '<pattern id="soa27-pd' + n + '" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="3.5" cy="3.5" r="1.3" style="fill:' + c + '"/></pattern>' +
      '<pattern id="soa27-pc' + n + '" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 0L8 8M8 0L0 8" style="stroke:' + c + '" stroke-width="1"/></pattern>';
  });
  defs.innerHTML = '<svg width="0" height="0"><defs>' + pat + '</defs></svg>';
  root.appendChild(defs);

  each('[data-soa-chart]', function (el) {
    var fn = RENDER[el.getAttribute('data-soa-chart')];
    var rows = parse(el.getAttribute('data-soa-data'));
    if (fn && rows.length) el.innerHTML = fn(rows);
  });

  /* ---------- reveal + count-up ---------- */
  function countUp(el) {
    var to = parseFloat(el.getAttribute('data-soa-count')), t0 = null;
    if (reduce || isNaN(to)) return;
    function step(ts) {
      if (t0 === null) t0 = ts;
      var p = Math.min((ts - t0) / 1100, 1);
      el.textContent = p < 1 ? Math.round(to * (1 - Math.pow(1 - p, 3))) : to;
      if (p < 1) requestAnimationFrame(step);
    }
    el.textContent = 0;
    requestAnimationFrame(step);
  }
  function reveal(sec) {
    sec.classList.add('is-in');
    each('[data-soa-count]', countUp, sec);
    each('.soa27c-dsl', function (c) {
      var l = parseFloat(c.getAttribute('data-len')), C = parseFloat(c.getAttribute('data-c'));
      c.setAttribute('stroke-dasharray', l + ' ' + (C - l));
    }, sec);
  }
  // stagger text inside each section (hero items carry .soa27_rv in Webflow already)
  each('[data-soa-io]', function (sec) {
    if (sec.id === 'top') return;
    each('.soa27_lbl, .soa27_body > *, .soa27_q, .soa27_src, .soa27_eyebrow, .soa27_qtxt, .soa27_att, .soa27_ph, .soa27_cell, .soa27_dl > *, .soa27_tlink, .soa27_note, .soa27_stat, .soa27_dl_tx > *, .soa27_bkw, .soa27_form', function (e, i) {
      e.classList.add('soa27_rv');
      e.style.transitionDelay = Math.min(i * 70, 800) + 'ms';
    }, sec);
  });
  each('#top .soa27_rv', function (e, i) { e.style.transitionDelay = (120 + i * 160) + 'ms'; });

  var secs = document.querySelectorAll('[data-soa-io]');
  if (hasIO && !reduce) {
    root.classList.add('soa27-js');
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) { if (e.isIntersecting) { reveal(e.target); io.unobserve(e.target); } });
    }, { threshold: 0.2 });
    for (var i = 0; i < secs.length; i++) io.observe(secs[i]);
  } else {
    for (var j = 0; j < secs.length; j++) reveal(secs[j]);
  }

  /* ---------- active TOC link ---------- */
  var links = [].slice.call(document.querySelectorAll('.soa27_toc_link'));
  var targets = links.map(function (a) { var id = (a.getAttribute('href') || '').slice(1); return id && document.getElementById(id); });
  var ticking = false;
  var mTitle = document.querySelector('[data-soa-mbar-title]');
  function mark() {
    ticking = false;
    var line = window.innerHeight * 0.35, cur = 0;
    targets.forEach(function (t, k) { if (t && t.getBoundingClientRect().top <= line) cur = k; });
    links.forEach(function (a, k) { if (k === cur) a.setAttribute('aria-current', 'true'); else a.removeAttribute('aria-current'); });
    if (mTitle && links[cur]) {
      var spans = links[cur].querySelectorAll('span');
      var label = (spans[spans.length - 1] || links[cur]).textContent;
      if (mTitle.textContent !== label) mTitle.textContent = label;
    }
  }

  /* ---------- mobile contents bar: opens the TOC as a bottom sheet ---------- */
  var mbar = document.querySelector('[data-soa-mbar]');
  var toc = document.getElementById('soa27-toc');
  var scrim = document.querySelector('[data-soa-scrim]');
  function sheet(open, refocus) {
    if (!mbar || !toc) return;
    toc.classList.toggle('is-open', open);
    if (scrim) scrim.classList.toggle('is-open', open);
    mbar.setAttribute('aria-expanded', open ? 'true' : 'false');
    if (open && links[0]) setTimeout(function () { links[0].focus({ preventScroll: true }); }, 50);
    else if (!open && refocus) mbar.focus({ preventScroll: true });
  }
  if (mbar && toc) {
    mbar.addEventListener('click', function (e) { e.preventDefault(); sheet(!toc.classList.contains('is-open'), false); });
    each('[data-soa-toc-close]', function (b) { b.addEventListener('click', function (e) { e.preventDefault(); sheet(false, true); }); });
    if (scrim) scrim.addEventListener('click', function () { sheet(false, true); });
    links.forEach(function (a) { a.addEventListener('click', function () { sheet(false, false); }); });
    document.addEventListener('keydown', function (e) { if (e.key === 'Escape' && toc.classList.contains('is-open')) sheet(false, true); });
  }

  /* ---------- TOC jump: one smooth scroll (stopPropagation keeps Webflow's anchor scroll from also running) ---------- */
  links.forEach(function (a, k) {
    a.addEventListener('click', function (e) {
      var t = targets[k];
      if (!t) return;
      e.preventDefault();
      e.stopPropagation();
      var pad = parseFloat(getComputedStyle(document.documentElement).scrollPaddingTop) || 0;
      window.scrollTo({ top: t.getBoundingClientRect().top + window.pageYOffset - pad, behavior: reduce ? 'auto' : 'smooth' });
      if (history.replaceState) history.replaceState(null, '', '#' + t.id);
    });
  });
  if (links.length) {
    window.addEventListener('scroll', function () { if (!ticking) { ticking = true; requestAnimationFrame(mark); } }, { passive: true });
    window.addEventListener('resize', mark);
    mark();
  }

  /* ---------- download form: swap button label after submit ---------- */
  each('[data-soa-form]', function (f) {
    f.addEventListener('submit', function () { f.classList.add('is-sent'); });
  });

  /* ---------- hero waves ---------- */
  var drawWaves = (function () {
    var host = document.querySelector('[data-soa-waves]');
    if (!host) return null;
    var cv = document.createElement('canvas');
    cv.setAttribute('aria-hidden', 'true');
    cv.style.cssText = 'position:absolute;inset:0;width:100%;height:100%;display:block';
    host.appendChild(cv);
    var cx = cv.getContext('2d'), dpr = Math.min(window.devicePixelRatio || 1, 2), W = 0, H = 0, col = '#888', raf = 0, vis = true, N = 34;
    function recolor() {
      var c = getComputedStyle(root).getPropertyValue('--_soa-2027---soa27-accent').trim() || '#7756ff';
      var g = cx.createLinearGradient(0, 0, W || 1, 0);
      g.addColorStop(0, c); g.addColorStop(1, '#ff7558');
      col = g;
      if (reduce) draw(0);
    }
    function size() {
      var r = cv.getBoundingClientRect();
      W = r.width; H = r.height;
      cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
      cx.setTransform(dpr, 0, 0, dpr, 0, 0);
      recolor();
    }
    function draw(t) {
      cx.clearRect(0, 0, W, H);
      cx.lineWidth = 1; cx.strokeStyle = col;
      for (var i = 0; i < N; i++) {
        var k = i / (N - 1), base = H * 0.15 + H * 0.8 * Math.pow(k, 1.25), amp = 3 + k * 18;
        cx.globalAlpha = 0.1 + k * 0.4;
        cx.beginPath();
        for (var x = 0; x <= W; x += 8) {
          var u = x / W * Math.PI * 2;
          var y = base + Math.sin(u * 1.2 + t * 0.00045 * (1 + k * 0.5) + i * 0.28) * amp + Math.sin(u * 2.7 - t * 0.0003 + i * 0.17) * amp * 0.35;
          if (x === 0) cx.moveTo(x, y); else cx.lineTo(x, y);
        }
        cx.stroke();
      }
      cx.globalAlpha = 1;
    }
    function loop(t) { draw(t); if (vis) raf = requestAnimationFrame(loop); }
    size();
    window.addEventListener('resize', function () { size(); });
    if (!reduce) {
      if (hasIO) {
        new IntersectionObserver(function (es) {
          var v = es[0].isIntersecting;
          if (v && !vis) { vis = true; raf = requestAnimationFrame(loop); } else if (!v) { vis = false; cancelAnimationFrame(raf); }
        }).observe(cv);
      }
      raf = requestAnimationFrame(loop);
    }
    return { recolor: recolor };
  })();

  setTheme(saved);
})();
