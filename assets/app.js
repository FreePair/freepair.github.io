/* FreePair project page. No dependencies. Data comes from assets/data.js (window.FP). */
(function () {
'use strict';
const $ = (s, r) => (r || document).querySelector(s), $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const ss = x => { x = Math.min(1, Math.max(0, x)); return x * x * (3 - 2 * x); };
const REDUCED = matchMedia('(prefers-reduced-motion: reduce)').matches;
const QT = (location.hash.match(/t=([\d.]+)/) || [])[1];                 // #t=3.2 freezes the hero at that time (for stills)

/* ------------------------------------------------------------------ navigation */
(function nav() {
  const nav = $('.nav'), hero = $('.hero'), links = $$('.nav a.l');
  const secs = links.map(a => $(a.getAttribute('href')));
  function upd() {
    const solid = scrollY > hero.offsetHeight - 70; nav.classList.toggle('solid', solid); nav.classList.toggle('dark', !solid && scrollY > 30);
    let cur = 0; secs.forEach((s, i) => { if (s && s.getBoundingClientRect().top < innerHeight * 0.4) cur = i; });
    links.forEach((a, i) => a.classList.toggle('here', i === cur && scrollY > 40));
  }
  addEventListener('scroll', upd, { passive: true }); addEventListener('resize', upd); upd();
})();

/* ------------------------------------------------------------------ hero: the wall */
(function heroWall() {
  const G = FP.hero, box = $('#wallbox'), vid = $('#wallv'), cv = $('#wallc'), glow = $('#glow'), tip = $('#tip');
  if (!cv) return;
  const ctx = cv.getContext('2d'), W = G.W, H = G.H, PW = G.PW, PH = G.PH;
  const letter = document.createElement('canvas'); letter.width = W; letter.height = H; const lx = letter.getContext('2d');
  const reveal = document.createElement('canvas'); reveal.width = W; reveal.height = H; const rx = reveal.getContext('2d');
  const mask = new Image(), poster = new Image(); let ready = 0;
  mask.onload = poster.onload = () => { if (++ready === 2) start(); };
  mask.src = 'media/hero/mask.png'; poster.src = 'media/hero/wall.jpg';
  const src = () => (vid.readyState >= 2 && !REDUCED ? vid : poster);
  const stops = [[0, [63, 123, 255]], [.48, [154, 102, 255]], [1, [255, 138, 58]]];
  function gcol(x) { const u = Math.min(1, Math.max(0, (x - G.text[0]) / G.text[2])); for (let i = 1; i < stops.length; i++) if (u <= stops[i][0]) { const a = stops[i - 1], b = stops[i], k = (u - a[0]) / (b[0] - a[0]); return a[1].map((v, j) => Math.round(v + (b[1][j] - v) * k)); } return stops[2][1]; }
  const wash = lx.createLinearGradient(G.text[0], 0, G.text[0] + G.text[2], 0); stops.forEach(s => wash.addColorStop(s[0], 'rgb(' + s[1] + ')'));
  const K = 2 / 3;                                                        // reveal duration reduced by 1/3
  const T = rc => ({ r: rc[0], c: rc[1], x: rc[1] * PW, y: rc[0] * PH });
  const pairs = G.pairs.map((p, i) => Object.assign({}, p, { i, t: p.t * K, A: T(p.a), B: T(p.b) }));
  pairs.forEach(p => { p.col = gcol((p.A.x + p.B.x) / 2 + PW / 2); });
  const inl = pairs.filter(p => p.inl), out = pairs.filter(p => !p.inl);
  const END = Math.max.apply(null, inl.map(p => p.t)) + 1.9 * K;
  const lit = []; inl.forEach(p => { lit.push([p.A, p.t]); lit.push([p.B, p.t + .36 * K]); }); G.sliver.forEach(s => lit.push([T(s), s[2] * K]));
  const at = {}; pairs.forEach(p => { at[p.a[0] + ',' + p.a[1]] = p; at[p.b[0] + ',' + p.b[1]] = p; });
  const MARK = { mark: true, id: 'xpot', route: 'visual', diff: G.markPair.diff, shared: G.markPair.shared };
  const ctr = t => [t.x + PW / 2, t.y + PH / 2];
  function link(a, b, bend, u, col, al, w) {
    const A = ctr(a), B = ctr(b), qx = (A[0] + B[0]) / 2 - (B[1] - A[1]) * bend, qy = (A[1] + B[1]) / 2 + (B[0] - A[0]) * bend;
    ctx.beginPath();
    for (let i = 0; i <= 22; i++) { const s = u * i / 22, x = (1 - s) * (1 - s) * A[0] + 2 * (1 - s) * s * qx + s * s * B[0], y = (1 - s) * (1 - s) * A[1] + 2 * (1 - s) * s * qy + s * s * B[1]; i ? ctx.lineTo(x, y) : ctx.moveTo(x, y); }
    ctx.strokeStyle = 'rgba(' + col + ',' + al + ')'; ctx.lineWidth = w; ctx.shadowColor = 'rgb(' + col + ')'; ctx.shadowBlur = 14; ctx.stroke(); ctx.shadowBlur = 0;
  }
  function tile(q, a, ring) {
    ctx.globalAlpha = a; ctx.drawImage(src(), q.x, q.y, PW, PH, q.x, q.y, PW, PH);
    if (ring) { ctx.strokeStyle = 'rgba(255,255,255,' + a + ')'; ctx.lineWidth = 2.5; ctx.strokeRect(q.x - 1.5, q.y - 1.5, PW + 1, PH + 1); }
    ctx.globalAlpha = 1;
  }
  let lastLetter = -1;
  function renderLetter(t) {
    lx.globalCompositeOperation = 'source-over'; lx.globalAlpha = 1; lx.clearRect(0, 0, W, H);
    lx.drawImage(src(), 0, 0, W, H);
    lx.globalCompositeOperation = 'color'; lx.globalAlpha = .5; lx.fillStyle = wash; lx.fillRect(0, 0, W, H);
    lx.globalCompositeOperation = 'screen'; lx.globalAlpha = .34; lx.fillRect(0, 0, W, H);
    lx.globalCompositeOperation = 'destination-in'; lx.globalAlpha = 1; lx.drawImage(mask, 0, 0);
    if (t < END) {
      rx.clearRect(0, 0, W, H); rx.fillStyle = '#fff';
      for (const [q, ts] of lit) { const a = ss((t - ts) / (.3 * K)); if (a > 0) { rx.globalAlpha = a; rx.fillRect(q.x, q.y, PW, PH); } }
      rx.globalAlpha = 1; lx.drawImage(reveal, 0, 0);
    }
    lx.globalCompositeOperation = 'source-over';
  }
  /* hover / tap */
  let hover = null, demo = null, demoUntil = 0, amb = null, nextAmb = 0, ambK = 0, shown = null;
  function pick(e) {
    const b = cv.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * W, y = (e.clientY - b.top) / b.height * H;
    const m = G.mark; if (x >= m[0] && x <= m[0] + m[2] && y >= m[1] && y <= m[1] + m[3]) return MARK;
    return at[Math.floor(y / PH) + ',' + Math.floor(x / PW)] || null;
  }
  cv.addEventListener('pointermove', e => { hover = pick(e); cv.style.cursor = hover ? 'pointer' : 'default'; });
  cv.addEventListener('pointerdown', e => { hover = pick(e); });
  cv.addEventListener('pointerleave', () => { hover = null; });
  const ROUTE = { semantic: ['Semantic', '#B79CFF'], visual: ['Visual', '#7DB4FF'], motion: ['Motion', '#FFB06A'] };
  function card(p) {
    if (p === shown) return; shown = p;
    if (!p) { tip.classList.remove('on'); $$('video', tip).forEach(v => v.pause()); return; }
    const vs = $$('video', tip); vs[0].src = 'media/pairs/' + p.id + '_source.mp4'; vs[1].src = 'media/pairs/' + p.id + '_target.mp4'; vs.forEach(v => { const pr = v.play(); if (pr) pr.catch(() => {}); });
    $('.route', tip).innerHTML = 'Found by <b style="color:' + ROUTE[p.route][1] + '">' + ROUTE[p.route][0].toLowerCase() + ' similarity</b>';
    $('.d', tip).textContent = p.diff; $('.s', tip).textContent = p.shared;
    const k = box.clientWidth / W, tw = tip.offsetWidth, th = tip.offsetHeight || 250;
    let x0, x1, y0, y1;
    if (p.mark) { x0 = G.mark[0]; x1 = x0 + G.mark[2]; y0 = G.mark[1]; y1 = y0 + G.mark[3]; } else { x0 = Math.min(p.A.x, p.B.x); x1 = Math.max(p.A.x, p.B.x) + PW; y0 = Math.min(p.A.y, p.B.y); y1 = Math.max(p.A.y, p.B.y) + PH; }
    let left = (x0 + x1) / 2 * k - tw / 2, top = y1 * k + 16;
    if (top + th > box.clientHeight - 10) top = y0 * k - th - 16;
    if (top < 70) top = Math.min(box.clientHeight - th - 10, y1 * k + 16);
    left = Math.max(12, Math.min(box.clientWidth - tw - 12, left));
    tip.style.transform = 'translate(' + Math.round(left) + 'px,' + Math.round(top) + 'px)'; tip.classList.add('on');
  }
  let t0 = null, running = true, last = 0;
  new IntersectionObserver(es => { running = es[0].isIntersecting; if (running) { if (!REDUCED) { const pr = vid.play(); if (pr) pr.catch(() => {}); } requestAnimationFrame(frame); } else { vid.pause(); card(null); } }, { threshold: 0.02 }).observe(box);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && running) requestAnimationFrame(frame); });
  function frame(now) {
    if (!ready || ready < 2) return;
    if (t0 == null) t0 = now;
    const t = QT != null ? parseFloat(QT) : REDUCED ? END + 60 : (now - t0) / 1000;
    if (now - lastLetter > 60 || t < END) { renderLetter(t); lastLetter = now; }
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
    const ia = ss((t - .3 * K) / (.6 * K));
    if (ia > 0) {      // the mark: one real pair, source behind and target in front
      const m = G.mark; ctx.save(); ctx.beginPath();
      for (const r of G.markRects) { if (ctx.roundRect) ctx.roundRect(r[0] - 1, r[1] - 1, r[2] + 2, r[3] + 2, G.markR); else ctx.rect(r[0], r[1], r[2], r[3]); }
      ctx.clip(); ctx.globalAlpha = ia; ctx.drawImage(src(), m[0], m[1], m[2], m[3], m[0], m[1], m[2], m[3]); ctx.restore(); ctx.globalAlpha = 1;
    }
    ctx.drawImage(letter, 0, 0);
    let done = 0; for (const p of inl) done += ss((t - p.t - .4 * K) / (.3 * K));
    glow.style.opacity = (.62 * done / inl.length).toFixed(3);
    ctx.lineCap = 'round'; ctx.globalCompositeOperation = 'lighter';
    for (const p of inl) { const u = (t - p.t) / (.36 * K); if (u <= 0) continue; const al = t < p.t + .8 * K ? 1 : Math.max(0, 1 - (t - p.t - .8 * K) / (.9 * K)); if (al > .01) link(p.A, p.B, p.bend, Math.min(1, u), p.col, al, 2.4); }
    ctx.globalCompositeOperation = 'source-over';
    if (t > END - .6 * K) {
      const oa = ss((t - END + .6 * K) / (1.2 * K));
      for (const p of out) { tile(p.A, .42 * oa); tile(p.B, .42 * oa); }
      if (!demo && QT == null && !REDUCED) { demo = out.slice().sort((a, b) => Math.hypot(a.A.c - 37, a.A.r - 25) - Math.hypot(b.A.c - 37, b.A.r - 25))[0]; demoUntil = t + 7; }
      if (QT != null && !demo) { demo = out.slice().sort((a, b) => Math.hypot(a.A.c - 37, a.A.r - 25) - Math.hypot(b.A.c - 37, b.A.r - 25))[0]; demoUntil = 1e9; }
      if (!hover && t > demoUntil && t > nextAmb && !REDUCED) { amb = { p: out[ambK++ % out.length], t: t }; nextAmb = t + 3.4; }
      if (amb && !hover) { const u = t - amb.t, al = ss(u / .3) * (1 - ss((u - 2.4) / .8)); if (al > 0) { tile(amb.p.A, al); tile(amb.p.B, al * ss((u - .3) / .3)); ctx.globalCompositeOperation = 'lighter'; link(amb.p.A, amb.p.B, amb.p.bend, Math.min(1, u / .4), [59, 227, 138], al * .9, 2.2); ctx.globalCompositeOperation = 'source-over'; } }
      const h = hover || (t < demoUntil ? demo : null);
      if (h && !h.mark) { tile(h.A, 1, true); tile(h.B, 1, true); ctx.globalCompositeOperation = 'lighter'; link(h.A, h.B, h.bend || .28, 1, [59, 227, 138], 1, 3); ctx.globalCompositeOperation = 'source-over'; }
      if (h && h.mark) { const m = G.mark; ctx.strokeStyle = 'rgba(59,227,138,.9)'; ctx.lineWidth = 3; ctx.strokeRect(m[0] - 4, m[1] - 4, m[2] + 8, m[3] + 8); }
      card(h);
    } else card(null);
    if (running && !document.hidden && QT == null && !REDUCED) requestAnimationFrame(frame);
    else if (REDUCED) { /* one static frame; redraw on hover */ }
  }
  function start() { requestAnimationFrame(frame); if (REDUCED) cv.addEventListener('pointermove', () => requestAnimationFrame(frame)); }
})();

/* ------------------------------------------------------------------ videos play only while they are on screen */
const vio = new IntersectionObserver(es => es.forEach(e => { const v = e.target; v._vis = e.isIntersecting; if (e.isIntersecting && v._want !== false) { const p = v.play(); if (p) p.catch(() => {}); } else v.pause(); }), { threshold: 0.15 });
function freeVideo(v) { v.pause(); if (v._obs) { vio.unobserve(v); v._obs = 0; } v._vis = false; v.removeAttribute('src'); v.load(); }      // give the decoder back
function setVideo(v, src, poster) { if (v.getAttribute('src') !== src) { if (poster) v.poster = poster; v.src = src; } if (!v._obs) { v._obs = 1; vio.observe(v); } if (v._vis) { const p = v.play(); if (p) p.catch(() => {}); } }

/* ------------------------------------------------------------------ FreePair-Data: scroll drives the pipeline */
(function stage() {
  const P = FP.pool, sec = $('#data'), cv = $('#poolc'); if (!cv) return;
  const ctx = cv.getContext('2d'), W = P.W, H = P.H, PW = P.PW, PH = P.PH;
  const dim = new Image(), col = new Image(); let ready = 0; dim.onload = col.onload = () => { if (++ready === 2) req(); };
  dim.src = 'media/data/pool_dim.jpg'; col.src = 'media/data/pool_col.jpg';
  let seed = 4242; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const SC = [[176, 124, 255], [77, 163, 255], [255, 154, 60]], GREEN = [59, 227, 138], RED = [255, 90, 78];
  const S0 = [.15, .27, .39], G1 = [.53, .64], G2 = [.67, .78];               // where each signal starts; the two verification sweeps
  const N = 703, links = [];
  for (let i = 0; i < N; i++) {
    const u = rnd(), s = u < .18 ? 0 : u < .50 ? 1 : 2; let ra, ca, rb, cb;
    do { ra = 4 + Math.floor(rnd() * (P.R - 8)); ca = 2 + Math.floor(rnd() * (P.C - 4)); const L = 3 + rnd() * (s === 2 ? 13 : 9), a = rnd() * 6.283; rb = Math.round(ra + L * Math.sin(a) * .9); cb = Math.round(ca + L * Math.cos(a)); }
    while (rb < 3 || rb >= P.R - 3 || cb < 1 || cb >= P.C - 1 || (rb === ra && cb === ca));
    links.push({ s, ra, ca, rb, cb, bend: (rnd() - .5) * .6 });
  }
  const order = links.map((_, i) => i).sort(() => rnd() - .5), n1 = 75, n2 = 69;       // 703K -> 75K -> 68.6K, at one link per thousand pairs
  order.forEach((i, j) => { links[i].k1 = j < n1; links[i].k2 = j < n2; });
  const demo = { s: 1, ra: P.demo[0][0], ca: P.demo[0][1], rb: P.demo[1][0], cb: P.demo[1][1], bend: .25, k1: true, k2: true, demo: true }; links.push(demo);
  for (const l of links) {
    l.ax = l.ca * PW + PW / 2; l.ay = l.ra * PH + PH / 2; l.bx = l.cb * PW + PW / 2; l.by = l.rb * PH + PH / 2; l.mx = (l.ax + l.bx) / 2;
    l.qx = l.mx - (l.by - l.ay) * l.bend; l.qy = (l.ay + l.by) / 2 + (l.bx - l.ax) * l.bend;
    l.d = Math.min(1, Math.hypot(l.ax - W / 2, (l.ay - H / 2) * 1.6) / (W * .55)) * .07 + rnd() * .015;
  }
  function path(l, u) { ctx.moveTo(l.ax, l.ay); if (u >= 1) { ctx.quadraticCurveTo(l.qx, l.qy, l.bx, l.by); return; } for (let i = 1; i <= 14; i++) { const s = u * i / 14; ctx.lineTo((1 - s) * (1 - s) * l.ax + 2 * (1 - s) * s * l.qx + s * s * l.bx, (1 - s) * (1 - s) * l.ay + 2 * (1 - s) * s * l.qy + s * s * l.by); } }
  function ends(l, a, both) { ctx.globalAlpha = a; ctx.drawImage(col, l.ca * PW, l.ra * PH, PW, PH, l.ca * PW, l.ra * PH, PW, PH); if (both) ctx.drawImage(col, l.cb * PW, l.rb * PH, PW, PH, l.cb * PW, l.rb * PH, PW, PH); ctx.globalAlpha = 1; }
  function stroke(c, a, w) { ctx.strokeStyle = 'rgba(' + c + ',' + a + ')'; ctx.lineWidth = w; ctx.stroke(); }
  const mix = (a, b, k) => a.map((v, i) => Math.round(v + (b[i] - v) * k));
  function draw(p) {
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.drawImage(dim, 0, 0);
    const g1 = p >= G1[0] ? -80 + (W + 160) * Math.min(1, (p - G1[0]) / (G1[1] - G1[0])) : null, g2 = p >= G2[0] ? W + 80 - (W + 160) * Math.min(1, (p - G2[0]) / (G2[1] - G2[0])) : null;
    const gk = ss((p - G2[1]) / .04), settled = [[], [], [], []], moving = [];
    for (const l of links) {
      const u = (p - S0[l.s] - l.d) / .03; if (u <= 0) continue;
      let dead = 0;
      if (!l.k1 && g1 != null && g1 > l.mx) dead = Math.exp(-(g1 - l.mx) / 150);
      else if (l.k1 && !l.k2 && g2 != null && g2 < l.mx) dead = Math.exp(-(l.mx - g2) / 150);
      else dead = -1;
      if (dead >= 0) { if (dead > .03 && p < (l.k1 ? G2[1] : G1[1]) + .01) moving.push([l, 1, RED, dead]); continue; }
      const surv = l.k1 && l.k2 && gk > 0;
      if (u < 1) moving.push([l, u * u * (3 - 2 * u), SC[l.s], .85]); else if (surv && gk < 1) moving.push([l, 1, mix(SC[l.s], GREEN, gk), 1]); else settled[surv ? 3 : l.s].push(l);
    }
    for (let k = 0; k < 4; k++) for (const l of settled[k]) ends(l, k === 3 ? 1 : .85, true);
    for (const m of moving) ends(m[0], m[3], m[1] >= 1);
    ctx.globalCompositeOperation = 'lighter'; ctx.lineCap = 'round';
    for (let k = 0; k < 4; k++) { if (!settled[k].length) continue; const c = k === 3 ? GREEN : SC[k]; ctx.beginPath(); for (const l of settled[k]) path(l, 1); stroke(c, .16, k === 3 ? 9 : 6); stroke(c, k === 3 ? 1 : .82, k === 3 ? 2.6 : 1.7); }
    for (const m of moving) { ctx.beginPath(); path(m[0], m[1]); stroke(m[2], .16 * m[3], 6); stroke(m[2], m[3], 1.8); }
    for (const [g, on] of [[g1, p < G1[1]], [g2, p < G2[1]]]) if (g != null && on) { const gr = ctx.createLinearGradient(g - 70, 0, g + 70, 0); gr.addColorStop(0, 'rgba(59,227,138,0)'); gr.addColorStop(.5, 'rgba(59,227,138,.22)'); gr.addColorStop(1, 'rgba(59,227,138,0)'); ctx.fillStyle = gr; ctx.fillRect(g - 70, 0, 140, H); ctx.fillStyle = 'rgba(120,255,190,.95)'; ctx.fillRect(g - 1.5, 0, 3, H); }
    ctx.globalCompositeOperation = 'source-over';
    const da = ss((p - .83) / .04); if (da > 0) { ctx.strokeStyle = 'rgba(255,255,255,' + da + ')'; ctx.lineWidth = 2.5; for (const [r, c] of P.demo) ctx.strokeRect(c * PW - 2, r * PH - 2, PW + 4, PH + 4); }
  }
  /* Scroll does not scrub the animation. It only picks one of seven beats; each beat then plays to its end at its own pace,
     and scrolling further inside a beat's range changes nothing. Scrolling fast catches up; scrolling back plays in reverse. */
  const BEAT = [.10, .27, .39, .51, .655, .83, 1.0];        // timeline position where each beat ends
  const CAP = ['40M curated clips are partitioned into pools of 2M—nearly 2 trillion possible pairs per pool.',
    'Semantic retrieval (Qwen3-VL-Embedding) connects clips with related subjects, scenes, and events.',
    'Visual retrieval (DINOv3) captures shared appearance, composition, and camera framing.',
    'Motion retrieval (CoTracker3 point tracks) matches similar dynamics even across different subjects and scenes.',
    'A bidirectional reranker filters out superficial topic matches with agent-calibrated thresholds, keeping ~11% of candidates.',
    'A VLM verifies each pair across seven content dimensions, requiring both shared context and a clear transformation.',
    'Each verified pair receives a four-part relational annotation: source, target, differences, and shared content.'];
  const steps = $$('#steps li'), sig = $$('#sig li'), fun = $$('#funnel b'), cap = $('#scap'), anno = $('#anno'), dots = $$('#beats i');
  const fmt = v => (v >= 100 || Math.abs(v - Math.round(v)) < .05 ? Math.round(v) : v.toFixed(1)) + 'K', ease = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
  const CX = [.15, .265, .27, .385, .39, .505], CY = [0, .18, .18, .5, .5, 1];      // candidates found so far: 18% semantic, then +32% visual, then +50% motion
  function found(p) { if (p <= CX[0]) return 0; for (let i = 1; i < CX.length; i++) if (p <= CX[i]) return CY[i - 1] + (CY[i] - CY[i - 1]) * (p - CX[i - 1]) / (CX[i] - CX[i - 1]); return 1; }
  const lab2 = fun[2].parentNode.querySelector('span');
  let pa = 0, target = 0, lastBeat = -1, lastStep = -1, lastT = 0, running = false;
  function scrollBeat() { const r = sec.getBoundingClientRect(), span = r.height - innerHeight, s = span > 0 ? Math.min(1, Math.max(0, -r.top / span)) : 0; return Math.min(BEAT.length - 1, Math.floor(s * BEAT.length)); }
  function render(p) {
    draw(p);
    let bi = 0; while (bi < BEAT.length - 1 && p > BEAT[bi] + 1e-4) bi++;
    if (bi !== lastBeat) { lastBeat = bi; cap.textContent = CAP[bi]; dots.forEach((d, i) => d.classList.toggle('on', i <= bi)); }
    const st = bi === 0 ? 0 : bi <= 3 ? 1 : bi <= 5 ? 2 : 3;
    if (st !== lastStep) { lastStep = st; steps.forEach((s, i) => s.classList.toggle('on', i === st)); }
    sig.forEach((s, i) => s.classList.toggle('on', p > S0[i] + .004 && p < G1[0] + .02));
    const on = [p >= .03, p >= S0[0], p >= G1[0], p >= .86, p >= .92];
    fun.forEach((b, i) => b.parentNode.classList.toggle('on', on[i]));
    fun[1].textContent = p <= S0[0] || p >= CX[5] ? '703K' : fmt(Math.max(1, 703 * found(p)));
    fun[2].textContent = p < G1[0] ? '68.6K' : p < G2[0] ? fmt(703 - (703 - 75) * ease((p - G1[0]) / (G1[1] - G1[0]))) : fmt(75 - (75 - 68.6) * ease((p - G2[0]) / (G2[1] - G2[0])));
    const l2 = p >= G1[0] && p < G2[0] ? 'pass the reranker' : 'pass both verification gates'; if (lab2.textContent !== l2) lab2.textContent = l2;
    const show = p >= .84; if (show !== anno.classList.contains('on')) { anno.classList.toggle('on', show); $$('video', anno).forEach(v => { v._want = show; if (!v._obs) { v._obs = 1; vio.observe(v); } if (show && v._vis) { const pr = v.play(); if (pr) pr.catch(() => {}); } else v.pause(); }); }
  }
  function tick(now) {
    const dt = Math.min(.05, (now - lastT) / 1000); lastT = now; const d = target - pa, ad = Math.abs(d);
    if (REDUCED || ad < .0008) { pa = target; running = false; } else pa += Math.sign(d) * Math.min(ad, Math.min(.26, Math.max(.11, ad / 1.1)) * dt);
    render(pa); if (running) requestAnimationFrame(tick);
  }
  function req() { if (ready < 2) return; target = BEAT[scrollBeat()]; if (!running) { running = true; lastT = performance.now(); requestAnimationFrame(tick); } }
  addEventListener('scroll', req, { passive: true }); addEventListener('resize', req);
  const GO = [0, 1, 4, 6];                                  // step buttons jump to the first beat of their stage
  $$('#steps button').forEach((b, i) => b.addEventListener('click', () => { const r = sec.getBoundingClientRect(); scrollTo({ top: scrollY + r.top + (GO[i] + .5) / BEAT.length * (r.height - innerHeight), behavior: REDUCED ? 'auto' : 'smooth' }); }));
})();

/* ------------------------------------------------------------------ paper figures: click to enlarge */
(function zoom() {
  const dlg = $('#zoom'); if (!dlg) return; const img = $('img', dlg);
  $$('.pfig button').forEach(b => b.addEventListener('click', () => { const s = $('img', b); img.src = s.currentSrc || s.src; img.alt = s.alt; if (dlg.showModal) dlg.showModal(); else open(img.src, '_blank'); }));
  dlg.addEventListener('click', () => dlg.close());
})();

/* ------------------------------------------------------------------ scaling charts: drawn when they scroll into view */
(function charts() {
  const A = $('#chartA'); if (!A) return;
  (function () {
    const x0 = 44, x1 = 500, y0 = 40, y1 = 270, pts = [['100K', 3.28], ['300K', 3.40], ['500K', 3.48], ['1M', 3.62]];
    const X = i => x0 + 50 + i * (x1 - x0 - 100) / 3, Y = v => y1 - (v - 3.15) / (3.68 - 3.15) * (y1 - y0);
    let s = '<svg viewBox="0 0 520 330" role="img" aria-label="OpenVE-Bench score rises from 3.28 with 100K matched pairs to 3.62 with 1M; without pretraining it is 3.23."><line x1="' + x0 + '" y1="' + y1 + '" x2="' + x1 + '" y2="' + y1 + '" class="ax"/>';
    s += '<line x1="' + x0 + '" y1="' + Y(3.23) + '" x2="' + x1 + '" y2="' + Y(3.23) + '" class="base"/><text x="' + x1 + '" y="' + (Y(3.23) + 20) + '" class="lb" text-anchor="end">No pretraining 3.23</text>';
    s += '<path pathLength="1" class="ln ours" d="M' + pts.map((p, i) => X(i).toFixed(1) + ' ' + Y(p[1]).toFixed(1)).join(' L') + '"/>';
    pts.forEach((p, i) => { s += '<g class="pt" style="--d:' + (.25 + i * .42) + 's"><circle cx="' + X(i) + '" cy="' + Y(p[1]) + '" r="6.5" class="dot ours"/><text x="' + X(i) + '" y="' + (Y(p[1]) - 16) + '" class="val" text-anchor="middle">' + p[1].toFixed(2) + '</text></g><text x="' + X(i) + '" y="' + (y1 + 26) + '" class="tk" text-anchor="middle">' + p[0] + '</text>'; });
    A.innerHTML = s + '<text x="' + x1 + '" y="' + (y1 + 52) + '" class="lb" text-anchor="end">Pretraining matched pairs</text></svg>';
  })();
  (function () {
    const x0 = 44, x1 = 500, y0 = 40, y1 = 270, SM = [2.27, 2.38, 2.39, 3.40, 3.47], SS = [3.23, 3.25, 3.29, 3.20, 3.24], LB = ['100K', '200K', '300K', '400K', '500K'];
    const X = i => x0 + 40 + i * (x1 - x0 - 110) / 4, Y = v => y1 - (v - 2.1) / (3.65 - 2.1) * (y1 - y0), xm = (X(2) + X(3)) / 2;
    let s = '<svg viewBox="0 0 520 330" role="img" aria-label="With the same number of training pairs, matched pairs followed by synthetic pairs reach 3.47, against 3.24 for synthetic pairs only.">';
    s += '<rect x="' + x0 + '" y="' + (y0 - 12) + '" width="' + (xm - x0) + '" height="' + (y1 - y0 + 12) + '" class="ph m"/><rect x="' + xm + '" y="' + (y0 - 12) + '" width="' + (x1 - xm) + '" height="' + (y1 - y0 + 12) + '" class="ph s"/>';
    s += '<text x="' + (x0 + 12) + '" y="' + (y0 + 8) + '" class="pl m">Matched pairs</text><text x="' + (xm + 12) + '" y="' + (y0 + 8) + '" class="pl s">Synthetic pairs</text><line x1="' + x0 + '" y1="' + y1 + '" x2="' + x1 + '" y2="' + y1 + '" class="ax"/>';
    s += '<path pathLength="1" class="ln other" d="M' + SS.map((v, i) => X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' L') + '"/><path pathLength="1" class="ln ours" d="M' + SM.map((v, i) => X(i).toFixed(1) + ' ' + Y(v).toFixed(1)).join(' L') + '"/>';
    for (let i = 0; i < 5; i++) s += '<g class="pt" style="--d:' + (.2 + i * .36) + 's"><circle cx="' + X(i) + '" cy="' + Y(SS[i]) + '" r="5" class="dot other"/><circle cx="' + X(i) + '" cy="' + Y(SM[i]) + '" r="6" class="dot ours"/></g><text x="' + X(i) + '" y="' + (y1 + 26) + '" class="tk" text-anchor="middle">' + LB[i] + '</text>';
    s += '<g class="pt" style="--d:1.9s"><text x="' + (X(4) + 12) + '" y="' + (Y(3.47) + 2) + '" class="val">3.47</text><text x="' + (X(4) + 12) + '" y="' + (Y(3.24) + 10) + '" class="val o">3.24</text></g>';
    $('#chartB').innerHTML = s + '<text x="' + x1 + '" y="' + (y1 + 52) + '" class="lb" text-anchor="end">Training video pairs</text></svg>';
  })();
  $('#chartC').innerHTML = [['FreePair-Data', 29, '29K', ''], ['OpenVE-3M', 104, '104K', '3.6×'], ['ReCo-Data', 200, '200K', '6.9×'], ['Ditto-1M', 374, '374K', '12.9×']].map((r, i) =>
    '<div class="hr' + (i ? '' : ' ours') + '"><span class="hn">' + r[0] + '</span><span class="ht"><i style="--w:' + (r[1] / 374 * 76).toFixed(1) + '%;--d:' + (.15 + i * .22) + 's"></i><b>' + r[2] + '</b>' + (r[3] ? '<em>' + r[3] + ' more</em>' : '') + '</span></div>').join('');
  const io = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); io.unobserve(e.target); } }), { threshold: .35 });
  $$('.chart, #rank').forEach(c => io.observe(c));
})();

/* ------------------------------------------------------------------ FreePair-Bench: 7 x 7 interlocking 3D jigsaw heatmap */
(function bench() {
  const B = FP.bench, grid = $('#grid'), card = $('#case'); if (!grid) return;
  const lo = 17, hi = 45, a = [204, 237, 216], b = [8, 160, 80], CW = 80, CH = 64, TH = 11.2, CR = 11;
  /* Balanced Eulerian tab/socket orientation: every interior piece has 2 knobs + 2 sockets (mix of opposite & L-shaped) */
  const H = Array.from({ length: 8 }, () => Array(7).fill(0)), V = Array.from({ length: 7 }, () => Array(8).fill(0));
  for (let r = 1; r < 7; r++) for (let k = 0; k < 7; k++) H[r][k] = (r + k) % 2 ? 1 : -1;
  for (let r = 0; r < 7; r++) for (let k = 1; k < 7; k++) V[r][k] = (r + k) % 2 ? -1 : 1;
  [[1, 2], [2, 5], [3, 1], [4, 4], [5, 3]].forEach(([vr, vk]) => { H[vr][vk - 1] *= -1; H[vr][vk] *= -1; V[vr - 1][vk] *= -1; V[vr][vk] *= -1; });
  const f1 = v => v.toFixed(2);
  function jEdge(x0, y0, x1, y1, nx, ny) {
    const P = (u, v) => f1(x0 + u * (x1 - x0) + v * nx) + ' ' + f1(y0 + u * (y1 - y0) + v * ny);
    return 'L' + P(.28, 0) +
      'C' + P(.345, 0) + ',' + P(.405, -.06) + ',' + P(.382, .25) +
      'C' + P(.355, .58) + ',' + P(.342, 1) + ',' + P(.50, 1) +
      'C' + P(.658, 1) + ',' + P(.645, .58) + ',' + P(.618, .25) +
      'C' + P(.595, -.06) + ',' + P(.655, 0) + ',' + P(.72, 0) +
      'L' + P(1, 0);
  }
  function pPath(r, k) {
    const x0 = k * CW, x1 = x0 + CW, y0 = r * CH, y1 = y0 + CH;
    const tl = !r && !k ? CR : 0, tr = !r && k === 6 ? CR : 0, br = r === 6 && k === 6 ? CR : 0, bl = r === 6 && !k ? CR : 0;
    let d = 'M' + f1(x0 + tl) + ' ' + f1(y0);
    d += r === 0 ? 'L' + f1(x1 - tr) + ' ' + f1(y0) + (tr ? 'A' + tr + ' ' + tr + ' 0 0 1 ' + f1(x1) + ' ' + f1(y0 + tr) : '') : jEdge(x0, y0, x1, y0, 0, H[r][k] * TH);
    d += k === 6 ? 'L' + f1(x1) + ' ' + f1(y1 - br) + (br ? 'A' + br + ' ' + br + ' 0 0 1 ' + f1(x1 - br) + ' ' + f1(y1) : '') : jEdge(x1, y0, x1, y1, V[r][k + 1] * TH, 0);
    d += r === 6 ? 'L' + f1(x0 + bl) + ' ' + f1(y1) + (bl ? 'A' + bl + ' ' + bl + ' 0 0 1 ' + f1(x0) + ' ' + f1(y1 - bl) : '') : jEdge(x1, y1, x0, y1, 0, H[r + 1][k] * TH);
    d += k === 0 ? 'L' + f1(x0) + ' ' + f1(y0 + tl) + (tl ? 'A' + tl + ' ' + tl + ' 0 0 1 ' + f1(x0 + tl) + ' ' + f1(y0) : '') : jEdge(x0, y1, x0, y0, V[r][k] * TH, 0);
    return d + 'Z';
  }
  /* True 3D sculpted cushion bevel + bottom tile thickness + soft drop shadow */
  let defs = '<defs>' +
    '<filter id="puz3D" x="-22%" y="-22%" width="144%" height="152%" color-interpolation-filters="sRGB">' +
      '<feOffset in="SourceAlpha" dx="0" dy="2.6" result="shOff"/>' +
      '<feGaussianBlur in="shOff" stdDeviation="1.7" result="shBlur"/>' +
      '<feFlood flood-color="#0A2314" flood-opacity=".17" result="shCol"/>' +
      '<feComposite in="shCol" in2="shBlur" operator="in" result="dropSh"/>' +
      '<feOffset in="SourceAlpha" dx="0" dy="1.7" result="lipOff"/>' +
      '<feFlood flood-color="#0B3D20" flood-opacity=".26" result="lipCol"/>' +
      '<feComposite in="lipCol" in2="lipOff" operator="in" result="lip3D"/>' +
      '<feOffset in="SourceAlpha" dx="2.0" dy="2.2" result="tlOff"/>' +
      '<feGaussianBlur in="tlOff" stdDeviation="1.25" result="tlBlur"/>' +
      '<feComposite in="SourceAlpha" in2="tlBlur" operator="out" result="tlRim"/>' +
      '<feFlood flood-color="#FFFFFF" flood-opacity=".86" result="tlCol"/>' +
      '<feComposite in="tlCol" in2="tlRim" operator="in" result="bevelHi"/>' +
      '<feOffset in="SourceAlpha" dx="-1.9" dy="-2.1" result="brOff"/>' +
      '<feGaussianBlur in="brOff" stdDeviation="1.4" result="brBlur"/>' +
      '<feComposite in="SourceAlpha" in2="brBlur" operator="out" result="brRim"/>' +
      '<feFlood flood-color="#052914" flood-opacity=".28" result="brCol"/>' +
      '<feComposite in="brCol" in2="brRim" operator="in" result="bevelLo"/>' +
      '<feMerge><feMergeNode in="dropSh"/><feMergeNode in="lip3D"/><feMergeNode in="SourceGraphic"/><feMergeNode in="bevelLo"/><feMergeNode in="bevelHi"/></feMerge>' +
    '</filter>' +
    '<filter id="puzLift3D" x="-30%" y="-30%" width="160%" height="175%" color-interpolation-filters="sRGB">' +
      '<feOffset in="SourceAlpha" dx="0" dy="6.5" result="shOff"/>' +
      '<feGaussianBlur in="shOff" stdDeviation="4.2" result="shBlur"/>' +
      '<feFlood flood-color="#091E12" flood-opacity=".34" result="shCol"/>' +
      '<feComposite in="shCol" in2="shBlur" operator="in" result="dropSh"/>' +
      '<feOffset in="SourceAlpha" dx="0" dy="2.2" result="lipOff"/>' +
      '<feFlood flood-color="#0A331B" flood-opacity=".38" result="lipCol"/>' +
      '<feComposite in="lipCol" in2="lipOff" operator="in" result="lip3D"/>' +
      '<feOffset in="SourceAlpha" dx="2.2" dy="2.4" result="tlOff"/>' +
      '<feGaussianBlur in="tlOff" stdDeviation="1.3" result="tlBlur"/>' +
      '<feComposite in="SourceAlpha" in2="tlBlur" operator="out" result="tlRim"/>' +
      '<feFlood flood-color="#FFFFFF" flood-opacity=".92" result="tlCol"/>' +
      '<feComposite in="tlCol" in2="tlRim" operator="in" result="bevelHi"/>' +
      '<feOffset in="SourceAlpha" dx="-2.0" dy="-2.2" result="brOff"/>' +
      '<feGaussianBlur in="brOff" stdDeviation="1.5" result="brBlur"/>' +
      '<feComposite in="SourceAlpha" in2="brBlur" operator="out" result="brRim"/>' +
      '<feFlood flood-color="#052914" flood-opacity=".32" result="brCol"/>' +
      '<feComposite in="brCol" in2="brRim" operator="in" result="bevelLo"/>' +
      '<feMerge><feMergeNode in="dropSh"/><feMergeNode in="lip3D"/><feMergeNode in="SourceGraphic"/><feMergeNode in="bevelLo"/><feMergeNode in="bevelHi"/></feMerge>' +
    '</filter>' +
    '<radialGradient id="puzSheen" cx=".32" cy=".28" r=".78"><stop offset="0" stop-color="#fff" stop-opacity=".22"/><stop offset=".6" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#052412" stop-opacity=".10"/></radialGradient>';
  let pieces = '', meta = [];
  for (let r = 0; r < 7; r++) for (let k = 0; k < 7; k++) {
    const id = 'pp-' + r + '-' + k, mid = 'pm-' + r + '-' + k, d = pPath(r, k);
    const v = B.grid[r][k], u = Math.pow((v - lo) / (hi - lo), 1.12), col = 'rgb(' + a.map((x, i) => Math.round(x + (b[i] - x) * u)) + ')', dark = u > .55;
    const tOut = r ? -H[r][k] : 0, rOut = k < 6 ? V[r][k + 1] : 0, bOut = r < 6 ? H[r + 1][k] : 0, lOut = k ? -V[r][k] : 0;
    const tx = (k * CW + CW / 2 + (rOut - lOut) * 1.5).toFixed(1), ty = (r * CH + CH / 2 + (bOut - tOut) * 1.5 + .5).toFixed(1);
    const tfill = dark ? '#FFFFFF' : '#122E1E', tsh = dark ? 'rgba(6,30,16,.32)' : 'rgba(255,255,255,.65)';
    /* Mask erodes each piece by 1.3px -> crisp 2.6px physical die-cut gap between interlocking pieces */
    defs += '<path id="' + id + '" d="' + d + '"/>' +
      '<mask id="' + mid + '"><rect x="-20" y="-20" width="600" height="490" fill="#000"/><use href="#' + id + '" fill="#fff" stroke="#000" stroke-width="2.6" stroke-linejoin="round"/></mask>';
    pieces += '<g class="pcell" role="button" tabindex="0" data-r="' + r + '" data-k="' + k + '" aria-label="Change ' + B.dims[r] + ', keep ' + B.dims[k] + ': ' + v + ' cases">' +
      '<g filter="url(#puz3D)"><g mask="url(#' + mid + ')"><use href="#' + id + '" fill="' + col + '"/><use href="#' + id + '" fill="url(#puzSheen)"/></g></g>' +
      '<text x="' + tx + '" y="' + ty + '" text-anchor="middle" dominant-baseline="central" fill="' + tfill + '" style="text-shadow:0 1px 1.5px ' + tsh + '">' + v + '</text></g>';
    meta.push({ id, mid, col, dark, v, tx, ty, tfill, tsh, cx: k * CW + CW / 2, cy: r * CH + CH / 2 });
  }
  defs += '</defs>';
  let h = '<div></div>' + B.dims.map((d, i) => '<div class="cl" style="grid-row:1;grid-column:' + (i + 2) + '" data-k="' + i + '">' + d + '</div>').join('');
  for (let r = 0; r < 7; r++) h += '<div class="rl" style="grid-row:' + (r + 2) + ';grid-column:1" data-r="' + r + '">' + B.dims[r] + '</div>';
  h += '<div class="puzwrap"><svg class="puzsvg" viewBox="0 0 560 448" role="group" aria-label="49 interlocking benchmark dimension puzzle cells">' +
    defs +
    '<g class="puz-board">' + pieces + '</g>' +
    '<g class="puz-lift" id="puzLift"></g>' +
    '</svg></div>';
  grid.innerHTML = h;
  const cells = $$('.pcell', grid), lift = $('#puzLift'), vid = $('video', card);
  function sel(r, k) {
    cells.forEach(c => { const cr = +c.dataset.r, ck = +c.dataset.k; c.classList.toggle('line', cr === r || ck === k); c.classList.toggle('hov-src', cr === r && ck === k); });
    $$('.rl', grid).forEach(e => e.classList.toggle('on', +e.dataset.r === r)); $$('.cl', grid).forEach(e => e.classList.toggle('on', +e.dataset.k === k));
    const m = meta[r * 7 + k];
    lift.setAttribute('transform', 'translate(' + m.cx + ',' + (m.cy - 3.5) + ') scale(1.06) translate(' + (-m.cx) + ',' + (-m.cy) + ')');
    lift.innerHTML = '<g filter="url(#puzLift3D)"><g mask="url(#' + m.mid + ')"><use href="#' + m.id + '" fill="' + m.col + '"/><use href="#' + m.id + '" fill="url(#puzSheen)"/></g></g>' +
      '<g mask="url(#' + m.mid + ')"><use href="#' + m.id + '" fill="none" stroke="#101713" stroke-width="4.6" stroke-linejoin="round"/></g>' +
      '<text x="' + m.tx + '" y="' + m.ty + '" text-anchor="middle" dominant-baseline="central" fill="' + m.tfill + '" style="text-shadow:0 1px 1.5px ' + m.tsh + '">' + m.v + '</text>';
    const c = B.cells[r * 7 + k]; $('.ch', card).textContent = 'Change ' + B.dims[r]; $('.kp', card).textContent = 'Keep ' + B.dims[k]; $('.n', card).textContent = '1 of ' + B.grid[r][k] + ' cases';
    if (!c) return; $('.q', card).textContent = '“' + c.ins + '”'; $('.c1', card).textContent = c.change; $('.c2', card).textContent = c.keep;
    setVideo(vid, 'media/bench/' + c.id + '.mp4', 'media/bench/' + c.id + '.jpg');
  }
  cells.forEach(c => {
    const f = () => sel(+c.dataset.r, +c.dataset.k);
    c.addEventListener('pointerenter', f); c.addEventListener('focus', f); c.addEventListener('click', f);
    c.addEventListener('keydown', e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); f(); } });
  });
  sel(2, 4);
})();

/* ------------------------------------------------------------------ results */
(function results() {
  const R = $('#rank'); if (!R) return;
  R.innerHTML = '<div class="br brh"><span></span><span></span><span></span><span class="bc">Backbone</span><span class="bc">Synthetic</span><span class="bc">Real</span></div>' + FP.rank.map(r =>
    '<div class="br' + (r[0] === 'FreePair' ? ' ours' : '') + '"><span class="bn">' + r[0] + '</span><span class="bt"><i style="--w:' + (r[4] / 3.9 * 100).toFixed(1) + '%"></i></span><span class="bv">' + r[4].toFixed(2) + '</span><span class="bc">' + r[1] + '</span><span class="bc">' + r[2] + '</span><span class="bc">' + r[3] + '</span></div>').join('');
  /* comparison */
  const tabs = $('#cmptabs'), box = $('#cmp'), NAMES = [['bernini', 'Bernini'], ['joyai', 'JoyAI-Video-Edit'], ['sama', 'SAMA']], LAB = { teddy: 'Motion', seagull: 'Object addition', pixel: 'Style' };
  tabs.innerHTML = FP.cmp.map((c, i) => '<button class="tab" role="tab" type="button" aria-selected="' + (i === 0) + '">' + LAB[c.key] + '</button>').join('');
  box.innerHTML = '<p class="ins"></p><div class="top"><figure><div class="im"><video muted loop playsinline preload="none"></video></div><figcaption><b>Source</b></figcaption></figure><figure class="ours"><div class="im"><video muted loop playsinline preload="none"></video></div><figcaption><b>FreePair</b></figcaption></figure></div><div class="rest">' +
    NAMES.map(n => '<figure><div class="im"><video muted loop playsinline preload="none"></video></div><figcaption><b>' + n[1] + '</b><em></em></figcaption></figure>').join('') + '</div>';
  const cv = $$('video', box), ems = $$('em', box);
  function cmp(i) { const c = FP.cmp[i]; $$('.tab', tabs).forEach((t, j) => t.setAttribute('aria-selected', j === i)); $('.ins', box).textContent = '“' + c.ins + '”';
    ['source', 'ours', 'bernini', 'joyai', 'sama'].forEach((m, j) => setVideo(cv[j], 'media/cmp/' + c.key + '_' + m + '.mp4')); ems.forEach((e, j) => { e.textContent = c.fail[j]; }); cv.forEach(v => { try { v.currentTime = 0; } catch (e) {} }); }
  $$('.tab', tabs).forEach((t, i) => t.addEventListener('click', () => cmp(i))); cmp(0);
  /* one video, many edits */
  const st = $('#showtabs'), ul = $('#edits'), vs = $('.msrc video'), vo = $('.mout video'), SN = { giraffe: 'Giraffes', kitten: 'Kitten', tulips: 'Tulip field' };
  let si = 0, ei = 0, auto = true, timer = null;
  st.innerHTML = FP.shows.map((s, i) => '<button class="tab" role="tab" type="button">' + SN[s.key] + '</button>').join('');
  function edit(j) { ei = j; const s = FP.shows[si]; $$('button', ul).forEach((b, k) => b.setAttribute('aria-current', k === j)); setVideo(vo, 'media/show/' + s.key + '__' + s.edits[j][0] + '.mp4');
    vo.addEventListener('loadeddata', () => { try { vs.currentTime = 0; vo.currentTime = 0; } catch (e) {} }, { once: true }); }      // keep the source and the result on the same clock
  function show(i) { si = i; const s = FP.shows[i]; $$('.tab', st).forEach((t, j) => t.setAttribute('aria-selected', j === i)); setVideo(vs, 'media/show/' + s.key + '.mp4');
    ul.innerHTML = s.edits.map(e => '<li><button type="button"><span class="dm">' + e[2] + '</span><span>“' + e[1] + '”</span></button></li>').join('');
    $$('button', ul).forEach((b, j) => b.addEventListener('click', () => { auto = false; edit(j); })); edit(0); }
  $$('.tab', st).forEach((t, i) => t.addEventListener('click', () => { auto = false; show(i); })); show(1);
  if (!REDUCED) timer = setInterval(() => { if (auto && vo._vis && !document.hidden) edit((ei + 1) % FP.shows[si].edits.length); }, 4200);
  $('.manybox').addEventListener('pointerenter', () => { auto = false; });
})();

/* ------------------------------------------------------------------ gallery: only the open tab has video elements; sources load on demand */
(function gallery() {
  const G = FP.gallery, tabs = $('#gtabs'), grid = $('#ggrid'); if (!grid) return;
  const P = 'media/gallery/';
  const BM_BG = '<svg class="bm-bg" viewBox="0 0 206 43" preserveAspectRatio="none" aria-hidden="true">' +
    '<path class="bm-card" vector-effect="non-scaling-stroke" d="M7,1 H204.5 L191.5,21.5 L204.5,42 H7 A6,6 0 0 1 1,36 V7 A6,6 0 0 1 7,1 Z"/>' +
    '<path class="bm-band" d="M7,1.5 H8.2 V41.5 H7 A5.5,5.5 0 0 1 1.5,36 V7 A5.5,5.5 0 0 1 7,1.5 Z"/>' +
    '<line class="bm-stitch" vector-effect="non-scaling-stroke" x1="11.2" y1="5" x2="11.2" y2="38"/></svg>';
  const bmPin = i => '<svg class="bm-pin" viewBox="0 0 36 38" aria-hidden="true">' +
    '<defs><linearGradient id="pgc' + i + '" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#FF7D6E"/><stop offset=".45" stop-color="#E04332"/><stop offset="1" stop-color="#962014"/></linearGradient>' +
    '<linearGradient id="pgw' + i + '" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#F25B4A"/><stop offset=".55" stop-color="#C83222"/><stop offset="1" stop-color="#7D1B11"/></linearGradient>' +
    '<radialGradient id="pgs' + i + '" cx=".35" cy=".32" r=".68"><stop offset="0" stop-color="#F6E2A8"/><stop offset=".55" stop-color="#C9A24D"/><stop offset="1" stop-color="#8C6A23"/></radialGradient></defs>' +
    '<g class="bm-eyelet">' +
    '<circle cx="20.5" cy="28" r="3.8" fill="rgba(16,23,19,.10)"/>' +
    '<circle cx="20" cy="27.5" r="3.4" fill="url(#pgs' + i + ')" stroke="#7D5E1E" stroke-width=".65"/>' +
    '<circle cx="19" cy="26.5" r="1.15" fill="rgba(255,255,255,.65)"/>' +
    '</g>' +
    '<g class="bm-tack">' +
    '<ellipse cx="24.2" cy="29.4" rx="5.8" ry="2.0" transform="rotate(14 24.2 29.4)" fill="rgba(16,23,19,.20)"/>' +
    '<circle cx="20" cy="28" r="1.65" fill="rgba(16,23,19,.42)"/>' +
    '<polygon points="15.2,18.2 17.5,16.9 20.0,28.0" fill="#68746E"/>' +
    '<polygon points="15.2,18.2 16.4,17.5 20.0,28.0" fill="#E2E8E4"/>' +
    '<ellipse cx="15.5" cy="16.8" rx="5.7" ry="3.2" transform="rotate(-28 15.5 16.8)" fill="#8B1E14"/>' +
    '<ellipse cx="15.2" cy="16.3" rx="5.7" ry="3.2" transform="rotate(-28 15.2 16.3)" fill="url(#pgw' + i + ')"/>' +
    '<path d="M9.5,10.6 L13.1,17.6 C14.5,18.5 17.0,17.2 17.4,15.4 L14.1,8.2 Z" fill="url(#pgw' + i + ')"/>' +
    '<ellipse cx="11.5" cy="9.2" rx="6.4" ry="3.7" transform="rotate(-28 11.5 9.2)" fill="url(#pgc' + i + ')" stroke="#8B1E14" stroke-width=".55"/>' +
    '<ellipse cx="9.8" cy="8.1" rx="3.0" ry="1.3" transform="rotate(-28 9.8 8.1)" fill="rgba(255,255,255,.54)"/>' +
    '</g></svg>';
  tabs.innerHTML = G.map((t, i) => '<button class="tab" role="tab" type="button" aria-selected="' + (i === 0) + '">' +
    BM_BG + bmPin(i) + '<span class="bm-lbl">' + t.name + '</span><span class="bm-idx">0' + (i + 1) + '</span></button>').join('');
  let open = -1;
  /* Each source clip has the same frame count and frame rate as its result, so the two share one clock:
     whichever is hidden is paused, and the one that comes back starts from the other's position. */
  const at = (v, t) => { try { v.currentTime = Math.max(0, Math.min((v.duration || t + 1) - .02, t)); } catch (e) {} };
  const run = v => { const p = v.play(); if (p) p.catch(() => {}); };
  function peek(card, on) {
    if (card._peek === on) return; card._peek = on; card.classList.toggle('peek', on);
    const r = $('video.r', card); let s = $('video.s', card);
    $('.who', card).textContent = on ? 'Source' : 'FreePair';
    if (on) {
      if (!s) { s = document.createElement('video'); s.className = 's'; s.muted = true; s.loop = true; s.playsInline = true; s.preload = 'auto'; s.src = P + card.dataset.src + '.mp4'; $('.gv', card).insertBefore(s, $('.who', card)); }
      r.pause(); r._want = false;
      const go = () => { if (!card._peek) return; at(s, r.currentTime); run(s); };
      s.readyState >= 1 ? go() : s.addEventListener('loadedmetadata', go, { once: true });
    } else {
      if (s) { s.pause(); if (s.readyState >= 1) at(r, s.currentTime); }
      r._want = true; if (r._vis) run(r);
    }
  }
  function show(i, fromClick) {
    if (i === open) return; open = i;
    $$('video', grid).forEach(freeVideo);
    $$('.tab', tabs).forEach((t, k) => t.setAttribute('aria-selected', k === i));
    grid.innerHTML = G[i].items.map(it => '<figure class="gcard" data-src="' + it[1] + '"><button type="button" class="gv" style="background-image:url(' + P + it[0] + '.jpg)" aria-label="' + it[2].replace(/"/g, '&quot;') + '. Press to switch between the result and the source video.">' +
      '<video class="r" muted loop playsinline preload="none" poster="' + P + it[0] + '.jpg"></video><span class="who">FreePair</span>' +
      '<span class="inset"><img src="' + P + it[1] + '.jpg" alt="" loading="lazy"><span>Source</span></span></button><figcaption>“' + it[2] + '”</figcaption></figure>').join('');
    $$('.gcard', grid).forEach((card, k) => {
      setVideo($('video.r', card), P + G[i].items[k][0] + '.mp4');
      const b = $('.gv', card);
      b.addEventListener('pointerenter', e => { if (e.pointerType === 'mouse') peek(card, true); });
      b.addEventListener('pointerleave', e => { if (e.pointerType === 'mouse') peek(card, false); });
      b.addEventListener('click', e => { if (e.detail === 0 || matchMedia('(hover: none)').matches) peek(card, !card._peek); });      // keyboard and touch toggle
      b.addEventListener('blur', () => peek(card, false));
    });
    if (fromClick) {
      const sec = $('#gallery'), r = sec && sec.getBoundingClientRect();
      if (r && r.top < 64) scrollTo({ top: scrollY + r.top - 72, behavior: REDUCED ? 'auto' : 'smooth' });
    }
  }
  $$('.tab', tabs).forEach((t, i) => t.addEventListener('click', () => show(i, true)));
  // build the first tab only when the section comes near the viewport
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); show(0); } }, { rootMargin: '600px 0px' }); io.observe(grid);
})();

/* ------------------------------------------------------------------ nothing plays in a hidden tab */
document.addEventListener('visibilitychange', () => { $$('video').forEach(v => { if (!v._obs) return; if (document.hidden) v.pause(); else if (v._vis && v._want !== false) { const p = v.play(); if (p) p.catch(() => {}); } }); });

/* ------------------------------------------------------------------ overview film: 720p on small screens and slow connections */
(function film() { const v = $('#film'), c = navigator.connection; if (v && ((c && (c.saveData || (c.downlink && c.downlink < 4))) || innerWidth < 900)) v.src = 'media/film/freepair_demo_720p.mp4'; })();

/* ------------------------------------------------------------------ citation */
(function cite() { const b = $('#copy'); if (!b) return; b.addEventListener('click', () => { const t = $('#bibtex').textContent; (navigator.clipboard ? navigator.clipboard.writeText(t) : Promise.reject()).then(() => { b.textContent = 'Copied'; setTimeout(() => { b.textContent = 'Copy'; }, 1600); }).catch(() => { const r = document.createRange(); r.selectNodeContents($('#bibtex')); const s = getSelection(); s.removeAllRanges(); s.addRange(r); }); }); })();
})();
