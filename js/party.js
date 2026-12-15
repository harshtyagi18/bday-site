/* The party: choreographed with GSAP timelines, kept alive by the motion engine. */
(function () {
  'use strict';
  var FX = window.FX || {}, M = window.Motion, g = window.gsap;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var reduced = M.reduced, body = document.body, small = Math.min(innerWidth, innerHeight) < 600;
  function rnd(a, b) { return a + Math.random() * (b - a); }
  function centre(el) { var r = el.getBoundingClientRect(); return { x: r.left + r.width / 2, y: r.top + r.height / 2 }; }

  /* ------------------------------------------------------------ easing vocabulary */
  g.registerPlugin(CustomEase);
  CustomEase.create('cine', '0.16, 1, 0.3, 1');                         // long, soft arrival
  CustomEase.create('lift', '0.45, 0, 0.12, 1');                        // picked up, carried, set down
  CustomEase.create('settle', 'M0,0 C0.18,0 0.2,1.06 0.46,1.035 0.66,1.016 0.8,1 1,1');   // one small overshoot, then rest
  CustomEase.create('fall', '0.5, 0, 0.75, 0.35');                      // gravity takes it
  CustomEase.create('breath', '0.37, 0, 0.63, 1');
  g.defaults({ ease: 'cine' });

  /* starting poses that used to live in CSS, so the timelines own them */
  g.set('#open', { xPercent: -50, yPercent: -52, rotation: -4 });
  g.set('#flap', { transformPerspective: 900 });
  g.set('.o-stick', { rotation: 16 });
  g.set('.c-hat', { rotation: 20 });
  (function hero() {
    var h = $('.s-invite .bg'); if (!h) return;
    function ready() { h.classList.add('is-ready'); }
    if (h.complete && h.naturalWidth) ready(); else if (h.decode) h.decode().then(ready, ready); else h.addEventListener('load', ready);
  })();

  /* ------------------------------------------------------------ build: bunting made of real pennants on a twine */
  function buildBunting(el, count, seed) {
    var wrap = document.createElement('div');
    wrap.className = el.className; wrap.setAttribute('aria-hidden', 'true'); wrap.style.setProperty('--pw', (100 / count * 0.84).toFixed(2) + '%');
    var sag = 5.2, svgNS = 'http://www.w3.org/2000/svg';
    var svg = document.createElementNS(svgNS, 'svg'); svg.setAttribute('viewBox', '0 0 100 16'); svg.setAttribute('preserveAspectRatio', 'none'); svg.setAttribute('class', 'twine');
    var d = 'M0,0.6 Q50,' + (0.6 + sag * 2) + ' 100,0.6';
    [['#7A4A44', 0.55, ''], ['#D9C4B6', 0.42, ''], ['#9C6A60', 0.42, '0.7 0.55']].forEach(function (s) {
      var p = document.createElementNS(svgNS, 'path'); p.setAttribute('d', d); p.setAttribute('fill', 'none'); p.setAttribute('stroke', s[0]);
      p.setAttribute('stroke-width', s[1]); p.setAttribute('vector-effect', 'non-scaling-stroke'); if (s[2]) p.setAttribute('stroke-dasharray', s[2]);
      p.style.strokeWidth = s[1] * 4 + 'px'; svg.appendChild(p);
    });
    wrap.appendChild(svg);
    var pens = [];
    for (var i = 0; i < count; i++) {
      var u = (i + 0.5) / count, y = 0.6 + sag * 4 * u * (1 - u);
      var pe = document.createElement('img');
      pe.className = 'pennant'; pe.alt = ''; pe.decoding = 'async'; pe.loading = 'lazy';
      pe.src = 'assets/props/pennant_' + ((i + seed) % 5) + '.webp';
      pe.style.left = (u * 100) + '%'; pe.style.top = (y / 16 * 100) + '%';
      wrap.appendChild(pe);
      pens.push({ el: pe, th: 0, w: 0, u: u, slope: Math.atan((sag * 4 * (1 - 2 * u)) / 100 * 6.25) * 57.3 * 0.55 });
      if (i % 4 === 1 && i < count - 1) {
        var bw = document.createElement('img'); bw.className = 'b-bow'; bw.alt = ''; bw.src = 'assets/props/bow_pink.webp'; bw.loading = 'lazy';
        var u2 = (i + 1) / count; bw.style.left = (u2 * 100) + '%'; bw.style.top = ((0.6 + sag * 4 * u2 * (1 - u2)) / 16 * 100) + '%';
        wrap.appendChild(bw);
      }
    }
    el.parentNode.replaceChild(wrap, el);
    // each pennant is a little pendulum; the breeze travels along the string so neighbours follow a beat later
    var scene = wrap.closest('.scene');
    M.hook(function (t, dt, sv) {
      if (reduced) { if (!wrap._still) { wrap._still = true; pens.forEach(function (p) { p.el.style.transform = 'translate(-50%, -6%) rotate(' + p.slope.toFixed(2) + 'deg)'; }); } return; }
      for (var i = 0; i < pens.length; i++) {
        var p = pens[i];
        var wind = 7 * M.noise(t * 0.32 - p.u * 1.6, 3 + seed) + 3 * M.noise(t * 0.9 - p.u * 2.4, 9) + sv * 0.004;
        var n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
        for (var k = 0; k < n; k++) { p.w += (-15 * p.th - 1.7 * p.w + wind * 6) * h; p.th += p.w * h; }
        p.el.style.transform = 'translate(-50%, -6%) rotate(' + (p.slope + p.th).toFixed(2) + 'deg)';
      }
    }, scene);
    wrap._pens = pens;
    return wrap;
  }
  $$('[data-bunting]').forEach(function (el, i) { buildBunting(el, small ? 11 : 13, i * 2); });

  /* finale balloons get a wrapper so the release and the ambient sway never fight */
  $$('.fin-balloons > img.fb').forEach(function (img) {
    var s = document.createElement('span'); s.className = img.className; img.className = 'fb-img';
    img.parentNode.insertBefore(s, img); s.appendChild(img);
  });

  /* ------------------------------------------------------------ ambient life, by hierarchy */
  var actors = {};
  function A(sel, kind, opts) { var out = []; $$(sel).forEach(function (el) { out.push(M.add(el, kind, opts)); }); return out; }
  // backgrounds: very slow drift and a deep parallax
  $$('.scene .bg').forEach(function (bg) { M.add(bg, 'drift', { depth: 26, scale: 1.07 }); });
  // balloons and foil shapes float; their wrappers keep the parallax depth
  $$('.prop[data-depth] > img').forEach(function (img) {
    var foil = /heart|star/.test(img.src); M.add(img, foil ? 'foil' : 'balloon', { depth: +img.parentNode.getAttribute('data-depth') * 0.6 });
  });
  actors.nb = A('.nb > img', 'letter');
  A('.pop-b > img', 'balloon', { amp: 0.8 });
  A('.fb > .fb-img', 'balloon', { amp: 1.1 });
  A('.fin-words', 'letter', { amp: 0.7 });
  A('.o-stick > img', 'prop', { amp: 1.2 });
  actors.disco = A('.p-disco > img', 'hang', { amp: 1.6 })[0];
  actors.pols = A('.pol', 'hang', { amp: 1 });
  // stickers, tickets and paper stay where they were pressed down

  /* dream floaters rise slowly on their own currents and only loop while out of sight */
  (function () {
    var fls = $$('.fl'), scene = $('#dream'); if (!fls.length) return;
    var st = fls.map(function (el, i) { return { el: el, y: rnd(0, 1), sp: rnd(0.018, 0.03), seed: i * 3.7 + 1, x: 0 }; });
    M.hook(function (t, dt) {
      if (reduced) return;
      var H = scene.offsetHeight;
      st.forEach(function (s) {
        s.y -= s.sp * dt; if (s.y < -0.45) s.y = 1.05;
        var x = 22 * M.noise(t * 0.09, s.seed), r = 5 * M.noise(t * 0.07, s.seed + 2);
        s.el.style.transform = 'translate3d(' + x.toFixed(1) + 'px,' + (s.y * H).toFixed(1) + 'px,0) rotate(' + r.toFixed(2) + 'deg)';
      });
    }, scene);
  })();

  /* holographic sheen follows the pointer, or the scroll on touch screens */
  (function () {
    var cards = $$('.pc, .d-pc, .p-pc');
    function set(v) { cards.forEach(function (c) { c.style.setProperty('--hx', v.toFixed(3)); }); }
    addEventListener('pointermove', function (e) { if (e.pointerType === 'mouse') set(e.clientX / innerWidth); }, { passive: true });
    M.hook(function () { if (!matchMedia('(pointer: fine)').matches) set((window.pageYOffset / innerHeight) % 1); });
  })();

  /* ------------------------------------------------------------ scene arrivals */
  var arrivals = {};
  function place(sel, delay, tl) {   // stickers: lifted a touch, then pressed down onto the page
    var els = $$(sel); if (!els.length) return;
    tl.fromTo(els, { autoAlpha: 0, scale: 1.14, y: -8 }, { autoAlpha: 1, scale: 1, y: 0, duration: 0.7, ease: 'lift', stagger: { each: 0.13, from: 'random' } }, delay);
  }
  function hideStart(sel, vars) { var els = $$(sel); if (els.length) g.set(els, Object.assign({ autoAlpha: 0 }, vars || {})); }
  function scene(id, setup, build) {
    var el = document.getElementById(id); if (!el) return;
    if (!reduced) setup(el);
    arrivals[id] = function () {
      if (reduced) { g.set(el.querySelectorAll('*'), { clearProps: 'opacity,visibility' }); return; }
      build(g.timeline(), el);
    };
  }

  scene('cover', function () {
    hideStart('.mag-kicker, .mag-title'); hideStart('.nb'); hideStart('.c-hat');
    hideStart('.s-cover .prop'); hideStart('.coverlines li'); hideStart('.c-gifts'); hideStart('.c-barcode, .c-limited, .c-korean');
  }, function (tl) {
    tl.fromTo('.mag-kicker', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 0.9 }, 0)
      .fromTo('.mag-title', { autoAlpha: 0, yPercent: 22, filter: 'blur(10px)' }, { autoAlpha: 1, yPercent: 0, filter: 'blur(0px)', duration: 1.5 }, 0.05);
    $$('.nb').forEach(function (b, i) {
      tl.fromTo(b, { autoAlpha: 0, y: 70, scaleX: 0.7, scaleY: 0.45, transformOrigin: '50% 90%' },
        { autoAlpha: 1, y: 0, scaleX: 1, scaleY: 1, duration: rnd(1.0, 1.35), ease: 'settle' }, 0.35 + i * 0.09 + rnd(-0.03, 0.05));
    });
    tl.fromTo('.c-hat', { autoAlpha: 0, y: -140, rotation: -26 }, { autoAlpha: 1, y: 0, rotation: 20, duration: 1.1, ease: 'settle' }, 1.15);
    $$('.s-cover .prop').forEach(function (p, i) {
      var r = p.getBoundingClientRect(), dx = (r.left + r.width / 2 < innerWidth / 2 ? -1 : 1) * rnd(40, 80);
      tl.fromTo(p, { autoAlpha: 0, x: dx, y: rnd(20, 50) }, { autoAlpha: 1, x: 0, y: 0, duration: rnd(1.6, 2.2) }, 0.2 + i * 0.12);
    });
    tl.fromTo('.c-gifts', { autoAlpha: 0, y: 60 }, { autoAlpha: 1, y: 0, duration: 1.4 }, 0.5)
      .fromTo('.coverlines li', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 0.9, stagger: 0.14 }, 1.0);
    place('.c-barcode, .c-limited, .c-korean', 1.5, tl);
  });

  scene('ocean', function () {
    hideStart('.ocean-head > *'); hideStart('.o-stick'); hideStart('.s-ocean .prop:not(.o-stick)'); hideStart('.o-ticket'); hideStart('.o-army, .o-heart, .o-hint');
  }, function (tl) {
    tl.fromTo('.ocean-head .kicker', { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 0.9 }, 0)
      .fromTo('.big-hangul', { autoAlpha: 0, scale: 0.94, filter: 'blur(14px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 1.8 }, 0.1)
      .fromTo('.ocean-head .script', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 1.2 }, 0.8)
      .fromTo('.o-stick', { autoAlpha: 0, x: 70, rotation: 34 }, { autoAlpha: 1, x: 0, rotation: 16, duration: 1.6, ease: 'settle' }, 0.5)
      .fromTo('.s-ocean .prop:not(.o-stick)', { autoAlpha: 0, y: 40 }, { autoAlpha: 1, y: 0, duration: 2, stagger: 0.25 }, 0.3)
      .fromTo('.o-ticket', { autoAlpha: 0, y: 70, rotation: -6 }, { autoAlpha: 1, y: 0, rotation: 0, duration: 1.4 }, 0.7)
      .fromTo('.o-hint', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 2.2);
    place('.o-army, .o-heart', 1.4, tl);
    tl.call(function () { FX.ocean && FX.ocean.wave(); }, null, 1.3);
  });

  scene('cafe', function () {
    hideStart('.cafe-poster > *'); hideStart('.benefits li'); hideStart('.f-cup'); hideStart('.s-cafe .prop'); hideStart('.pc'); hideStart('.f-golden, .f-jk, .f-borahae, .pc-hint');
  }, function (tl) {
    tl.fromTo('.cafe-poster > .kicker, .cafe-title, .cafe-sub', { autoAlpha: 0, y: 18 }, { autoAlpha: 1, y: 0, duration: 1.1, stagger: 0.12 }, 0)
      .fromTo('.cafe-poster > .benefits', { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.01 }, 0.3)
      .fromTo('.benefits li', { autoAlpha: 0, x: -12 }, { autoAlpha: 1, x: 0, duration: 0.8, stagger: 0.09 }, 0.45)
      .fromTo('.f-cup', { autoAlpha: 0, y: 80 }, { autoAlpha: 1, y: 0, duration: 1.5 }, 0.25)
      .fromTo('.s-cafe .prop', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.8 }, 0.2);
    $$('.pc').forEach(function (c, i) {
      tl.fromTo(c, { autoAlpha: 0, x: innerWidth * 0.45, y: 40, rotation: '+=18' }, { autoAlpha: 1, x: 0, y: 0, rotation: '-=18', duration: 1.15, ease: 'lift' }, 0.7 + i * 0.16);
    });
    place('.f-golden, .f-jk, .f-borahae', 1.3, tl);
    tl.fromTo('.pc-hint', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 2.1);
  });

  scene('dream', function () {
    hideStart('.dream-copy > *'); hideStart('.d-pc'); hideStart('.d-moa, .d-hint');
  }, function (tl) {
    tl.fromTo('.dream-copy .kicker', { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 1 }, 0)
      .fromTo('.d-chapter', { autoAlpha: 0, scale: 1.1, filter: 'blur(8px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 1.6 }, 0.15)
      .fromTo('.d-story', { autoAlpha: 0, y: 14 }, { autoAlpha: 1, y: 0, duration: 1.4 }, 0.7)
      .fromTo('.d-pc', { autoAlpha: 0, y: 60, rotation: 6 }, { autoAlpha: 1, y: 0, rotation: 0, duration: 1.8 }, 0.5)
      .fromTo('.d-hint', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 2);
    place('.d-moa', 1.1, tl);
  });

  scene('pop', function () {
    hideStart('.pop-type span'); hideStart('.pop-meta'); hideStart('.p-disco'); hideStart('.s-pop .prop'); hideStart('.p-pc'); hideStart('.p-eyekon, .p-iconic, .p-hint');
  }, function (tl) {
    tl.fromTo('.p-disco', { autoAlpha: 0, y: -220 }, { autoAlpha: 1, y: 0, duration: 1.6, ease: 'settle' }, 0)
      .fromTo('.pop-type span', { autoAlpha: 0, scale: 1.22, filter: 'blur(12px)' }, { autoAlpha: 1, scale: 1, filter: 'blur(0px)', duration: 0.95, ease: 'expo.out', stagger: 0.13 }, 0.25)
      .call(snap, null, 0.62).call(snap, null, 0.92)
      .fromTo('.pop-meta', { autoAlpha: 0, y: 10 }, { autoAlpha: 1, y: 0, duration: 1 }, 1)
      .fromTo('.s-pop .prop', { autoAlpha: 0, x: 50 }, { autoAlpha: 1, x: 0, duration: 1.8 }, 0.4)
      .fromTo('.p-pc', { autoAlpha: 0, y: 70, rotation: -7 }, { autoAlpha: 1, y: 0, rotation: 0, duration: 1.5 }, 0.8)
      .fromTo('.p-hint', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 2.2);
    place('.p-eyekon, .p-iconic', 1.2, tl);
  });

  scene('pink', function () {
    hideStart('.s-pink .bunting'); hideStart('.pink-title, .pink-sub'); hideStart('.pop-b'); hideStart('.k-bow, .k-cherry, .k-herday, .k-main, .k-hint');
  }, function (tl, el) {
    var bunt = el.querySelector('.bunting');
    tl.fromTo(bunt, { autoAlpha: 0, y: -50 }, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'lift', onStart: function () { swingAll(bunt, 1); } }, 0)
      .fromTo('.pink-title', { autoAlpha: 0, y: 24, scale: 0.97 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.3, ease: 'settle' }, 0.2)
      .fromTo('.pink-sub', { autoAlpha: 0, y: 8 }, { autoAlpha: 1, y: 0, duration: 1 }, 0.6);
    $$('.pop-b').forEach(function (b, i) {
      tl.fromTo(b, { autoAlpha: 0, y: 90, scaleX: 0.7, scaleY: 0.5, transformOrigin: '50% 95%' }, { autoAlpha: 1, y: 0, scaleX: 1, scaleY: 1, duration: rnd(1.1, 1.5), ease: 'settle' }, 0.45 + i * 0.12 + rnd(0, 0.06));
    });
    place('.k-bow, .k-cherry, .k-herday, .k-main', 1.3, tl);
    tl.fromTo('.k-hint', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 2.2);
  });

  scene('dark', function () {
    hideStart('.dark-copy > *'); hideStart('.dk-title span'); hideStart('.s-dark .prop, .dk-bow, .dk-portrait');
  }, function (tl) {
    tl.fromTo('.dk-kicker', { autoAlpha: 0, filter: 'blur(6px)' }, { autoAlpha: 1, filter: 'blur(0px)', duration: 1.8 }, 0.2)
      .set('.dk-title', { autoAlpha: 1 }, 0.4)
      .fromTo('.dk-title span', { autoAlpha: 0, y: 18, filter: 'blur(10px)' }, { autoAlpha: 1, y: 0, filter: 'blur(0px)', duration: 2.2, stagger: 0.55 }, 0.5)
      .fromTo('.dk-sub', { autoAlpha: 0 }, { autoAlpha: 0.85, duration: 2 }, 1.9)
      .fromTo('.s-dark .prop', { autoAlpha: 0 }, { autoAlpha: 1, duration: 2.4 }, 0.6)
      .fromTo('.dk-portrait', { autoAlpha: 0, y: 24, scale: 0.96 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.8, ease: 'settle' }, 1.0)
      .fromTo('.dk-bow', { autoAlpha: 0, y: 30 }, { autoAlpha: 1, y: 0, duration: 1.8 }, 1.2);
  });

  scene('wall', function () {
    hideStart('.wall-head > *'); hideStart('.pol'); hideStart('.w-tape, .w-ticket');
  }, function (tl) {
    tl.fromTo('.wall-script', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 1.3 }, 0)
      .fromTo('.wall-head .kicker', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 0.4);
    $$('.pol').forEach(function (p, i) {
      var a = actors.pols[i]; a.extra = { y: -36 };
      tl.fromTo(p, { autoAlpha: 0 }, { autoAlpha: 1, duration: 0.6, ease: 'power1.out' }, 0.3 + i * 0.14)
        .to(a.extra, { y: 0, duration: 0.9, ease: 'lift', onComplete: function () { M.nudge(a, 0, 0, (i % 2 ? 1 : -1) * rnd(26, 40)); } }, 0.3 + i * 0.14);
    });
    place('.w-tape, .w-ticket', 1.3, tl);
  });

  scene('letter', function () {
    hideStart('.letter'); hideStart('.l-ink p'); hideStart('.l-cherry');
  }, function (tl) {
    tl.fromTo('.letter', { autoAlpha: 0, yPercent: 26, rotationX: 62, scale: 0.9, transformPerspective: 1100, transformOrigin: '50% 100%' },
      { autoAlpha: 1, yPercent: 0, rotationX: 0, scale: 1, duration: 1.9 }, 0.1);
    // the ink arrives line by line, as if being written
    $$('.l-ink p').forEach(function (p, i) {
      tl.fromTo(p, { autoAlpha: 1, clipPath: 'inset(0 100% 0 0)' }, { clipPath: 'inset(0 0% 0 0)', duration: 0.9 + p.textContent.length * 0.008, ease: 'breath' }, 1.1 + i * 0.5);
    });
    place('.l-cherry', 1.2, tl);
  });

  scene('finale', function () {
    hideStart('.s-finale .bunting'); hideStart('.fin-words img'); hideStart('.fb'); hideStart('.cake'); hideStart('.f-wish, .f-hint');
  }, function (tl, el) {
    var bunt = el.querySelector('.bunting');
    tl.fromTo(bunt, { autoAlpha: 0, y: -50 }, { autoAlpha: 1, y: 0, duration: 1.2, ease: 'lift', onStart: function () { swingAll(bunt, 1); } }, 0)
      .fromTo('.fin-words img', { autoAlpha: 0, y: -60, scale: 0.92 }, { autoAlpha: 1, y: 0, scale: 1, duration: 1.4, ease: 'settle', stagger: 0.22 }, 0.25);
    $$('.fb').forEach(function (b, i) { tl.fromTo(b, { autoAlpha: 0, y: 140 }, { autoAlpha: 1, y: 0, duration: rnd(1.8, 2.6) }, 0.3 + i * 0.1); });
    tl.fromTo('.cake', { autoAlpha: 0, y: 70 }, { autoAlpha: 1, y: 0, duration: 1.6 }, 0.5);
    place('.f-wish', 1.4, tl);
    tl.fromTo('.f-hint', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1.2 }, 2);
  });

  function swingAll(bunt, k) { (bunt._pens || []).forEach(function (p, i) { p.w += (i % 2 ? 1 : -1) * rnd(30, 60) * k; }); }

  if ('IntersectionObserver' in window) {
    var io = new IntersectionObserver(function (es) {
      es.forEach(function (e) {
        if (e.isIntersecting && !e.target._arrived) { e.target._arrived = true; e.target.classList.add('is-in'); if (arrivals[e.target.id]) arrivals[e.target.id](); }
      });
    }, { threshold: 0.3 });
    $$('.scene').forEach(function (s) { io.observe(s); });
  }

  /* ------------------------------------------------------------ 1. the invitation */
  var invite = $('#invite'), env = $('#env'), card = $('#card'), opened = false;
  (function introduce() {
    if (reduced) return;
    g.set('.env', { autoAlpha: 0, y: 40, rotation: -3 });
    g.set('.inv-to, .inv-hint', { autoAlpha: 0 });
    var tl = g.timeline({ delay: 0.25 });
    tl.to('.env', { autoAlpha: 1, y: 0, rotation: 0, duration: 1.6 })
      .fromTo('.inv-to', { autoAlpha: 0, y: -8 }, { autoAlpha: 1, y: 0, duration: 1.2 }, 0.5)
      .fromTo('.inv-hint', { autoAlpha: 0 }, { autoAlpha: 1, duration: 1 }, 1.4);
    // the bow asks to be pulled: a small tug every few seconds, never on a fixed beat
    (function tug() {
      if (opened) return;
      g.timeline().to('#open', { rotation: -10, duration: 0.18, ease: 'power2.out' }).to('#open', { rotation: -4, duration: 1.2, ease: 'elastic.out(1, 0.45)' });
      setTimeout(tug, rnd(3200, 5200));
    })();
  })();
  function cardScale() {
    var W = env.getBoundingClientRect().width;
    var target = Math.min(innerWidth * 0.88, innerHeight * 0.86 / 1.5, 520);
    return target / (W * 0.9);
  }
  $('#open').addEventListener('click', function () {
    if (opened) return; opened = true;
    var W = env.getBoundingClientRect().width;
    invite.classList.add('is-open');
    var tl = g.timeline();
    if (reduced) {
      g.set('.env-bow, .env-back, .env-front, .env-stamp, .env-address, .env-sticker, .env-sparkle, .inv-hint, .inv-to', { autoAlpha: 0 });
      g.set('#flap', { rotationX: 180, zIndex: 0 }); g.set(card, { y: -W * 0.3576, scale: cardScale(), zIndex: 9, clipPath: 'inset(-20% -20% -2% -20%)' });
      g.set('.card-cherry, .inv-scroll', { autoAlpha: 1 }); body.classList.remove('is-sealed'); return;
    }
    tl.to('.env-bow', { y: 6, scale: 0.96, duration: 0.14, ease: 'power2.out' }, 0)
      .to('.env-bow', { y: -W * 0.75, x: W * 0.08, rotation: -32, scale: 1.25, autoAlpha: 0, duration: 0.85, ease: 'power2.in' }, 0.14)
      .to('.env-stamp, .env-address, .env-sticker, .env-sparkle, .inv-hint, .inv-to', { autoAlpha: 0, duration: 0.5, ease: 'power1.out' }, 0.1)
      .to('#flap', { rotationX: 180, duration: 0.85, ease: 'power3.inOut' }, 0.3)
      .set('#flap', { zIndex: 0 }, 0.72)
      .set(card, { zIndex: 9 }, 0.8)
      .to(card, { clipPath: 'inset(-20% -20% -2% -20%)', duration: 1.1, ease: 'power2.inOut' }, 0.8)
      .to(card, { y: -W * 0.3576, scale: cardScale(), duration: 1.6, ease: 'cine' }, 0.85)
      .fromTo(card, { rotation: -2.5 }, { rotation: 0, duration: 1.8, ease: 'settle' }, 0.85)
      .to('.env-back, .env-front, #flap', { y: innerHeight * 0.75, rotation: 7, autoAlpha: 0, duration: 1.2, ease: 'fall' }, 1.0)
      .fromTo('.card-cherry', { autoAlpha: 0, scale: 0.7, rotation: -22 }, { autoAlpha: 1, scale: 1, rotation: 0, duration: 1.0, ease: 'settle' }, 1.75)
      .call(function () {
        var c = centre(card); FX.burst && FX.burst(c.x, c.y - 30, 150, { spread: 1.35, power: 1150 }); FX.flash && FX.flash();
      }, null, 1.55)
      .call(function () { body.classList.remove('is-sealed'); }, null, 1.95)
      .fromTo('.inv-scroll', { autoAlpha: 0, y: -6 }, { autoAlpha: 1, y: 0, duration: 1.2 }, 2.4);
  });
  addEventListener('resize', function () { if (opened) g.set(card, { scale: cardScale(), y: -env.getBoundingClientRect().width * 0.3576 }); });
  addEventListener('keydown', function (e) { if (!opened && (e.key === 'Enter' || e.key === ' ') && document.activeElement === body) $('#open').click(); });

  /* ------------------------------------------------------------ 2. cover: the letters give when touched */
  $$('.nb').forEach(function (b, i) {
    b.addEventListener('click', function () {
      var img = b.querySelector('img');
      g.timeline().to(b, { scaleX: 1.12, scaleY: 0.9, duration: 0.12, ease: 'power2.out', transformOrigin: '50% 80%' })
        .to(b, { scaleX: 1, scaleY: 1, duration: 1.1, ease: 'elastic.out(1, 0.5)' });
      M.nudge(actors.nb[i], rnd(-40, 40), -60, rnd(-30, 30));
      var c = centre(b); FX.burst && FX.burst(c.x, c.y, 22, { spread: 3, power: 420 });
    });
  });

  /* ------------------------------------------------------------ 3. the lightstick */
  var stick = $('#lightstick');
  if (stick) stick.addEventListener('click', function () {
    g.timeline().to(stick, { rotation: 6, duration: 0.22, ease: 'power2.out' })
      .to(stick, { rotation: 30, duration: 0.42, ease: 'power2.inOut' })
      .to(stick, { rotation: 4, duration: 0.5, ease: 'power2.inOut' })
      .to(stick, { rotation: 16, duration: 1.2, ease: 'settle' });
    FX.ocean && FX.ocean.wave();
  });

  /* ------------------------------------------------------------ 4 & 9. cards and polaroids turn over */
  function flip(el, inner) {
    var on = el.getAttribute('aria-pressed') !== 'true';
    el.setAttribute('aria-pressed', on ? 'true' : 'false');
    g.timeline().to(el, { y: -8, scale: 1.04, duration: 0.25, ease: 'power2.out' }, 0)
      .to(inner, { rotationY: on ? 180 : 0, duration: 0.85, ease: 'power3.inOut' }, 0)
      .to(el, { y: 0, scale: 1, duration: 0.7, ease: 'settle' }, 0.5);
  }
  $$('.pc').forEach(function (b) { b.addEventListener('click', function () { flip(b, b.querySelector('.pc-in')); }); });
  $$('.pol').forEach(function (b, i) {
    b.addEventListener('click', function () {
      var on = b.getAttribute('aria-pressed') !== 'true', a = actors.pols[i]; a.extra = a.extra || { y: 0 };
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
      g.to(b.querySelector('.pol-in'), { rotationY: on ? 180 : 0, duration: 0.85, ease: 'power3.inOut' });
      g.timeline().to(a.extra, { y: -6, duration: 0.25, ease: 'power2.out' }).to(a.extra, { y: 0, duration: 0.7, ease: 'settle' });
      M.nudge(a, 0, 0, rnd(-25, 25));
    });
  });

  /* ------------------------------------------------------------ 5. send a wish across the sky */
  var dream = $('#dream');
  if (dream) dream.addEventListener('click', function (e) {
    var r = dream.getBoundingClientRect();
    FX.sky && FX.sky.shoot(e.clientX - r.left + 60, e.clientY - r.top - 30);
    FX.burst && FX.burst(e.clientX, e.clientY, 14, { spread: 3, power: 260 });
  });

  /* ------------------------------------------------------------ 6. pop girl: the camera flash */
  var pop = $('#pop');
  function snap() { FX.flash && FX.flash(); g.fromTo('#pop .bg', { filter: 'brightness(1.22) contrast(1.1)' }, { filter: 'brightness(1) contrast(1)', duration: 0.6, ease: 'power2.out' }); }
  if (pop) pop.addEventListener('click', function (e) {
    if (e.target.closest('#disco')) { FX.spots && FX.spots.kick2(); M.nudge(actors.disco, 0, 0, rnd(60, 90) * (Math.random() < 0.5 ? -1 : 1)); return; }
    snap();
  });

  /* ------------------------------------------------------------ 7. pop a balloon, find a wish */
  $$('.pop-b').forEach(function (b, i) {
    b.addEventListener('click', function () {
      if (b.classList.contains('popped')) return;
      b.classList.add('popped');
      var c = centre(b), host = $('#pink'), hr = host.getBoundingClientRect(), img = b.querySelector('img');
      g.timeline().to(b, { scale: 1.08, duration: 0.07, ease: 'power1.out' }).to(b, { scale: 1.45, autoAlpha: 0, filter: 'blur(5px)', duration: 0.16, ease: 'power2.out' });
      FX.burst && FX.burst(c.x, c.y - 30, 70, { spread: 3.1, power: 700 });
      var t = document.createElement('span');
      t.className = 'wish-tag'; t.textContent = b.dataset.wish;
      t.style.left = ((c.x - hr.left) / hr.width * 100) + '%'; t.style.top = ((c.y - hr.top) / hr.height * 100) + '%';
      host.appendChild(t);
      var rot = (i % 2 ? 4 : -5);
      g.fromTo(t, { autoAlpha: 0, y: -30, rotation: rot * 3, xPercent: -50, yPercent: -50 }, { autoAlpha: 1, y: 0, rotation: rot, duration: 1.3, ease: 'settle', delay: 0.08 });
      if ($$('.pop-b:not(.popped)').length === 0) setTimeout(function () { FX.rain && FX.rain(2000); }, 400);
    });
  });

  /* ------------------------------------------------------------ 8. the dark: a soft light that follows, with weight */
  var dark = $('#dark'), shade = $('#dark-shade');
  if (dark && shade) {
    var tx = 0.6, ty = 0.45, lastMove = -10, sx = new M.Spring(9, 5.5, 0.6), sy = new M.Spring(9, 5.5, 0.45);
    function aim(e) { var r = dark.getBoundingClientRect(); tx = (e.clientX - r.left) / r.width; ty = (e.clientY - r.top) / r.height; lastMove = M.time(); }
    dark.addEventListener('pointermove', aim); dark.addEventListener('pointerdown', aim);
    M.hook(function (t, dt) {
      if (t - lastMove > 2.5) { tx = 0.5 + 0.26 * M.noise(t * 0.06, 21); ty = 0.45 + 0.15 * M.noise(t * 0.05, 33); }
      sx.t = tx; sy.t = ty;
      shade.style.setProperty('--mx', (sx.step(dt) * 100).toFixed(2) + '%');
      shade.style.setProperty('--my', (sy.step(dt) * 100).toFixed(2) + '%');
    }, dark);
  }

  /* ------------------------------------------------------------ 11. candles, wish, celebration */
  var fin = $('#finale'), cake = $('#cake'), flames = $('#flames'), live = $('#fin-live');
  var WICKS = window.CAKE_WICKS || [], flameEls = [], glow = null, lit = true;
  function light() {
    flames.innerHTML = ''; flameEls = [];
    glow = document.createElement('span'); glow.className = 'cake-glow'; flames.appendChild(glow);
    WICKS.forEach(function (w, i) {
      var f = document.createElement('span'); f.className = 'flame';
      f.style.left = (w[0] * 100) + '%'; f.style.top = (w[1] * 100) + '%';
      f.innerHTML = '<img src="assets/props/flame.webp" alt="">';
      flames.appendChild(f); flameEls.push({ el: f, seed: i * 4.1 + 2, on: 1 });
    });
    lit = true;
  }
  light();
  // a living flame: it leans, stretches and gutters on its own noise; the cake picks up its warmth
  M.hook(function (t) {
    var sum = 0;
    for (var i = 0; i < flameEls.length; i++) {
      var f = flameEls[i], n1 = M.noise(t * 2.2, f.seed), n2 = M.noise(t * 5.3, f.seed + 1);
      var sy = (0.92 + 0.1 * n1 + 0.05 * n2) * f.on, sk = 5 * M.noise(t * 1.4, f.seed + 2), sx = (0.97 - 0.05 * n1) * f.on;
      f.el.style.transform = 'translate(-50%, -88%) skewX(' + sk.toFixed(2) + 'deg) scale(' + sx.toFixed(3) + ',' + sy.toFixed(3) + ')';
      f.el.style.opacity = (0.9 + 0.1 * n2) * f.on;
      sum += sy;
    }
    if (glow) glow.style.opacity = (flameEls.length ? (sum / flameEls.length) : 0) * 0.9;
  }, fin);
  function smoke(f, i) {
    var s = document.createElement('span'); s.className = 'smoke'; s.style.left = f.el.style.left; s.style.top = f.el.style.top; flames.appendChild(s);
    g.fromTo(s, { autoAlpha: 0.75, y: 0, scaleX: 0.6, scaleY: 0.8 }, { autoAlpha: 0, y: -70 - rnd(0, 30), x: rnd(-14, 14), scaleX: 1.9, scaleY: 2.4, rotation: rnd(-14, 14), duration: rnd(1.8, 2.6), ease: 'power1.out', delay: i * 0.05, onComplete: function () { s.remove(); } });
  }
  cake.addEventListener('click', function () {
    if (!lit) return; lit = false;
    fin.classList.add('is-blown');
    // the breath sweeps across the candles from one side
    var order = flameEls.slice().sort(function (a, b) { return parseFloat(a.el.style.left) - parseFloat(b.el.style.left); });
    order.forEach(function (f, i) {
      g.to(f, { on: 0, duration: 0.28, delay: i * 0.06, ease: 'power2.in', onComplete: function () { smoke(f, 0); } });
    });
    live.textContent = 'The candles are out. Happy birthday, Srishti!';
    var tl = g.timeline({ delay: reduced ? 0 : 0.7 });
    tl.to('.f-wish, .f-hint', { autoAlpha: 0, y: -10, duration: 0.6, ease: 'power2.in' }, 0)
      .call(function () { FX.flash && FX.flash(); FX.beams && FX.beams.hype(); FX.cannons && FX.cannons(); }, null, 0.05)
      .call(function () { FX.cannons && FX.cannons(); }, null, 0.75)
      .call(function () { FX.rain && FX.rain(3600); }, null, 1.4);
    $$('.fin-name img').forEach(function (n, i) {
      tl.fromTo(n, { autoAlpha: 0, y: -innerHeight * 0.55, rotation: rnd(-14, 14) }, { autoAlpha: 1, y: 0, rotation: 0, duration: rnd(1.3, 1.6), ease: 'settle' }, 0.5 + i * 0.1);
    });
    $$('.fb').forEach(function (b, i) {
      // released: a slow start, then the lift takes them; each drifts its own way
      tl.to(b, { y: -innerHeight * 1.35, x: rnd(-60, 60), rotation: rnd(-12, 12), duration: rnd(5.5, 8.5), ease: 'power1.in' }, 0.2 + rnd(0, 0.9));
    });
    tl.fromTo('.fin-end', { autoAlpha: 0, y: 12 }, { autoAlpha: 1, y: 0, duration: 1.6 }, 2.6);
  });
  $('#relight').addEventListener('click', function () {
    fin.classList.remove('is-blown'); live.textContent = '';
    g.to('.fin-end', { autoAlpha: 0, duration: 0.5 });
    g.to('.fin-name img', { autoAlpha: 0, y: -30, duration: 0.6, stagger: 0.04, ease: 'power2.in' });
    g.killTweensOf('.fb');
    g.fromTo('.fb', { y: 160, x: 0, rotation: 0, autoAlpha: 0 }, { y: 0, autoAlpha: 1, duration: 2.2, stagger: 0.08 });
    g.to('.f-wish, .f-hint', { autoAlpha: 1, y: 0, duration: 1, delay: 0.8 });
    light();
    g.from(flameEls, { on: 0, duration: 0.6, stagger: 0.08, ease: 'power2.out' });
  });

  M.start();
})();
