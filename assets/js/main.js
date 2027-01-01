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
  var hand = document.getElementById('hp-hand');
  var thumb = document.getElementById('hp-thumb');
  var pv = function (el) { return el.getAttribute('data-pivot').split(',').map(Number); };
  var thumbPivot = pv(thumb);
  var fingers = Array.prototype.map.call(document.querySelectorAll('.hp-finger'), function (g) {
    return { el: g, p: pv(g), i: +g.getAttribute('data-i') };
  });
  var texts = document.querySelectorAll('.stage-text');
  var feats = Array.prototype.slice.call(document.querySelectorAll('.eloger-features li'));
  var bar = document.querySelector('.eloger-progress');

  // Dedos e polegar são recortes da foto original. Aberto = afastados da borda; 0 = encostados no celular.
  var FINGER_SHIFT = -16, FINGER_ANGLE = -8, THUMB_SHIFT = 8, THUMB_ANGLE = 12;

  var last = -1;
  function render(p) {
    if (Math.abs(p - last) < .0005) return;
    last = p;

    // 1) O celular desce até a mão (0 → 0.55)
    var drop = ease(range(p, 0, .55));
    phone.setAttribute('transform', 'translate(0 ' + (-24 + 24 * drop).toFixed(2) + ')');

    // 2) A mão sobe de baixo da tela (0 → 0.4)
    var rise = ease(range(p, 0, .4));
    hand.setAttribute('transform', 'translate(0 ' + (260 * (1 - rise)).toFixed(2) + ')');

    // 3) Os dedos fecham um por um até encostar na borda (0.36 → 0.9)
    fingers.forEach(function (f) {
      var a = f.i * .06;
      var o = (f.i === 3 ? .35 : 1) * (1 - ease(range(p, .36 + a, .72 + a)));
      f.el.setAttribute('transform', 'translate(' + (FINGER_SHIFT * o).toFixed(2) + ' 0) rotate(' + (FINGER_ANGLE * o).toFixed(2) + ' ' + f.p[0] + ' ' + f.p[1] + ')');
    });
    var to = 1 - ease(range(p, .32, .7));
    thumb.setAttribute('transform', 'translate(' + (THUMB_SHIFT * to).toFixed(2) + ' 0) rotate(' + (THUMB_ANGLE * to).toFixed(2) + ' ' + thumbPivot[0] + ' ' + thumbPivot[1] + ')');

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
