/* LOGER Logística · interações da homepage (sem dependências) */
(function () {
  'use strict';

  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var clamp = function (v, a, b) { return Math.min(b, Math.max(a, v)); };
  var ease = function (t) { return t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2; }; // easeInOutCubic
  var range = function (p, a, b) { return clamp((p - a) / (b - a), 0, 1); };

  /* ---------- Header: sombra ao rolar ---------- */
  var header = document.querySelector('.site-header');
  var onHeader = function () { header.classList.toggle('is-scrolled', window.scrollY > 10); };
  window.addEventListener('scroll', onHeader, { passive: true });
  onHeader();

  /* ---------- Menu (mobile) e submenus ---------- */
  var nav = document.getElementById('main-nav');
  var toggle = document.querySelector('.menu-toggle');
  var setMenu = function (open) {
    nav.classList.toggle('is-open', open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Fechar menu' : 'Abrir menu');
    document.body.classList.toggle('menu-open', open);
  };
  toggle.addEventListener('click', function () { setMenu(!nav.classList.contains('is-open')); });

  nav.querySelectorAll('.has-sub > button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var li = btn.parentElement, open = !li.classList.contains('is-open');
      nav.querySelectorAll('.has-sub.is-open').forEach(function (o) {
        if (o !== li) { o.classList.remove('is-open'); o.firstElementChild.setAttribute('aria-expanded', 'false'); }
      });
      li.classList.toggle('is-open', open);
      btn.setAttribute('aria-expanded', String(open));
    });
  });
  nav.querySelectorAll('a').forEach(function (a) { a.addEventListener('click', function () { setMenu(false); }); });
  document.addEventListener('click', function (e) {
    if (!nav.contains(e.target)) nav.querySelectorAll('.has-sub.is-open').forEach(function (o) {
      if (!nav.classList.contains('is-open')) { o.classList.remove('is-open'); o.firstElementChild.setAttribute('aria-expanded', 'false'); }
    });
  });

  /* ---------- Busca ---------- */
  var search = document.getElementById('search');
  var openSearch = function () { search.hidden = false; search.querySelector('input').focus(); };
  var closeSearch = function () { search.hidden = true; };
  document.querySelectorAll('[data-open-search]').forEach(function (b) { b.addEventListener('click', openSearch); });
  search.querySelector('[data-close-search]').addEventListener('click', closeSearch);
  search.addEventListener('click', function (e) { if (e.target === search) closeSearch(); });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSearch(); setMenu(false); }
  });

  /* ---------- Revelar seções ao rolar ---------- */
  var reveals = document.querySelectorAll('.reveal');
  if ('IntersectionObserver' in window && !reduceMotion) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (en) { if (en.isIntersecting) { en.target.classList.add('is-visible'); io.unobserve(en.target); } });
    }, { threshold: .12, rootMargin: '0px 0px -40px 0px' });
    reveals.forEach(function (el) { io.observe(el); });
  } else {
    reveals.forEach(function (el) { el.classList.add('is-visible'); });
  }

  /* ---------- Carrossel de notícias ---------- */
  var track = document.querySelector('.car-track');
  if (track) {
    var prev = document.querySelector('.car-btn.prev'), next = document.querySelector('.car-btn.next');
    var step = function () { var c = track.querySelector('.news-card'); return c ? c.getBoundingClientRect().width + parseFloat(getComputedStyle(track).columnGap || 0) : 300; };
    var sync = function () {
      prev.disabled = track.scrollLeft <= 4;
      next.disabled = track.scrollLeft + track.clientWidth >= track.scrollWidth - 4;
    };
    prev.addEventListener('click', function () { track.scrollBy({ left: -step(), behavior: 'smooth' }); });
    next.addEventListener('click', function () { track.scrollBy({ left: step(), behavior: 'smooth' }); });
    track.addEventListener('scroll', sync, { passive: true });
    window.addEventListener('resize', sync);
    sync();
  }

  /* =========================================================
     eLoger: o celular desce e a mão fecha os dedos conforme o scroll
     p = 0 → início da seção   p = 1 → fim da seção
     ========================================================= */
  var trackEl = document.querySelector('.eloger-track');
  if (!trackEl) return;
  var stage = trackEl.querySelector('.eloger-stage');
  var phone = document.getElementById('hp-phone');
  var svg = trackEl.querySelector('.hand-phone');
  var texts = document.querySelectorAll('.stage-text');
  var feats = Array.prototype.slice.call(document.querySelectorAll('.eloger-features li'));
  var bar = document.querySelector('.eloger-progress');

  /* ---------- Mão com "ossos": um recorte só da foto original, deformado por uma malha ----------
     Cada osso tem um pivô (a junta), um ângulo e um deslocamento quando a mão está aberta.
     O peso de cada ponto da malha cai suave da ponta do dedo até a junta, então o dedo dobra
     em vez de girar como um bloco. Com p = 1 os pesos não mexem em nada: é a foto original. */
  var canvas = trackEl.querySelector('.hand-canvas');
  var ctx = canvas.getContext('2d');
  var box = canvas.getAttribute('data-box').split(',').map(Number); // x, y, w, h em unidades do SVG
  var img = new Image();
  var PHONE_LEFT = 118;
  // dedos da esquerda: centro da faixa, meia altura, pivô (junta) e abertura
  var BONES = [
    { cx: 80, cy: 208, hh: 62, ang: -26, dx: -12, dy: -4 },   // indicador
    { cx: 66, cy: 313, hh: 40, ang: -13, dx: -13, dy: 0 },   // médio
    { cx: 58, cy: 390, hh: 38, ang: 7,   dx: -13, dy: 2 },   // anelar
    { cx: 62, cy: 462, hh: 28, ang: 12,  dx: -8,  dy: 4 }    // mínimo
  ];
  var THUMB = { cx: 336, cy: 300, ang: 24, dx: 9, dy: 0 };
  var NX = 26, NY = 30, verts = [], tris = [];
  var sstep = function (a, b, x) { var t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

  function buildMesh() {
    verts = [];
    for (var j = 0; j <= NY; j++) for (var i = 0; i <= NX; i++) {
      var ux = box[0] + box[2] * i / NX, uy = box[1] + box[3] * j / NY;
      var v = { ux: ux, uy: uy, sx: img.width * i / NX, sy: img.height * j / NY, w: [], wt: 0 };
      // pesos dos dedos: faixa vertical suave × rampa da junta até a borda do celular
      var g = BONES.map(function (b) {
        var d = (uy - b.cy) / b.hh; return Math.exp(-d * d * 1.6);
      });
      var gs = g.reduce(function (s, x) { return s + x; }, 0) || 1;
      var along = ux > PHONE_LEFT + 10 ? 0 : 1;
      BONES.forEach(function (b, k) {
        var reach = sstep(b.cx - 4, PHONE_LEFT - 2, ux) * along;
        v.w[k] = (g[k] / gs) * Math.min(1, g[k] * 1.4) * reach;
      });
      // peso do polegar: sobe da base até a ponta, só do lado direito do celular
      v.wt = sstep(THUMB.cy, THUMB.cy - 150, uy) * sstep(303, 312, ux);
      verts.push(v);
    }
    tris = [];
    for (var y = 0; y < NY; y++) for (var x = 0; x < NX; x++) {
      var a = y * (NX + 1) + x, b2 = a + 1, c = a + NX + 1, d = c + 1;
      tris.push([a, b2, d], [a, d, c]);
    }
  }

  function rot(x, y, cx, cy, deg) {
    var r = deg * Math.PI / 180, c = Math.cos(r), s = Math.sin(r), dx = x - cx, dy = y - cy;
    return [cx + dx * c - dy * s, cy + dx * s + dy * c];
  }

  function drawTri(s0, s1, s2, d0, d1, d2) {
    // aumenta o triângulo de destino um pouco para não aparecer fresta entre eles
    var mx = (d0[0] + d1[0] + d2[0]) / 3, my = (d0[1] + d1[1] + d2[1]) / 3;
    var grow = function (p) { var vx = p[0] - mx, vy = p[1] - my, l = Math.hypot(vx, vy) || 1; return [p[0] + vx / l * .8, p[1] + vy / l * .8]; };
    var e0 = grow(d0), e1 = grow(d1), e2 = grow(d2);
    ctx.save();
    ctx.beginPath(); ctx.moveTo(e0[0], e0[1]); ctx.lineTo(e1[0], e1[1]); ctx.lineTo(e2[0], e2[1]); ctx.closePath(); ctx.clip();
    var den = (s1[0] - s0[0]) * (s2[1] - s0[1]) - (s2[0] - s0[0]) * (s1[1] - s0[1]);
    if (Math.abs(den) < 1e-6) { ctx.restore(); return; }
    var a = ((d1[0] - d0[0]) * (s2[1] - s0[1]) - (d2[0] - d0[0]) * (s1[1] - s0[1])) / den;
    var b = ((d1[1] - d0[1]) * (s2[1] - s0[1]) - (d2[1] - d0[1]) * (s1[1] - s0[1])) / den;
    var c = ((d2[0] - d0[0]) * (s1[0] - s0[0]) - (d1[0] - d0[0]) * (s2[0] - s0[0])) / den;
    var d = ((d2[1] - d0[1]) * (s1[0] - s0[0]) - (d1[1] - d0[1]) * (s2[0] - s0[0])) / den;
    ctx.transform(a, b, c, d, d0[0] - a * s0[0] - c * s0[1], d0[1] - b * s0[0] - d * s0[1]);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }

  function drawHand(open, rise) {
    if (!img.complete || !img.width || !verts.length) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 2);
    var r = canvas.getBoundingClientRect();
    var W = Math.round(r.width * dpr), Hc = Math.round(r.height * dpr);
    if (canvas.width !== W || canvas.height !== Hc) { canvas.width = W; canvas.height = Hc; }
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, W, Hc);
    var m = svg.getScreenCTM(); if (!m) return;
    var toPx = function (ux, uy) { return [(m.a * ux + m.c * uy + m.e - r.left) * dpr, (m.b * ux + m.d * uy + m.f - r.top) * dpr]; };
    var dyRise = 260 * (1 - rise);
    var pts = verts.map(function (v) {
      var x = v.ux, y = v.uy, ox = 0, oy = 0;
      BONES.forEach(function (b, k) {
        var w = v.w[k] * open; if (w < .001) return;
        var q = rot(v.ux, v.uy, b.cx, b.cy, b.ang * w);
        ox += q[0] - v.ux + b.dx * w; oy += q[1] - v.uy + b.dy * w;
      });
      if (v.wt > .001) {
        var wt = v.wt * open, q = rot(v.ux, v.uy, THUMB.cx, THUMB.cy, THUMB.ang * wt);
        ox += q[0] - v.ux + THUMB.dx * wt; oy += q[1] - v.uy + THUMB.dy * wt;
      }
      return toPx(x + ox, y + oy + dyRise);
    });
    for (var i = 0; i < tris.length; i++) {
      var t = tris[i], A = verts[t[0]], B = verts[t[1]], C = verts[t[2]];
      drawTri([A.sx, A.sy], [B.sx, B.sy], [C.sx, C.sy], pts[t[0]], pts[t[1]], pts[t[2]]);
    }
  }

  var lastP = -1, lastKey = '';
  function render(p, force) {
    if (!force && Math.abs(p - lastP) < .0005) return;
    lastP = p;

    // 1) O celular desce até a mão (0 → 0.55)
    var drop = ease(range(p, 0, .55));
    phone.setAttribute('transform', 'translate(0 ' + (-24 + 24 * drop).toFixed(2) + ')');
    // 2) A mão sobe (0 → 0.4) e 3) os dedos fecham até encostar na borda (0.34 → 0.9)
    var rise = ease(range(p, 0, .4));
    var open = 1 - ease(range(p, .34, .9));
    drawHand(open, rise);

    // Textos e pontos que acompanham o scroll
    var stageIdx = p < .5 ? 0 : 1;
    texts.forEach(function (t, i) { t.classList.toggle('is-active', i === stageIdx); });
    var current = -1;
    feats.forEach(function (li, i) {
      var on = p >= parseFloat(li.getAttribute('data-at'));
      li.classList.toggle('is-on', on);
      if (on) current = i;
    });
    feats.forEach(function (li, i) { li.classList.toggle('is-current', i === Math.max(0, current)); });
    if (bar) bar.style.setProperty('--p', p.toFixed(3));
  }

  img.onload = function () { buildMesh(); render(reduceMotion ? 1 : progress(), true); };
  img.src = canvas.getAttribute('data-src');

  function progress() {
    var r = trackEl.getBoundingClientRect();
    var total = r.height - stage.offsetHeight;
    return total > 0 ? clamp(-r.top / total, 0, 1) : 1;
  }

  if (reduceMotion) { render(1, true); window.addEventListener('resize', function () { render(1, true); }); return; }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; render(progress()); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', function () { render(progress(), true); });
  render(progress(), true);
})();
