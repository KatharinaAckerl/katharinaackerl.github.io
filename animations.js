/* ============================================================
   Case-Study-Helfer
   1) Bild-Slots: zeigen einen Platzhalter, bis das Bild da ist
   2) Frame-Animationen aus mehreren Ebenen (Konfiguration: window.ANIMATIONS)
      – optional mit Laufbewegung über die Seite ("travel") und verzögertem Start
   3) Video-Slot
   ============================================================ */
(function () {
  'use strict';

  var CONFIG = window.ANIMATIONS || {};
  var reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  var pageEl = document.querySelector('.page');
  var unit = 1;                                   // 1 Figma-Pixel in echten Pixeln

  function updateUnit() { unit = (pageEl ? pageEl.clientWidth : 1440) / 1440; }
  function pad(n, width) { var s = String(n); while (s.length < width) s = '0' + s; return s; }
  function range(from, to) { var a = []; for (var i = from; i <= to; i++) a.push(i); return a; }
  updateUnit();

  /* ---------- Einheitlicher Maßstab für Gruppen ([data-uniform]) ----------
     Figuren einer Reihe behalten ihre Größe zueinander und stehen auf einer Linie,
     auch wenn jedes Bild unterschiedlich zugeschnitten ist. */
  var uniformPending = false;
  function scheduleUniform() {
    if (uniformPending) return;
    uniformPending = true;
    requestAnimationFrame(function () {
      uniformPending = false;
      document.querySelectorAll('[data-uniform]').forEach(applyUniform);
    });
  }
  function applyUniform(group) {
    var items = [], k = Infinity;
    group.querySelectorAll('.slot').forEach(function (slot) {
        if (slot.hasAttribute('data-anim')) return;
      var ref = null, imgs = slot.querySelectorAll('img');
      for (var i = 0; i < imgs.length; i++) { if (imgs[i].naturalWidth) { ref = imgs[i]; break; } }
      if (!ref) return;
      var fixedH = parseFloat(slot.getAttribute('data-h'));    // sichtbare Höhe der Figur in Figma-Pixeln
      if (fixedH) {
        var trim = parseFloat(slot.getAttribute('data-trim')) || 0;   // transparenter Rand unten in Datei-Pixeln
        var s = fixedH * unit / (ref.naturalHeight - trim);
        items.push({ slot: slot, w: ref.naturalWidth * s, h: ref.naturalHeight * s, b: -trim * s });
        return;
      }
      k = Math.min(k, slot.clientWidth / ref.naturalWidth, slot.clientHeight / ref.naturalHeight);
      items.push({ slot: slot, nw: ref.naturalWidth, nh: ref.naturalHeight });
    });
    if (!items.length) return;
    items.forEach(function (it) {
      var w = it.h != null ? it.w : it.nw * k;
      var h = it.h != null ? it.h : it.nh * k;
      it.slot.querySelectorAll('img').forEach(function (img) {
        img.style.width = w + 'px';
        img.style.height = h + 'px';
        img.style.bottom = (it.b || 0) + 'px';
      });
    });
    group.classList.add('uniform-ready');
  }

  /* ---------- 1) Slots mit einzelnen Bildern ---------- */
  document.querySelectorAll('.slot').forEach(function (slot) {
    var animName = slot.getAttribute('data-anim');
    if (animName) {
      var c = CONFIG[animName];
      var f = c && firstDef(c);
      slot.setAttribute('data-file', f && f.def ? frameUrl(f.base, f.def, f.first) + ' …' : animName);
      return;
    }
    var img = slot.querySelector('img');
    if (!img) return;
    slot.setAttribute('data-file', img.getAttribute('src'));

    function ok() { slot.classList.add('has-art'); scheduleUniform(); }
    function fail() { img.remove(); }
    if (img.complete) { if (img.naturalWidth) ok(); else fail(); }
    else { img.addEventListener('load', ok); img.addEventListener('error', fail); }
  });

  /* ---------- 2) Frame-Animationen ----------
     Eine Figur besteht aus "Clips" (z. B. wave, talk, special – oder left, right, front, back).
     Die Clips laufen nacheinander in einer Endlosschleife. Jeder Clip hat mehrere Ebenen
     (Body, Arm links, …), die übereinander liegen und je ihre eigenen Frames durchwechseln.
     "always"-Ebenen (z. B. Augen) laufen unabhängig von den Clips ständig durch. */
  var anims = [];
  var targets = [];                                // Elemente, die auf Sichtbarkeit beobachtet werden

  // Zeigt Frame n einer Ebene. Fehlt die Datei oder lädt sie noch, bleibt der vorherige Frame stehen.
 function show(L, n) {
    if (L.shown === n) return;

    var img = L.imgs[n];
    if (!img || img.getAttribute('data-ok') !== '1') return;

    var prev = L.imgs[L.shown];
    L.shown = n;

    // Neuen Frame erst einblenden, wenn er fertig dekodiert ist – sonst blinkt das Bild kurz weg
    var swap = function () {
      if (L.shown !== n) return;
      if (prev && prev !== img) prev.classList.remove('on');
      img.classList.add('on');
    };
    if (img.decode) img.decode().then(swap, swap); else swap();
  }

  // Dateipfad eines Frames, z. B. images/walk-boy_01.png
  function frameUrl(base, def, n) {
  if (def.files) {
    return base.path + def.files[n - 1];
  }

  var numbered = def.frames != null;
  var number = numbered
    ? (def.sep != null ? def.sep : '_') + pad(n, def.pad || 2)
    : '';

  return base.path + def.name + number + (def.suffix || '')
    + '.' + (def.ext || base.ext || 'png');
}

  // Position einer wandernden Figur (x in Figma-Pixeln)
  function place(a, x) { a.slot.style.transform = 'translate3d(' + (x * unit) + 'px,0,0)'; }

  function firstDef(c) {
    var clips = c.clips ? c.clips[(c.sequence || Object.keys(c.clips))[0]] : c;
    var layers = clips.layers || [];
    return { base: { path: clips.path || c.path, ext: clips.ext || c.ext }, def: layers[0], first: layers[0] && (layers[0].order || [1])[0] };
  }

  function makeLayers(slot, parent, base, defs, fps) {
    return defs.map(function (def) {
      var box = document.createElement('div');
      box.className = 'layer';
      box.setAttribute('data-name', def.name);
      parent.appendChild(box);

      var numbered = def.frames != null || def.files != null;
      var seq = def.order || range(1, def.files ? def.files.length : (numbered ? def.frames : 1));
      var L = { seq: seq, imgs: {}, fps: def.fps || fps, shown: seq[0] };
      seq.forEach(function (n) {
        if (L.imgs[n]) return;
        var img = document.createElement('img');
        img.alt = '';
        img.decoding = 'async';
        img.addEventListener('load', function () { img.setAttribute('data-ok', '1'); slot.classList.add('has-art'); scheduleUniform(); if (img.decode) img.decode().catch(function () {}); });
        img.addEventListener('error', function () { img.setAttribute('data-ok', '0'); img.style.display = 'none'; });
        img.src = frameUrl(base, def, n);
        box.appendChild(img);
        L.imgs[n] = img;
      });
      L.imgs[seq[0]].classList.add('on');
      return L;
    });
  }

  function buildAnim(slot) {
    var cfg = CONFIG[slot.getAttribute('data-anim')];
    if (!cfg) return;
    var fps = cfg.fps || 8;
    // einfache Konfiguration (nur "layers") = ein einziger Clip
    var clipDefs = cfg.clips || { main: { layers: cfg.layers, travel: cfg.travel } };
    var names = cfg.sequence || Object.keys(clipDefs);

    var a = { slot: slot, visible: false, start: 0, clips: [], always: [], cur: 0, total: 0, delay: cfg.delay || 0 };

    names.forEach(function (nm, i) {
      var c = clipDefs[nm];
      if (!c) return;
      var base = { path: c.path || cfg.path, ext: c.ext || cfg.ext };
      var box = document.createElement('div');
      box.className = 'clip' + (i === 0 ? ' on' : '');
      box.setAttribute('data-clip', nm);
      slot.appendChild(box);

      var layers = makeLayers(slot, box, base, c.layers, c.fps || fps);
      var tr = c.travel || null;
      var dur;
      if (tr) {
  dur = tr.duration * (c.passes || 1);
} else if (c.duration != null) {
  dur = c.duration;
} else {
  dur = 0;
  layers.forEach(function (L) {
    dur = Math.max(dur, L.seq.length / L.fps);
  });
  dur *= (c.loops || 1);
}
      a.clips.push({ box: box, layers: layers, travel: tr, at: c.at, t0: a.total, dur: dur });
      a.total += dur;
    });

    if (cfg.always) {
      var abox = document.createElement('div');
      abox.className = 'clip always on';
      slot.appendChild(abox);
      a.always = makeLayers(slot, abox, { path: cfg.path, ext: cfg.ext }, cfg.always, fps);
    }

    // Startverzögerung: delayFraction = Anteil eines Durchgangs, den die andere Figur schon geschafft hat
    var tr0 = a.clips[0] && a.clips[0].travel;
    if (tr0) a.delay += (tr0.delayFraction || 0) * tr0.duration + (tr0.delayFrames || 0) / fps + (tr0.delay || 0);
    a.rest = tr0 ? (tr0.rest != null ? tr0.rest : tr0.from) : null;
    if (tr0) place(a, reduceMotion ? a.rest : tr0.from);

    // beobachtet wird die Bühne (".stage"), damit die Animation nicht stoppt, wenn die Figur außerhalb des Bildes läuft
    var watchEl = slot.closest('.stage') || slot;
    if (!watchEl._anims) { watchEl._anims = []; targets.push(watchEl); }
    watchEl._anims.push(a);
    anims.push(a);
  }

  document.querySelectorAll('.slot[data-anim]').forEach(buildAnim);

  window.addEventListener('load', scheduleUniform);
  window.addEventListener('resize', function () {
    updateUnit();
    scheduleUniform();
    if (reduceMotion) anims.forEach(function (a) { if (a.rest != null) place(a, a.rest); });
  });

  // Läuft nur, solange die Animation im Bild ist; jede Ebene hat ihr eigenes Tempo.
  if (anims.length && !reduceMotion) {
    function setVisible(el, visible) {
      var now = performance.now();
      el._anims.forEach(function (a) { a.visible = visible; if (visible) a.start = now; });
    }
    if ('IntersectionObserver' in window) {
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (e) { setVisible(e.target, e.isIntersecting); });
      }, { threshold: 0.2 });
      targets.forEach(function (el) { io.observe(el); });
    } else {
      targets.forEach(function (el) { setVisible(el, true); });
    }

    var tick = function (now) {
      anims.forEach(function (a) {
        if (!a.visible || !a.clips.length) return;
        // Erst animieren, wenn alle Frames fertig geladen sind
if (!a.ready) {
  var imgs = Array.from(a.slot.querySelectorAll('img'));

  if (!imgs.length || !imgs.every(function (img) {
    return img.complete;
  })) {
    return;
  }

  a.ready = true;
  a.start = now;
}
        var local = (now - a.start) / 1000 - a.delay;              // Zeit seit dem Start dieser Figur
        var t = local < 0 ? 0 : (a.total ? local % a.total : 0);

        var i = 0;                                                 // aktueller Clip
        while (i < a.clips.length - 1 && t >= a.clips[i].t0 + a.clips[i].dur) i++;
        if (i !== a.cur) {
          a.clips[a.cur].box.classList.remove('on');
          a.clips[i].box.classList.add('on');
          a.cur = i;
        }
        var c = a.clips[i], lt = t - c.t0;

        if (c.travel) {                                            // von links nach rechts (oder umgekehrt), danach wieder von vorn
          var tr = c.travel;
          place(a, local < 0 ? tr.from : tr.from + (tr.to - tr.from) * ((lt / tr.duration) % 1));
        } else if (c.at != null) place(a, c.at);

        c.layers.forEach(function (L) {
          if (L.seq.length > 1) show(L, L.seq[Math.floor(lt * L.fps) % L.seq.length]);
        });
        var gt = local < 0 ? 0 : local;
        a.always.forEach(function (L) {
          if (L.seq.length > 1) show(L, L.seq[Math.floor(gt * L.fps) % L.seq.length]);
        });
      });
      requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  }

  /* ---------- 3) Video-Slot ---------- */
  document.querySelectorAll('.video-slot').forEach(function (box) {
    var v = box.querySelector('video');
    if (!v) return;
    function ok() { box.classList.add('has-video'); }
    if (v.error) { v.remove(); return; }
    if (v.readyState >= 2) ok(); else v.addEventListener('loadeddata', ok);
    v.addEventListener('error', function () { v.remove(); });
  });
})();