// =====================================================================
// Navigation: bleibt oben, die helle Pille gleitet zur aktuellen Stelle
// Alle Maße sind Figma-Pixel (1440px-Frame), u = 1 Figma-Pixel in echten px
// =====================================================================
(function () {
  var page = document.querySelector('.page');
  var header = document.querySelector('.site-header');
  var nav = document.querySelector('.nav');
  var pill = document.querySelector('.nav-pill');

  var HERO_H = 927, NAV_H = 96;
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var links = {};
  nav.querySelectorAll('a[data-nav]').forEach(function (a) { links[a.getAttribute('data-nav')] = a; });

  function unit() { return page.clientWidth / 1440; }

  /* ---------- 1) Schatten unter der Leiste, sobald der Hero weggescrollt ist ---------- */
  function updateHeader() {
  var hero = document.querySelector('.hero');
  var heroBottom = hero.getBoundingClientRect().bottom;
  var headerHeight = header.getBoundingClientRect().height;

    header.classList.toggle('is-solid', window.scrollY > 24);}

  /* ---------- 2) Pille ---------- */
  var active = null, lastRect = null, lock = false, lockTimer = null;

  function rectFor(key) {
    var u = unit(), n = nav.getBoundingClientRect(), r = links[key].getBoundingClientRect();
    var padX = 27 * u, padY = 10 * u;
    return { left: r.left - n.left - padX, top: r.top - n.top - padY, width: r.width + 2 * padX, height: r.height + 2 * padY };
  }

  function setPill(rect) {
    pill.style.left = rect.left + 'px';
    pill.style.top = rect.top + 'px';
    pill.style.width = rect.width + 'px';
    pill.style.height = rect.height + 'px';
    lastRect = rect;
  }

  function moveTo(key, animate) {
    if (!links[key]) return;
    var to = rectFor(key);
    if (animate && lastRect && active !== key && !reduceMotion) {
      // "Swipe": Pille zieht sich zum Ziel hin in die Länge und zieht sich dort wieder zusammen
      var from = lastRect;
      var left = Math.min(from.left, to.left);
      var right = Math.max(from.left + from.width, to.left + to.width);
      pill.animate([
        { left: from.left + 'px', width: from.width + 'px' },
        { left: left + 'px', width: (right - left) + 'px', offset: 0.5 },
        { left: to.left + 'px', width: to.width + 'px' }
      ], { duration: 520, easing: 'cubic-bezier(.65,0,.25,1)' });
    }
    setPill(to);
    active = key;
    Object.keys(links).forEach(function (k) {
      if (k === key) links[k].setAttribute('aria-current', 'true'); else links[k].removeAttribute('aria-current');
    });
  }

  // Scroll-Spy: welcher Menüpunkt passt zur gerade sichtbaren Stelle?
  function spyKey() {
    var vh = window.innerHeight;
    var y = function (id) { var el = document.getElementById(id); return el ? el.getBoundingClientRect().top : Infinity; };
    if (y('contact') < vh * 0.75) return 'contact';
    if (y('work') < vh * 0.5) return 'work';
    if (y('about') < vh * 0.5) return 'about';
    return 'home';
  }

  function spy() { if (!lock) moveTo(spyKey(), true); }

  // während ein Klick weich scrollt, soll die Pille nicht an Zwischenstationen hängen bleiben
  function lockSpy() {
    lock = true;
    clearTimeout(lockTimer);
    lockTimer = setTimeout(function () { lock = false; spy(); }, 1100);
  }

  nav.addEventListener('click', function (e) {
    var a = e.target.closest('a[data-nav]');
    if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return;
    lockSpy();
    moveTo(a.getAttribute('data-nav'), true);
    if (a.getAttribute('data-nav') === 'home') {   // HOME: ganz nach oben
      e.preventDefault();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  });

  /* ---------- Events ---------- */
  var ticking = false;
  window.addEventListener('scroll', function () {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(function () { updateHeader(); spy(); ticking = false; });
  }, { passive: true });

  function layout() { updateHeader(); if (active) setPill(rectFor(active)); }
  window.addEventListener('resize', layout);

  updateHeader();
  moveTo(spyKey(), false);
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout);  // nach dem Laden der Schriften neu messen
  window.addEventListener('load', layout);
})();

// =====================================================================
// Hero-Schrift: Höhe der Großbuchstaben passt exakt zur Vorlage (unabhängig von der Schrift-Metrik)
// =====================================================================
(function () {
  function fitHero() {
    var ctx = document.createElement('canvas').getContext('2d');
    document.querySelectorAll('.hero-art text[data-cap]').forEach(function (t) {
      ctx.font = '100px Anton';
      var asc = ctx.measureText(t.textContent).actualBoundingBoxAscent;
      if (asc) t.setAttribute('font-size', (t.getAttribute('data-cap') * 100 / asc).toFixed(1));
    });
  }
  if (document.fonts && document.fonts.load) document.fonts.load('100px Anton').then(fitHero);
  window.addEventListener('load', fitHero);
})();