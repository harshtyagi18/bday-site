/* Light and air: the opening atmosphere, physical confetti, the lightstick ocean, sky twinkles,
   disco reflections, stage beams and fairy lights. Every canvas sleeps while off screen or in a hidden tab. */
(function () {
  'use strict';
  var FX = window.FX = {};
  var M = window.Motion;
  var reduced = M.reduced;
  FX.reduced = reduced;
  var DPR = Math.min(window.devicePixelRatio || 1, 2);
  var small = Math.min(innerWidth, innerHeight) < 600;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(a) { return a[(Math.random() * a.length) | 0]; }
  function fit(c, dpr) {
    var d = dpr || DPR, r = c.getBoundingClientRect();
    var w = Math.max(1, Math.round(r.width)), h = Math.max(1, Math.round(r.height));
    if (c._w !== w || c._h !== h || c._d !== d) { c._w = w; c._h = h; c._d = d; c.width = Math.round(w * d); c.height = Math.round(h * d); }
    var x = c.getContext('2d'); x.setTransform(d, 0, 0, d, 0, 0); return x;
  }
  function sprite(size, paint) { var c = document.createElement('canvas'); c.width = c.height = size; paint(c.getContext('2d'), size); return c; }
  function radial(rgb, core, mid) {
    return sprite(64, function (x, s) {
      var g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(255,255,255,' + core + ')'); g.addColorStop(0.16, 'rgba(' + rgb + ',' + mid + ')');
      g.addColorStop(0.5, 'rgba(' + rgb + ',' + mid * 0.22 + ')'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
    });
  }
  // an out-of-focus highlight: flat disc, slightly brighter rim, soft edge, like a real lens
  function bokeh(rgb) {
    return sprite(96, function (x, s) {
      var g = x.createRadialGradient(s / 2, s / 2, 0, s / 2, s / 2, s / 2);
      g.addColorStop(0, 'rgba(' + rgb + ',0.32)'); g.addColorStop(0.7, 'rgba(' + rgb + ',0.38)');
      g.addColorStop(0.86, 'rgba(' + rgb + ',0.5)'); g.addColorStop(0.94, 'rgba(' + rgb + ',0.18)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g; x.beginPath(); x.arc(s / 2, s / 2, s / 2, 0, 6.283); x.fill();
    });
  }
  // a glint: soft core plus two thin rays, the way a sparkle reads through a camera
  function glint(rgb) {
    return sprite(128, function (x, s) {
      var c = s / 2;
      var g = x.createRadialGradient(c, c, 0, c, c, s * 0.16);
      g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.3, 'rgba(' + rgb + ',0.75)'); g.addColorStop(1, 'rgba(' + rgb + ',0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      [[1, 0.5], [0, 1], [0.7, 0.18], [-0.7, 0.18]].forEach(function (r, i) {
        var len = i < 2 ? c : c * 0.45, w = i < 2 ? 1.4 : 0.9, ang = i < 2 ? (i ? Math.PI / 2 : 0) : (i === 2 ? Math.PI / 4 : -Math.PI / 4);
        x.save(); x.translate(c, c); x.rotate(ang);
        var lg = x.createLinearGradient(-len, 0, len, 0);
        lg.addColorStop(0, 'rgba(' + rgb + ',0)'); lg.addColorStop(0.5, 'rgba(255,255,255,' + (i < 2 ? 0.95 : 0.5) + ')'); lg.addColorStop(1, 'rgba(' + rgb + ',0)');
        x.fillStyle = lg; x.fillRect(-len, -w, len * 2, w * 2); x.restore();
      });
    });
  }

  /* a canvas that only runs while its scene is on screen and the tab is visible */
  function Loop(canvas, draw, dpr) {
    var self = this; this.on = false; this.t = rnd(0, 50); this.canvas = canvas; var last = 0;
    function frame(ts) {
      if (!self.on || document.hidden) { self.raf = 0; return; }
      var dt = last ? Math.min(0.05, (ts - last) / 1000) : 0.016; last = ts; self.t += dt;
      draw(fit(canvas, dpr), canvas._w, canvas._h, self.t, dt);
      self.raf = requestAnimationFrame(frame);
    }
    self.kick = function () { if (self.on && !self.raf && !document.hidden) { last = 0; self.raf = requestAnimationFrame(frame); } };
    if ('IntersectionObserver' in window) new IntersectionObserver(function (es) { self.on = es[0].isIntersecting; self.kick(); }).observe(canvas);
    document.addEventListener('visibilitychange', self.kick);
    if (reduced) { self.on = false; setTimeout(function () { draw(fit(canvas, dpr), canvas._w, canvas._h, 3, 0); }, 400); }
  }

  /* ============================================================ the opening atmosphere */
  var at = document.getElementById('atmos');
  if (at) {
    var bk = [bokeh('255,190,210'), bokeh('255,214,170'), bokeh('255,150,180'), bokeh('255,240,235')];
    var mote = radial('255,225,235', 0.9, 0.55), gl = [glint('255,236,244'), glint('255,226,190')];
    var shaft = sprite(256, function (x, s) {
      var g = x.createLinearGradient(0, 0, s, 0);
      g.addColorStop(0, 'rgba(255,220,226,0)'); g.addColorStop(0.5, 'rgba(255,226,232,0.5)'); g.addColorStop(1, 'rgba(255,220,226,0)');
      x.fillStyle = g; x.fillRect(0, 0, s, s);
      var v = x.createLinearGradient(0, 0, 0, s); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(0.25, 'rgba(0,0,0,1)'); v.addColorStop(0.8, 'rgba(0,0,0,1)'); v.addColorStop(1, 'rgba(0,0,0,0)');
      x.globalCompositeOperation = 'destination-in'; x.fillStyle = v; x.fillRect(0, 0, s, s);
    });
    var B = [], D = [], G = [];
    function newBokeh(W, H, initial) {
      var z = Math.random();                         // 0 = far, 1 = near the lens
      return { x: rnd(-0.05, 1.05) * W, y: rnd(-0.05, 1.05) * H, r: (14 + z * z * 70) * (small ? 0.8 : 1), s: pick(bk),
        vx: rnd(-4, 4) * (0.4 + z), vy: rnd(-7, -1.5) * (0.4 + z), life: 0, max: rnd(7, 16), a: (0.16 + 0.36 * (1 - z)) * rnd(0.6, 1), ph: initial ? rnd(0, 1) : 0, seed: rnd(0, 99) };
    }
    function newMote(W, H) {
      var z = Math.random();
      return { x: rnd(0, W), y: rnd(0, H), r: 0.6 + z * 2.2, vx: rnd(-6, 6), vy: rnd(-10, -2), life: 0, max: rnd(5, 12), seed: rnd(0, 99), z: z };
    }
    FX.atmos = new Loop(at, function (x, W, H, t, dt) {
      var nB = small ? 16 : 26, nD = small ? 46 : 90;
      while (B.length < nB) B.push(newBokeh(W, H, true));
      while (D.length < nD) { var m0 = newMote(W, H); m0.life = rnd(0, m0.max); D.push(m0); }
      x.clearRect(0, 0, W, H);
      // light shafts from the upper left, swinging very slowly
      x.globalCompositeOperation = 'screen';
      for (var k = 0; k < 2; k++) {
        var ang = -0.62 + 0.08 * M.noise(t * 0.05, k * 9) + k * 0.16, len = Math.hypot(W, H) * 1.3;
        x.save(); x.translate(W * (0.06 + 0.2 * k), -H * 0.08); x.rotate(ang);
        x.globalAlpha = 0.07 + 0.04 * M.noise(t * 0.08, 4 + k);
        x.drawImage(shaft, -len * (0.09 + 0.05 * k), 0, len * (0.18 + 0.1 * k), len); x.restore();
      }
      // bokeh: drifting, breathing in and out over their own lifetimes
      for (var i = 0; i < B.length; i++) {
        var b = B[i]; b.life += dt;
        var u = (b.life / b.max + b.ph) % 1, env = Math.sin(Math.PI * u); env = env * env;
        b.x += (b.vx + 6 * M.noise(t * 0.1, b.seed)) * dt; b.y += b.vy * dt;
        if (b.life > b.max * (1 - b.ph) && u < 0.02) { B[i] = newBokeh(W, H, false); continue; }
        x.globalAlpha = b.a * env;
        x.drawImage(b.s, b.x - b.r, b.y - b.r, b.r * 2, b.r * 2);
        if (b.y < -b.r * 2 || b.x < -b.r * 2 || b.x > W + b.r * 2) B[i] = newBokeh(W, H, false);
      }
      // fine glitter in the air: tiny, catching the light only when they turn the right way
      x.globalCompositeOperation = 'lighter';
      for (i = 0; i < D.length; i++) {
        var d = D[i]; d.life += dt;
        if (d.life > d.max) { D[i] = newMote(W, H); continue; }
        var e = Math.sin(Math.PI * d.life / d.max);
        d.x += (d.vx + 14 * M.noise(t * 0.22 + d.seed, d.seed)) * dt; d.y += (d.vy + 8 * M.noise(t * 0.18, d.seed + 5)) * dt;
        var turn = M.noise(t * 1.6, d.seed * 3.1), flare = Math.max(0, turn - 0.55) * 3.2;
        var r = d.r * (1 + flare * 1.6);
        x.globalAlpha = Math.min(1, (0.18 + 0.5 * d.z + flare) * e);
        x.drawImage(mote, d.x - r * 3, d.y - r * 3, r * 6, r * 6);
      }
      // the odd sparkle on the table: born, flares, gone
      if (G.length < (small ? 2 : 4) && Math.random() < dt * 1.6) {
        var gx = Math.random() < 0.5 ? rnd(0.02, 0.3) : rnd(0.7, 0.98), gy = rnd(0.04, 0.96);
        if (Math.random() < 0.5) { var tmp = gx; gx = rnd(0.1, 0.9); gy = Math.random() < 0.5 ? rnd(0.02, 0.22) : rnd(0.78, 0.98); }
        G.push({ x: gx * W, y: gy * H, life: 0, max: rnd(0.7, 1.5), s: rnd(18, 40) * (small ? 0.8 : 1), rot: rnd(-0.3, 0.3), g: pick(gl) });
      }
      for (i = G.length - 1; i >= 0; i--) {
        var g = G[i]; g.life += dt;
        var p = g.life / g.max; if (p >= 1) { G.splice(i, 1); continue; }
        var env2 = p < 0.25 ? p / 0.25 : Math.pow(1 - (p - 0.25) / 0.75, 2.2);
        var sz = g.s * (0.55 + 0.45 * env2);
        x.save(); x.translate(g.x, g.y); x.rotate(g.rot + p * 0.25); x.globalAlpha = env2;
        x.drawImage(g.g, -sz, -sz, sz * 2, sz * 2); x.restore();
      }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }, Math.min(DPR, 1.25));
  }

  /* ============================================================ confetti with weight, drag, tumble and wind */
  var cv = document.getElementById('confetti'), parts = [], running = false, lastC = 0, ct = 0;
  var PAPER = ['#FF2E7E', '#C8102E', '#FFC4D6', '#FFFFFF', '#FF77AA', '#B58CFF', '#7A2BD1'];
  var FOIL = [[236, 232, 244], [255, 205, 120], [255, 150, 190], [200, 170, 255]];
  var MAXP = small ? 240 : 420;
  function shapePath(x, k, w, h) {
    if (k === 'star') {
      x.beginPath(); for (var i = 0; i < 10; i++) { var a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? w * 0.42 : w; x.lineTo(Math.cos(a) * r, Math.sin(a) * r); } x.closePath();
    } else if (k === 'heart') {
      x.beginPath(); x.moveTo(0, h * 0.35); x.bezierCurveTo(w * 1.1, -h * 0.4, w * 0.5, -h * 1.1, 0, -h * 0.35); x.bezierCurveTo(-w * 0.5, -h * 1.1, -w * 1.1, -h * 0.4, 0, h * 0.35);
    } else if (k === 'dot') { x.beginPath(); x.arc(0, 0, w * 0.55, 0, 6.283); }
    else { x.beginPath(); x.rect(-w / 2, -h / 2, w, h); }
  }
  function makePiece(x, y, vx, vy, z) {
    var roll = Math.random(), k, foil = false, w, h;
    if (roll < 0.46) { k = 'rect'; w = rnd(7, 11); h = w * rnd(0.42, 0.6); }
    else if (roll < 0.7) { k = 'rect'; foil = true; w = rnd(6, 10); h = w * rnd(0.45, 0.9); }
    else if (roll < 0.8) { k = 'dot'; w = rnd(4.5, 7); h = w; }
    else if (roll < 0.9) { k = 'star'; foil = true; w = rnd(4.5, 6.5); h = w; }
    else if (roll < 0.97) { k = 'heart'; foil = Math.random() < 0.4; w = rnd(5, 7.5); h = w; }
    else { k = 'streamer'; w = rnd(16, 26); h = 2.6; }
    var size = 0.7 + z * 0.85;                                  // depth: far pieces are small and slow
    var area = w * h * size * size, mass = area * (foil ? 0.75 : 0.5) + (k === 'dot' ? area * 0.6 : 0);
    return {
      x: x, y: y, vx: vx, vy: vy, z: z, k: k, foil: foil, w: w * size, h: h * size,
      col: foil ? pick(FOIL) : pick(PAPER), drag: (area / mass) * (k === 'streamer' ? 2.2 : 1) * rnd(0.85, 1.15) * 0.9,
      rot: rnd(0, 6.283), vrot: rnd(-5, 5), flip: rnd(0, 6.283), vflip: rnd(5, 13) * (Math.random() < 0.5 ? -1 : 1),
      seed: rnd(0, 999), life: 0, max: rnd(5, 9), fade: 1
    };
  }
  function step(dt) {
    var W = cv._w, H = cv._h, g = 980, sv = M.scrollVelocity();
    ct += dt;
    for (var i = parts.length - 1; i >= 0; i--) {
      var p = parts[i]; p.life += dt;
      // turbulent air: slow swirls plus a breath of the page's own scroll
      var wx = 38 * M.noise(ct * 0.35 + p.y * 0.004, p.seed % 7) + 22 * M.noise(ct * 1.1 + p.x * 0.01, 3), wy = 18 * M.noise(ct * 0.5 + p.x * 0.006, 11) - sv * 0.04;
      // flutter: a flat piece glides sideways while it is edge-on, and falls faster when it is face-on
      var face = Math.abs(Math.cos(p.flip)), kd = p.drag * (0.35 + 0.65 * face);
      p.vx += ((wx - p.vx) * kd * 0.9 + Math.sin(p.flip) * 60 * (1 - face) * p.drag) * dt;
      p.vy += (g * (0.55 + 0.45 * p.z) + (wy - p.vy) * kd) * dt;
      p.x += p.vx * dt * (0.6 + 0.4 * p.z); p.y += p.vy * dt * (0.6 + 0.4 * p.z);
      p.rot += p.vrot * dt; p.flip += p.vflip * dt * (0.6 + 0.6 * (1 - face));
      p.vrot *= Math.pow(0.6, dt); p.vflip += (M.noise(ct * 2 + p.seed, 1) * 6 - p.vflip * 0.05) * dt;
      if (p.y > H + 40 || p.x < -80 || p.x > W + 80) { parts.splice(i, 1); continue; }
      if (p.life > p.max) { p.fade -= dt * 1.4; if (p.fade <= 0) { parts.splice(i, 1); continue; } }
    }
  }
  function draw() {
    var x = fit(cv), W = cv._w, H = cv._h;
    x.clearRect(0, 0, W, H);
    parts.sort(function (a, b) { return a.z - b.z; });
    for (var i = 0; i < parts.length; i++) {
      var p = parts[i], c = Math.cos(p.flip), face = Math.abs(c);
      x.save(); x.translate(p.x, p.y); x.rotate(p.rot);
      x.globalAlpha = Math.max(0, p.fade) * (0.55 + 0.45 * p.z);
      if (p.k === 'streamer') {
        x.strokeStyle = p.foil ? 'rgb(' + p.col.join(',') + ')' : p.col; x.lineWidth = p.h * (0.4 + 0.6 * face); x.lineCap = 'round';
        x.beginPath(); x.moveTo(-p.w / 2, 0); x.bezierCurveTo(-p.w / 6, -p.w * 0.35 * Math.sin(p.flip), p.w / 6, p.w * 0.35 * Math.sin(p.flip), p.w / 2, 0); x.stroke();
      } else {
        x.scale(1, Math.max(0.08, face));
        if (p.foil) {
          // metallic: dark when it turns away, a hot flash when it faces the light
          var spec = Math.pow(Math.max(0, Math.cos(p.flip - 0.6)), 14), shade = 0.45 + 0.4 * face + 0.6 * spec;
          var col = p.col;
          x.fillStyle = 'rgb(' + Math.min(255, col[0] * shade + 120 * spec | 0) + ',' + Math.min(255, col[1] * shade + 120 * spec | 0) + ',' + Math.min(255, col[2] * shade + 120 * spec | 0) + ')';
        } else {
          x.fillStyle = p.col;
          if (c < 0) x.globalAlpha *= 0.86;                  // the back of the paper is a touch duller
        }
        shapePath(x, p.k, p.w, p.h); x.fill();
      }
      x.restore();
    }
  }
  function tickC(ts) {
    if (document.hidden) { running = false; return; }
    var dt = lastC ? Math.min(0.033, (ts - lastC) / 1000) : 0.016; lastC = ts;
    step(dt); draw();
    if (parts.length) requestAnimationFrame(tickC);
    else { running = false; fit(cv).clearRect(0, 0, cv._w, cv._h); }
  }
  function startC() { if (!running) { running = true; lastC = 0; requestAnimationFrame(tickC); } }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && parts.length) startC(); });
  function room(n) { return Math.max(0, Math.min(n, MAXP - parts.length)); }
  // a burst from a point: fast at first, then drag takes over and the pieces flutter down
  FX.burst = function (x, y, n, o) {
    o = o || {}; n = room(reduced ? Math.min(n || 60, 24) : (n || 100) * (small ? 0.7 : 1) | 0);
    for (var i = 0; i < n; i++) {
      var ang = (o.angle != null ? o.angle : -Math.PI / 2) + (Math.random() - 0.5) * 2 * (o.spread || 1.1), sp = rnd(0.35, 1) * (o.power || 900);
      parts.push(makePiece(x + rnd(-6, 6), y + rnd(-6, 6), Math.cos(ang) * sp, Math.sin(ang) * sp, Math.pow(Math.random(), 0.8)));
    }
    startC();
  };
  FX.cannons = function () {
    var W = innerWidth, H = innerHeight, n = small ? 90 : 150;
    FX.burst(-10, H * 0.98, n, { angle: -Math.PI / 2.9, spread: 0.32, power: small ? 1500 : 1900 });
    setTimeout(function () { FX.burst(W + 10, H * 0.98, n, { angle: -Math.PI + Math.PI / 2.9, spread: 0.32, power: small ? 1500 : 1900 }); }, 120);
  };
  // a soft fall from above, thinning out on its own
  FX.rain = function (ms) {
    if (reduced) return;
    var end = performance.now() + (ms || 2500), W = innerWidth;
    (function drip() {
      var left = (end - performance.now()) / (ms || 2500);
      var n = room(Math.round(2 + 5 * Math.max(0, left)));
      for (var i = 0; i < n; i++) parts.push(makePiece(rnd(-0.05, 1.05) * W, rnd(-60, -10), rnd(-30, 30), rnd(40, 160), Math.pow(Math.random(), 0.8)));
      startC();
      if (left > 0) setTimeout(drip, 70);
    })();
  };
  FX.flash = function () {
    var f = document.getElementById('flash');
    if (window.gsap) gsap.fromTo(f, { opacity: reduced ? 0.3 : 0.62 }, { opacity: 0, duration: 0.7, ease: 'power2.out' });
  };

  /* ============================================================ the lightstick ocean: every stick its own person */
  var oc = document.getElementById('ocean-canvas');
  if (oc) {
    var SP = { purple: radial('170,110,255', 1, 0.9), lilac: radial('214,180,255', 1, 0.85), pink: radial('255,140,220', 1, 0.8), warm: radial('255,206,130', 1, 0.85), soft: radial('170,110,255', 0.5, 0.5) };
    var sticks = null, waves = [];
    function build(W, H) {
      sticks = [];
      var rows = small ? 26 : 34;
      for (var r = 0; r < rows; r++) {
        var t = r / (rows - 1), y = H * (0.05 + 0.95 * Math.pow(t, 1.55)), sc = 0.22 + 1.45 * t;
        var gap = (small ? 11 : 9) + 30 * t, n = Math.ceil(W / gap) + 2;
        for (var k = 0; k < n; k++) {
          var roll = Math.random();
          sticks.push({ x: (k - 1) * gap + rnd(-gap * 0.4, gap * 0.4), y: y + rnd(-5, 5) * sc, s: sc * rnd(0.8, 1.15), far: 1 - t,
            sp: roll < 0.6 ? SP.purple : roll < 0.76 ? SP.lilac : roll < 0.84 ? SP.pink : SP.warm, seed: rnd(0, 999), arm: rnd(0.6, 1.4) });
        }
      }
    }
    FX.ocean = new Loop(oc, function (x, W, H, t, dt) {
      if (!sticks || sticks._W !== W || sticks._H !== H) { build(W, H); sticks._W = W; sticks._H = H; }
      x.clearRect(0, 0, W, H);
      var bg = x.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, 'rgba(10,4,16,0)'); bg.addColorStop(0.22, 'rgba(16,6,26,0.88)'); bg.addColorStop(1, '#0A0310');
      x.fillStyle = bg; x.fillRect(0, 0, W, H);
      x.globalCompositeOperation = 'lighter';
      for (var j = waves.length - 1; j >= 0; j--) { var wv = waves[j]; wv.x += wv.dir * W * 0.55 * dt; wv.a *= Math.pow(0.55, dt); if (wv.a < 0.03) waves.splice(j, 1); }
      for (var i = 0; i < sticks.length; i++) {
        var s = sticks[i];
        // each light sways on someone's arm, at their own tempo; a rolling swell moves through the crowd
        var swell = 0.5 + 0.5 * M.noise(t * 0.25 - s.x * 0.004, 2);
        var b = 0.35 + 0.55 * swell + 0.18 * M.noise(t * 0.6 * s.arm, s.seed);
        for (var w = 0; w < waves.length; w++) { var d = Math.abs(s.x - waves[w].x); if (d < 110) b += (1 - d / 110) * 1.1 * waves[w].a; }
        var sway = M.noise(t * 0.7 * s.arm, s.seed + 1) * 4 * s.s, lift = M.noise(t * 0.5 * s.arm, s.seed + 2) * 3 * s.s;
        var size = 13 * s.s * (0.82 + 0.3 * Math.min(1.5, b)) * (1 + s.far * 0.6);
        x.globalAlpha = Math.min(1, (0.2 + 0.62 * b) * (1 - s.far * 0.35));
        x.drawImage(s.far > 0.6 ? SP.soft : s.sp, s.x + sway - size / 2, s.y + lift - size / 2, size, size);
      }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }, Math.min(DPR, 1.5));
    FX.ocean.wave = function () { var W = oc._w || innerWidth; waves.push({ x: -40, dir: 1, a: 1 }); setTimeout(function () { waves.push({ x: W + 40, dir: -1, a: 0.85 }); }, 380); };
  }

  /* ============================================================ dream sky: stars with lifetimes, wishes that streak */
  var sk = document.getElementById('sky-canvas');
  if (sk) {
    var tw = [], shots = [], stS = glint('255,240,255'), dust = radial('255,236,250', 0.8, 0.4);
    function newTw() { return { x: rnd(0.03, 0.97), y: rnd(0.02, 0.62), s: rnd(5, 16), life: 0, max: rnd(2.5, 7), hold: rnd(0.2, 0.6), rot: rnd(0, 0.8) }; }
    FX.sky = new Loop(sk, function (x, W, H, t, dt) {
      var n = small ? 14 : 24;
      while (tw.length < n) { var s0 = newTw(); s0.life = rnd(0, s0.max); tw.push(s0); }
      x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
      for (var i = 0; i < tw.length; i++) {
        var s = tw[i]; s.life += dt; if (s.life > s.max) { tw[i] = newTw(); continue; }
        var p = s.life / s.max, e = p < 0.3 ? p / 0.3 : p > 0.3 + s.hold * 0.7 ? Math.max(0, 1 - (p - 0.3 - s.hold * 0.7) / (0.7 - s.hold * 0.7)) : 1;
        e = e * e * (3 - 2 * e);
        var sz = s.s * (0.6 + 0.4 * e);
        x.globalAlpha = 0.85 * e; x.save(); x.translate(s.x * W, s.y * H); x.rotate(s.rot);
        x.drawImage(stS, -sz, -sz, sz * 2, sz * 2); x.restore();
      }
      // a few motes of light drifting through
      for (i = 0; i < 18; i++) {
        var mx = ((i * 0.618 + t * 0.006 * (1 + i % 3)) % 1) * W, my = ((i * 0.381 + 0.08 * M.noise(t * 0.05, i)) % 1) * H;
        x.globalAlpha = 0.25 + 0.2 * M.noise(t * 0.3, i + 4); x.drawImage(dust, mx - 6, my - 6, 12, 12);
      }
      if (Math.random() < dt * 0.07) FX.sky.shoot(rnd(0.3, 1.0) * W, rnd(0.04, 0.3) * H, true);
      for (var k = shots.length - 1; k >= 0; k--) {
        var q = shots[k]; q.l += dt;
        var pr = q.l / q.d; if (pr > 1) { shots.splice(k, 1); continue; }
        var ease = 1 - Math.pow(1 - pr, 2), hx = q.x + q.vx * ease, hy = q.y + q.vy * ease + q.c * ease * ease;
        var al = pr < 0.15 ? pr / 0.15 : Math.pow(1 - (pr - 0.15) / 0.85, 1.5);
        var tx = hx - q.vx * 0.22, ty = hy - q.vy * 0.22 - q.c * 0.1;
        var lg = x.createLinearGradient(hx, hy, tx, ty); lg.addColorStop(0, 'rgba(255,250,255,' + (0.9 * al) + ')'); lg.addColorStop(1, 'rgba(255,200,240,0)');
        x.globalAlpha = 1; x.strokeStyle = lg; x.lineWidth = q.w; x.lineCap = 'round';
        x.beginPath(); x.moveTo(hx, hy); x.quadraticCurveTo((hx + tx) / 2, (hy + ty) / 2 - q.c * 0.04, tx, ty); x.stroke();
        x.globalAlpha = al; x.drawImage(stS, hx - 14, hy - 14, 28, 28);
      }
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }, Math.min(DPR, 1.5));
    FX.sky.shoot = function (sx, sy, ambient) {
      shots.push({ x: sx, y: sy, vx: -rnd(220, 380) * (ambient ? 1 : 1.2), vy: rnd(60, 140), c: rnd(20, 60), l: 0, d: rnd(1.1, 1.6), w: ambient ? 1.6 : 2.4 });
      FX.sky.kick();
    };
  }

  /* ============================================================ disco reflections sweeping the wall */
  var spc = document.getElementById('spots-canvas');
  if (spc) {
    var dots = [], spin = 1, spinSpring = new M.Spring(3, 2.6, 1);
    var DS = [radial('255,255,255', 1, 0.8), radial('255,150,210', 1, 0.75), radial('210,170,255', 1, 0.75)];
    FX.spots = new Loop(spc, function (x, W, H, t, dt) {
      if (!dots.length) for (var i = 0; i < (small ? 34 : 52); i++) dots.push({ lon: rnd(0, 6.283), lat: rnd(-1.1, 1.1), s: rnd(8, 22), sp: pick(DS), seed: rnd(0, 99) });
      spinSpring.t = 1; spin = spinSpring.step(dt);
      x.clearRect(0, 0, W, H);
      var ox = W * 0.8, oy = H * 0.06;
      for (var i = 0; i < dots.length; i++) {
        var d = dots[i]; d.lon += dt * 0.22 * spin;
        // a mirror facet only throws light while it faces the room
        var face = Math.cos(d.lon); if (face < 0.05) continue;
        var px = ox + Math.sin(d.lon) * W * 1.05, py = oy + (0.25 + 0.75 * (d.lat + 1.1) / 2.2) * H * 1.1 + Math.sin(d.lon) * 30 * d.lat;
        var sz = d.s * (0.5 + 0.7 * face) * (1 + 0.15 * M.noise(t * 3, d.seed));
        x.globalAlpha = Math.pow(face, 1.5) * (0.65 + 0.35 * M.noise(t * 4, d.seed + 9));
        x.drawImage(d.sp, px - sz, py - sz * 0.8, sz * 2, sz * 1.6);
      }
      x.globalAlpha = 1;
    }, 1);
    FX.spots.kick2 = function () { spinSpring.v += 14; };
  }

  /* ============================================================ finale: moving heads through haze */
  var bc = document.getElementById('beams-canvas');
  if (bc) {
    var hype = 0, haze = sprite(256, function (x, s) {
      var im = x.createImageData(s, s);
      for (var i = 0; i < s * s; i++) {
        var px = i % s, py = (i / s) | 0, v = 0, f = 1, amp = 1;
        for (var o = 0; o < 4; o++) { v += amp * (0.5 + 0.5 * Math.sin(px * 0.03 * f + Math.sin(py * 0.021 * f + o) * 2.2 + o * 1.7) * Math.cos(py * 0.027 * f + o)); f *= 2.1; amp *= 0.5; }
        im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = 255; im.data[i * 4 + 3] = (v / 1.9) * 255;
      }
      x.putImageData(im, 0, 0);
    });
    var cols = ['255,46,126', '200,16,46', '160,90,255', '255,120,190', '120,60,255'], heads = [];
    for (var hi = 0; hi < 6; hi++) heads.push({ x: (hi + 0.5) / 6 + rnd(-0.04, 0.04), col: cols[hi % cols.length], seed: rnd(0, 99), w: rnd(0.09, 0.15), sp: rnd(0.6, 1.2) });
    FX.beams = new Loop(bc, function (x, W, H, t, dt) {
      hype = Math.max(0, hype - dt * 0.3);
      x.clearRect(0, 0, W, H); x.globalCompositeOperation = 'lighter';
      var len = H * 1.3;
      for (var i = 0; i < heads.length; i++) {
        var h = heads[i], ang = M.noise(t * 0.09 * h.sp * (1 + hype * 1.5), h.seed) * 0.75;
        var a = (0.16 + 0.1 * (0.5 + 0.5 * M.noise(t * 0.2, h.seed + 3))) * (1 + hype * 0.9);
        x.save(); x.translate(W * h.x, -12); x.rotate(ang);
        var g = x.createLinearGradient(0, 0, 0, len); g.addColorStop(0, 'rgba(' + h.col + ',' + a + ')'); g.addColorStop(0.65, 'rgba(' + h.col + ',' + a * 0.35 + ')'); g.addColorStop(1, 'rgba(' + h.col + ',0)');
        x.fillStyle = g; x.beginPath(); x.moveTo(-3, 0); x.lineTo(-len * h.w, len); x.lineTo(len * h.w, len); x.lineTo(3, 0); x.closePath(); x.fill();
        x.restore();
      }
      // haze drifting through the light: brightens the beams unevenly, like real smoke
      x.globalAlpha = 0.22 + hype * 0.08;
      var off = (t * 8) % 256;
      x.globalCompositeOperation = 'source-atop';
      for (var yy = -256; yy < H + 256; yy += 256) for (var xx = -256; xx < W + 256; xx += 256) x.drawImage(haze, xx + off, yy + off * 0.3, 256, 256);
      x.globalAlpha = 1; x.globalCompositeOperation = 'source-over';
    }, 1);
    FX.beams.hype = function () { hype = 1.4; };
  }

  /* ============================================================ fairy lights: glass bulbs, warm filaments, each its own */
  var fc = document.getElementById('fairy-canvas');
  if (fc) {
    var spill = radial('255,200,150', 0.0, 0.5), core = radial('255,236,200', 1, 0.9);
    var bulbs = [];
    FX.fairy = new Loop(fc, function (x, W, H, t) {
      x.clearRect(0, 0, W, H);
      var lines = W < 900 ? [[0.215, 0.05], [0.55, 0.05]] : [[0.24, 0.06]];
      if (!bulbs.length) lines.forEach(function (L, li) { for (var k = 0; k < 15; k++) bulbs.push({ li: li, u: (k + 0.5) / 15, temp: rnd(0, 1), seed: rnd(0, 99), base: rnd(0.75, 1) }); });
      lines.forEach(function (L, li) {
        var y0 = H * L[0], sag = H * L[1], sw = 3 * M.noise(t * 0.15, li * 5);
        x.strokeStyle = 'rgba(110,52,62,0.85)'; x.lineWidth = 1.5; x.beginPath();
        for (var i = 0; i <= 60; i++) { var u = i / 60, yy = y0 + (sag + sw) * 4 * u * (1 - u); if (i) x.lineTo(u * W, yy); else x.moveTo(u * W, yy); }
        x.stroke();
      });
      for (var i = 0; i < bulbs.length; i++) {
        var b = bulbs[i], L = lines[b.li]; if (!L) continue;
        var sw2 = 3 * M.noise(t * 0.15, b.li * 5), bx = b.u * W + 1.5 * M.noise(t * 0.3, b.seed), by = H * L[0] + (H * L[1] + sw2) * 4 * b.u * (1 - b.u) + 7;
        var flick = b.base * (0.86 + 0.14 * M.noise(t * 1.3, b.seed)), warm = b.temp;
        var rgb = warm < 0.5 ? '255,' + (196 + 30 * warm | 0) + ',' + (140 + 40 * warm | 0) : '255,' + (214 + 20 * (warm - 0.5) | 0) + ',' + (178 + 30 * (warm - 0.5) | 0);
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35 * flick; x.drawImage(spill, bx - 34, by - 30, 68, 68);
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
        // the glass bulb and its cap
        x.fillStyle = 'rgba(90,60,50,0.9)'; x.fillRect(bx - 1.6, by - 8, 3.2, 3.5);
        var gb = x.createRadialGradient(bx - 1, by - 1, 0.5, bx, by, 4.2);
        gb.addColorStop(0, 'rgba(255,255,245,' + (0.95 * flick) + ')'); gb.addColorStop(0.5, 'rgba(' + rgb + ',' + (0.85 * flick) + ')'); gb.addColorStop(1, 'rgba(' + rgb + ',0.35)');
        x.fillStyle = gb; x.beginPath(); x.ellipse(bx, by, 3.2, 4.4, 0, 0, 6.283); x.fill();
        x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.5 * flick; x.drawImage(core, bx - 9, by - 9, 18, 18);
        x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1;
      }
    });
  }
})();
