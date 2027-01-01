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
  var handBack = document.getElementById('hp-hand-back');
  var handFront = document.getElementById('hp-hand-front');
  var thumb = document.getElementById('hp-thumb');
  var fingers = Array.prototype.map.call(document.querySelectorAll('.hp-finger'), function (g) {
    var b = g.getAttribute('data-base').split(',').map(Number);
    return { el: g, bx: b[0], by: b[1], i: +g.getAttribute('data-i') };
  });
  var texts = document.querySelectorAll('.stage-text');
  var feats = Array.prototype.slice.call(document.querySelectorAll('.eloger-features li'));
  var bar = document.querySelector('.eloger-progress');

  // Ângulos (graus). Dedos: 0 = encostado na borda do celular; aberto = apontando para cima/fora.
  var FINGER_OPEN = 128, THUMB_OPEN = -58, THUMB_CLOSED = -12;
  var THUMB_PIVOT = [160, 482];

  var last = -1;
  function render(p) {
    if (Math.abs(p - last) < .0005) return;
    last = p;

    // 1) O celular desce até a palma (0 → 0.55)
    var drop = ease(range(p, 0, .55));
    phone.setAttribute('transform', 'translate(0 ' + (-90 + 90 * drop).toFixed(2) + ')');

    // 2) A mão sobe de baixo da tela (0 → 0.4)
    var rise = ease(range(p, 0, .4));
    var handY = (300 * (1 - rise)).toFixed(2);
    handBack.setAttribute('transform', 'translate(0 ' + handY + ')');

    // 3) Os dedos fecham um por um até tocar a borda (0.38 → 0.92)
    fingers.forEach(function (f) {
      var a = f.i * .07;
      var c = ease(range(p, .38 + a, .72 + a));
      var ang = FINGER_OPEN * (1 - c);
      f.el.setAttribute('transform', 'rotate(' + ang.toFixed(2) + ' ' + f.bx + ' ' + f.by + ')');
    });
    var tc = ease(range(p, .34, .7));
    thumb.setAttribute('transform', 'rotate(' + (THUMB_OPEN + (THUMB_CLOSED - THUMB_OPEN) * tc).toFixed(2) + ' ' + THUMB_PIVOT[0] + ' ' + THUMB_PIVOT[1] + ')');
    handFront.setAttribute('transform', 'translate(0 ' + handY + ')');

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

  function progress() {
    var r = trackEl.getBoundingClientRect();
    var total = r.height - stage.offsetHeight;
    return total > 0 ? clamp(-r.top / total, 0, 1) : 1;
  }

  if (reduceMotion) { render(1); return; }

  var ticking = false;
  function onScroll() {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { ticking = false; render(progress()); });
  }
  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', onScroll);
  render(progress());
})();
