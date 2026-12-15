/* Motion engine: one frame loop for everything that lives in the room.
   Smooth noise instead of keyframe loops, springs instead of fixed curves, and a hierarchy:
   primary pieces move expressively, balloons sway, stickers stay put, backgrounds drift very slowly. */
(function () {
  'use strict';
  var M = window.Motion = {};
  var reduced = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
  M.reduced = reduced;

  /* ------------------------------------------------------------ smooth 1-D gradient noise, seeded */
  var P = new Uint8Array(512);
  (function () { var p = []; for (var i = 0; i < 256; i++) p[i] = i; var s = 1337; for (i = 255; i > 0; i--) { s = (s * 16807) % 2147483647; var j = s % (i + 1), t = p[i]; p[i] = p[j]; p[j] = t; } for (i = 0; i < 512; i++) P[i] = p[i & 255]; })();
  function grad(h, x) { return (h & 1 ? -1 : 1) * ((h >> 1) & 7) / 7 * x; }
  function noise1(x) {
    var i = Math.floor(x), f = x - i, u = f * f * f * (f * (f * 6 - 15) + 10);
    var a = grad(P[i & 255], f), b = grad(P[(i + 1) & 255], f - 1);
    return (a + (b - a) * u) * 2.2;
  }
  // two octaves at an irrational ratio so nothing ever visibly repeats
  M.noise = function (x, seed) { seed = seed || 0; return 0.72 * noise1(x + seed * 17.13) + 0.28 * noise1(x * 2.618 + seed * 5.71 + 40); };
  M.noise2 = function (x, y) { return noise1(x + noise1(y * 0.7) * 1.7 + y * 3.1); };

  /* ------------------------------------------------------------ damped spring */
  function Spring(k, c, v0) { this.k = k; this.c = c; this.x = v0 || 0; this.v = 0; this.t = v0 || 0; }
  Spring.prototype.step = function (dt) {
    // semi-implicit Euler in small sub-steps keeps stiff springs stable at low frame rates
    var n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (var i = 0; i < n; i++) { this.v += (this.k * (this.t - this.x) - this.c * this.v) * h; this.x += this.v * h; }
    return this.x;
  };
  M.Spring = Spring;

  /* ------------------------------------------------------------ scroll and pointer state */
  var scrollY = window.pageYOffset, lastScrollY = scrollY, scrollV = 0;
  var vSpring = new Spring(60, 14, 0);           // smoothed scroll velocity (px/s), with a little lag
  var px = 0, py = 0, pSpringX = new Spring(26, 10, 0), pSpringY = new Spring(26, 10, 0);
  var finePointer = window.matchMedia && matchMedia('(pointer: fine)').matches;
  addEventListener('scroll', function () { scrollY = window.pageYOffset; }, { passive: true });
  if (finePointer) addEventListener('pointermove', function (e) { px = e.clientX / innerWidth - 0.5; py = e.clientY / innerHeight - 0.5; }, { passive: true });
  M.scrollVelocity = function () { return vSpring.x; };

  /* ------------------------------------------------------------ actors */
  var actors = [], hooks = [];
  // behaviours by hierarchy: amplitudes in px / degrees, frequencies in cycles per second
  var KIND = {
    balloon: { ax: 5, ay: 7, ar: 3.2, f: 0.11, scroll: 0.022, rotScroll: 0.006, k: 22, c: 6.5 },
    foil:    { ax: 4, ay: 6, ar: 2.4, f: 0.09, scroll: 0.018, rotScroll: 0.005, k: 26, c: 7.5 },
    letter:  { ax: 2.5, ay: 4.5, ar: 1.8, f: 0.08, scroll: 0.014, rotScroll: 0.004, k: 30, c: 8.5 },
    hang:    { ax: 0, ay: 0, ar: 1.4, f: 0.07, scroll: 0, rotScroll: 0.004, k: 18, c: 3.2 },
    prop:    { ax: 1.5, ay: 2.5, ar: 0.8, f: 0.06, scroll: 0.01, rotScroll: 0.002, k: 34, c: 10 },
    still:   { ax: 0, ay: 0, ar: 0, f: 0, scroll: 0, rotScroll: 0, k: 40, c: 12 },
    drift:   { ax: 0, ay: 0, ar: 0, f: 0.02, scroll: 0, rotScroll: 0, k: 8, c: 5 }
  };
  var seedN = 1;
  M.add = function (el, kind, opts) {
    if (!el) return null;
    opts = opts || {};
    var K = KIND[kind] || KIND.prop;
    var a = {
      el: el, kind: kind, K: K, seed: opts.seed || (seedN++ * 7.31),
      depth: opts.depth != null ? opts.depth : +(el.getAttribute('data-depth') || 0),
      amp: opts.amp || 1, rate: (opts.rate || 1) * (0.85 + ((seedN * 0.618) % 1) * 0.3),
      sx: new Spring(K.k, K.c), sy: new Spring(K.k, K.c), sr: new Spring(K.k * 0.8, K.c * 0.9),
      scene: el.closest('.scene'), base: opts.base || '', scale: opts.scale || 1, extra: null
    };
    actors.push(a);
    return a;
  };
  M.hook = function (fn, scene) { hooks.push({ fn: fn, scene: scene || null }); };

  /* scenes report whether they are on screen, so nothing off screen costs a frame */
  var live = new Set();
  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) { es.forEach(function (e) { if (e.isIntersecting) live.add(e.target); else live.delete(e.target); }); }, { rootMargin: '15% 0px' });
    document.querySelectorAll('.scene').forEach(function (s) { io.observe(s); });
  } else document.querySelectorAll('.scene').forEach(function (s) { live.add(s); });
  M.isLive = function (s) { return live.has(s); };

  /* ------------------------------------------------------------ the frame */
  var t = 0, last = 0, running = false;
  function frame(ts) {
    if (document.hidden) { running = false; return; }
    var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts; t += dt;
    // scroll velocity, smoothed
    var v = (scrollY - lastScrollY) / Math.max(dt, 0.001); lastScrollY = scrollY;
    vSpring.t = Math.max(-4000, Math.min(4000, v)); vSpring.step(dt);
    pSpringX.t = px; pSpringY.t = py; pSpringX.step(dt); pSpringY.step(dt);
    var vh = innerHeight, sv = vSpring.x, rects = new Map();
    for (var i = 0; i < actors.length; i++) {
      var a = actors[i];
      if (reduced || (a.scene && !live.has(a.scene))) continue;
      var K = a.K, s = a.seed, ft = t * K.f * a.rate * 6.283;
      // ambient: slow, organic wandering
      var nx = K.ax ? M.noise(ft * 0.5, s) * K.ax * a.amp : 0;
      var ny = K.ay ? M.noise(ft * 0.43, s + 3.3) * K.ay * a.amp : 0;
      var nr = K.ar ? M.noise(ft * 0.37, s + 7.7) * K.ar * a.amp : 0;
      // parallax: depth against the scene's position in the viewport, plus the pointer on desktop
      var par = 0, pxo = 0, pyo = 0;
      if (a.depth && a.scene) {
        var r = rects.get(a.scene); if (!r) { r = a.scene.getBoundingClientRect(); rects.set(a.scene, r); }
        par = ((r.top + r.height / 2 - vh / 2) / vh) * a.depth;
        if (finePointer) { pxo = -pSpringX.x * a.depth * 0.35; pyo = -pSpringY.y * a.depth * 0.25; }
      }
      // scroll momentum: light things lag behind and tilt, then settle on their own
      a.sx.t = nx + pxo;
      a.sy.t = ny + par + pyo - sv * K.scroll;
      a.sr.t = nr + sv * K.rotScroll * (s % 2 ? 1 : -1);
      var x = a.sx.step(dt), y = a.sy.step(dt), rr = a.sr.step(dt);
      if (a.extra) { x += a.extra.x || 0; y += a.extra.y || 0; rr += a.extra.r || 0; }
      a.el.style.transform = a.base + 'translate3d(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px,0) rotate(' + rr.toFixed(3) + 'deg)' + (a.scale !== 1 ? ' scale(' + a.scale + ')' : '');
    }
    for (var j = 0; j < hooks.length; j++) {
      var h = hooks[j];
      if (h.scene && !live.has(h.scene)) continue;
      h.fn(t, dt, sv);
    }
    requestAnimationFrame(frame);
  }
  function start() { if (!running && !document.hidden) { running = true; last = 0; requestAnimationFrame(frame); } }
  document.addEventListener('visibilitychange', start);
  M.start = start;
  M.time = function () { return t; };

  /* a gentle kick: make an actor react as if touched (spring does the settling) */
  M.nudge = function (a, dx, dy, dr) { if (!a) return; a.sx.v += dx || 0; a.sy.v += dy || 0; a.sr.v += dr || 0; };
})();
