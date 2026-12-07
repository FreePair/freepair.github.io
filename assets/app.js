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
  const letter = document.createElement('canvas'), lx = letter.getContext('2d'), reveal = document.createElement('canvas'), rx = reveal.getContext('2d');
  /* render at the size the wall is shown (never above 1920 wide); all drawing stays in 1920 x 1040 units */
  function fit() {
    const pw = Math.min(W, Math.round((box.clientWidth || W) * Math.min(devicePixelRatio || 1, 1.5))), sc = pw / W, ph = Math.round(H * sc);
    if (cv.width === pw && letter.width === pw && reveal.width === pw) return;
    [cv, letter, reveal].forEach(c => { c.width = pw; c.height = ph; });
    [ctx, lx, rx].forEach(c => c.setTransform(sc, 0, 0, sc, 0, 0)); dirty = true;
  }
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
    lx.globalCompositeOperation = 'destination-in'; lx.globalAlpha = 1; lx.drawImage(mask, 0, 0, W, H);
    if (t < END) {
      rx.clearRect(0, 0, W, H); rx.fillStyle = '#fff';
      for (const [q, ts] of lit) { const a = ss((t - ts) / (.3 * K)); if (a > 0) { rx.globalAlpha = a; rx.fillRect(q.x, q.y, PW, PH); } }
      rx.globalAlpha = 1; lx.drawImage(reveal, 0, 0, W, H);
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
  const setHover = h => { if (h !== hover) { hover = h; dirty = true; } };
  cv.addEventListener('pointermove', e => { setHover(pick(e)); cv.style.cursor = hover ? 'pointer' : 'default'; });
  cv.addEventListener('pointerdown', e => { setHover(pick(e)); });
  cv.addEventListener('pointerleave', () => { setHover(null); });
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
  let t0 = null, running = true, dirty = true, vframe = -1, lastDraw = -1e9, glowOp = '';
  /* the wall clip is 8 fps: outside of tweens, only redraw when it shows a new frame */
  const VFPS = 8, vf = () => vid.readyState >= 2 ? Math.floor(vid.currentTime * VFPS) : -1;
  function moving(t) {
    if (t < END + .7 * K) return true;                                    // lighting the word, then the other pairs fading in
    if (amb && !hover) { const u = t - amb.t; if (u < .75 || (u > 2.35 && u < 3.25)) return true; }   // a highlighted pair fading in or out
    return false;
  }
  addEventListener('resize', fit); fit();
  new IntersectionObserver(es => { running = es[0].isIntersecting; if (running) { if (!REDUCED) { const pr = vid.play(); if (pr) pr.catch(() => {}); } requestAnimationFrame(frame); } else { vid.pause(); card(null); } }, { threshold: 0.02 }).observe(box);
  document.addEventListener('visibilitychange', () => { if (!document.hidden && running) requestAnimationFrame(frame); });
  function frame(now) {
    if (!ready || ready < 2) return;
    if (t0 == null) t0 = now;
    const t = QT != null ? parseFloat(QT) : REDUCED ? END + 60 : (now - t0) / 1000;
    const f = vf(), newFrame = f !== vframe;
    const mv = moving(t), gap = now - lastDraw;
    if (!(dirty || newFrame || (mv && (t < END + .7 * K || gap > 30)) || gap > 250)) { if (running && !document.hidden && QT == null && !REDUCED) requestAnimationFrame(frame); return; }
    if (newFrame || t < END || dirty || lastLetter < 0) { renderLetter(t); lastLetter = now; }
    vframe = f; dirty = false; lastDraw = now;
    ctx.globalCompositeOperation = 'source-over'; ctx.globalAlpha = 1; ctx.clearRect(0, 0, W, H);
    const ia = ss((t - .3 * K) / (.6 * K));
    if (ia > 0) {      // the mark: one real pair, source behind and target in front
      const m = G.mark; ctx.save(); ctx.beginPath();
      for (const r of G.markRects) { if (ctx.roundRect) ctx.roundRect(r[0] - 1, r[1] - 1, r[2] + 2, r[3] + 2, G.markR); else ctx.rect(r[0], r[1], r[2], r[3]); }
      ctx.clip(); ctx.globalAlpha = ia; ctx.drawImage(src(), m[0], m[1], m[2], m[3], m[0], m[1], m[2], m[3]); ctx.restore(); ctx.globalAlpha = 1;
    }
    ctx.drawImage(letter, 0, 0, W, H);
    let done = 0; for (const p of inl) done += ss((t - p.t - .4 * K) / (.3 * K));
    const go = (.62 * done / inl.length).toFixed(3); if (go !== glowOp) { glow.style.opacity = go; glowOp = go; }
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
  function start() { fit(); dirty = true; requestAnimationFrame(frame); if (REDUCED) cv.addEventListener('pointermove', () => requestAnimationFrame(frame)); }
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

/* ------------------------------------------------------------------ FreePair-Bench: wordmark -> logo -> 362 dots -> 49-tile jigsaw mosaic; cases pop out of tiles */
(function bench() {
  const B = FP.bench, root = $('#mz'), inner = $('#mzin'), cv = $('#mzc'), card = $('#case'); if (!root) return;
  const D = B.dims, G = B.grid, lo = 17, hi = 45, W = 1000, LW = 138, PAD = 2, TOP = 52, KL = 30, KD = 10.5;
  const HUE = ['#3B6FF5', '#8A5CF6', '#E5484D', '#F29A0E', '#13A862', '#0B9FBF', '#E0459B'];
  const H = 560, CW = W / 7, CH = H / 7;
  const NARROW = matchMedia('(max-width:980px)');
  const f = p => p[0].toFixed(1) + ' ' + p[1].toFixed(1);
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const mixW = (h, m) => 'rgb(' + rgb(h).map(x => Math.round(255 + (x - 255) * m)) + ')';

  /* ---- geometry: an even 7 x 7 board; colour depth carries the count */
  const T = [];
  G.forEach((row, r) => row.forEach((v, k) => { const m = .26 + .74 * Math.pow((v - lo) / (hi - lo), .9), x = k * CW, y = r * CH;
    T.push({ r, k, v, x0: x, x1: x + CW, y0: y, y1: y + CH, cx: x + CW / 2, cy: y + CH / 2, m, fill: mixW(HUE[r], m), ink: m > .56 && r !== 3 ? '#fff' : '#101713' }); }));
  const tile = (r, k) => T[r * 7 + k];
  /* jigsaw knobs: one on every vertical seam, and one per upper tile on each horizontal seam, where it overlaps a lower tile most */
  const vK = {}, hK = [[], [], [], [], [], []];
  for (let r = 0; r < 7; r++) for (let k = 0; k < 6; k++) { const t = tile(r, k); vK[r + ',' + k] = { p: t.cy, d: (r + k) % 2 ? 1 : -1 }; }
  for (let r = 0; r < 6; r++) for (let k = 0; k < 7; k++) {
    const up = tile(r, k); let best = null;
    for (let j = 0; j < 7; j++) { const dn = tile(r + 1, j), a = Math.max(up.x0, dn.x0), b = Math.min(up.x1, dn.x1); if (b - a > (best ? best.b - best.a : 0)) best = { a, b }; }
    if (best && best.b - best.a >= KL + 16) hK[r].push({ p: (best.a + best.b) / 2, d: (r + k) % 2 ? -1 : 1 });
  }
  const KN = [[.148, 0, .284, -.06, .232, .25], [.170, .58, .141, 1, .5, 1], [.859, 1, .830, .58, .768, .25], [.716, -.06, .852, 0, 1, 0]];
  function run(horiz, fx, a, b, ks, rev) {
    const P = (s, v) => horiz ? [s, fx + v] : [fx + v, s], segs = []; let cur = a;
    ks.filter(q => q.p - KL / 2 > a && q.p + KL / 2 < b).sort((m, n) => m.p - n.p).forEach(q => {
      const s0 = q.p - KL / 2; segs.push([P(cur, 0), P(s0, 0)]); let prev = P(s0, 0);
      KN.forEach(c => { const p3 = P(s0 + c[4] * KL, c[5] * KD * q.d); segs.push([prev, P(s0 + c[0] * KL, c[1] * KD * q.d), P(s0 + c[2] * KL, c[3] * KD * q.d), p3]); prev = p3; });
      cur = q.p + KL / 2;
    });
    segs.push([P(cur, 0), P(b, 0)]);
    if (rev) { segs.reverse(); segs.forEach(s => s.reverse()); }
    return segs.map(s => s.length === 2 ? 'L' + f(s[1]) : 'C' + f(s[1]) + ' ' + f(s[2]) + ' ' + f(s[3])).join('');
  }
  T.forEach(t => {
    const top = t.r ? hK[t.r - 1] : [], bot = t.r < 6 ? hK[t.r] : [], rk = t.k < 6 ? [vK[t.r + ',' + t.k]] : [], lk = t.k ? [vK[t.r + ',' + (t.k - 1)]] : [];
    t.d = 'M' + f([t.x0, t.y0]) + run(1, t.y0, t.x0, t.x1, top) + run(0, t.x1, t.y0, t.y1, rk) + run(1, t.y1, t.x0, t.x1, bot, 1) + run(0, t.x0, t.y0, t.y1, lk, 1) + 'Z';
    t.delay = Math.hypot((t.cx - W / 2) / W, (t.cy - H / 2) / H) / Math.hypot(.5, .5) * .5;
  });
  const label = t => '<text class="n" x="' + t.cx.toFixed(1) + '" y="' + (t.cy + 1).toFixed(1) + '" text-anchor="middle" dominant-baseline="central" fill="' + t.ink + '">' + t.v + '</text>';

  /* ---- build the SVG */
  let s = '<svg class="mzsvg" viewBox="' + (-LW) + ' ' + (-TOP) + ' ' + (W + LW + PAD) + ' ' + (H + TOP + PAD) + '" role="group" aria-label="FreePair-Bench cases for each changed and kept dimension">' +
    '<defs><clipPath id="mzclip"><rect width="' + W + '" height="' + H + '" rx="14"/></clipPath>' +
    '<filter id="mzlf" x="-40%" y="-40%" width="180%" height="190%" color-interpolation-filters="sRGB"><feDropShadow dx="0" dy="9" stdDeviation="9" flood-color="#0B110E" flood-opacity=".34"/></filter></defs>';
  for (let r = 0; r < 7; r++) { const a = tile(r, 0);
    s += '<rect class="mz-rb" data-r="' + r + '" x="-12" y="' + (a.y0 + 3).toFixed(1) + '" width="5" height="' + (a.y1 - a.y0 - 6).toFixed(1) + '" rx="2.5" fill="' + HUE[r] + '"/>' +
      '<text class="mz-rl" data-r="' + r + '" x="-24" y="' + a.cy.toFixed(1) + '" text-anchor="end" dominant-baseline="central">' + D[r] + '</text>'; }
  s += '<text class="mz-ax" x="0" y="' + (-TOP + 12) + '" dominant-baseline="central">Columns: what must be <tspan>kept</tspan></text>';
  for (let k = 0; k < 7; k++) s += '<text class="mz-cl" data-k="' + k + '" x="' + (k * CW + CW / 2).toFixed(1) + '" y="-14" text-anchor="middle">' + D[k] + '</text>';
  s += '<g clip-path="url(#mzclip)">';
  T.forEach((t, i) => { s += '<g class="mz-t" tabindex="0" role="button" data-i="' + i + '" style="--d:' + t.delay.toFixed(3) + 's" aria-label="Change ' + D[t.r] + ', keep ' + D[t.k] + ': ' + t.v + ' cases"><path d="' + t.d + '" fill="' + t.fill + '"/>' + label(t) + '</g>'; });
  s += '</g><rect class="mz-frame" width="' + W + '" height="' + H + '" rx="14"/><g class="mz-lift" id="mzlift"></g></svg>';
  inner.insertAdjacentHTML('beforeend', s);
  const svg = $('.mzsvg', inner), tiles = $$('.mz-t', svg), lift = $('#mzlift'), vid = $('video', card);
  const scale = () => svg.getBoundingClientRect().width / (W + LW + PAD);

  /* ---- selecting a tile: lift it, keep its row and its kept dimension bright, open the case */
  let cur = -1, open = false, ready = false, touring = true, tourT = 0, closeT = 0;
  function fill(t) {
    const c = B.cells[t.r * 7 + t.k]; card.style.setProperty('--hue', HUE[t.r]);
    $('.ch', card).textContent = 'Change ' + D[t.r]; $('.kp', card).textContent = 'Keep ' + D[t.k]; $('.n', card).textContent = '1 of ' + t.v + ' cases';
    if (!c) return; $('.q', card).textContent = '“' + c.ins + '”'; $('.c1', card).textContent = c.change; $('.c2', card).textContent = c.keep;
    setVideo(vid, 'media/bench/' + c.id + '.mp4', 'media/bench/' + c.id + '.jpg');
  }
  function place(t, grow) {
    if (NARROW.matches) return;
    const k = scale(), tx = (t.x0 + LW) * k, ty = (t.y0 + TOP) * k, tw = (t.x1 - t.x0) * k, th = (t.y1 - t.y0) * k;
    const cw = card.offsetWidth, ch = card.offsetHeight, bl = LW * k + 8, br = (LW + W) * k - cw - 8, bt = TOP * k + 6, bb = (TOP + H) * k - ch - 6;
    const left = Math.min(Math.max(t.cx <= W / 2 ? tx + tw + 16 : tx - cw - 16, bl), br), top = Math.min(Math.max(ty + th / 2 - ch / 2, bt), bb);
    card.classList.toggle('mv', open && !grow); card.style.left = left + 'px'; card.style.top = top + 'px';
    if (grow) {
      card.classList.add('on');
      if (!REDUCED) card.animate([{ transform: 'translate(' + (tx - left) + 'px,' + (ty - top) + 'px) scale(' + tw / cw + ',' + th / ch + ')', opacity: .35 }, { transform: 'none', opacity: 1 }], { duration: 520, easing: 'cubic-bezier(.2,.95,.25,1)' });
    }
    open = true;
  }
  function shut() {
    if (!open || NARROW.matches) return; open = false;
    const t = T[cur], k = scale(), left = parseFloat(card.style.left), top = parseFloat(card.style.top);
    const done = () => { if (!open) card.classList.remove('on'); };
    if (REDUCED || !t) return done();
    card.animate([{ transform: 'none', opacity: 1 }, { transform: 'translate(' + ((t.x0 + LW) * k - left) + 'px,' + ((t.y0 + TOP) * k - top) + 'px) scale(' + (t.x1 - t.x0) * k / card.offsetWidth + ',' + (t.y1 - t.y0) * k / card.offsetHeight + ')', opacity: 0 }], { duration: 340, easing: 'cubic-bezier(.5,0,.75,0)' }).onfinish = done;
    cur = -1; root.classList.remove('sel'); lift.innerHTML = ''; $$('.mz-rl,.mz-cl', svg).forEach(e => e.classList.remove('on')); $$('.mz-rb', svg).forEach(e => e.classList.remove('on'));
  }
  function sel(i) {
    if (!ready) return; clearTimeout(closeT);
    const t = T[i], wasOpen = open; if (i === cur && open) return; cur = i;
    root.classList.add('sel');
    tiles.forEach((e, j) => e.classList.toggle('hot', T[j].r === t.r || T[j].k === t.k));
    $$('.mz-rl', svg).forEach(e => e.classList.toggle('on', +e.dataset.r === t.r)); $$('.mz-cl', svg).forEach(e => e.classList.toggle('on', +e.dataset.k === t.k)); $$('.mz-rb', svg).forEach(e => e.classList.toggle('on', +e.dataset.r === t.r));
    lift.innerHTML = '<g filter="url(#mzlf)" transform="translate(' + t.cx.toFixed(1) + ' ' + (t.cy - 3).toFixed(1) + ') scale(1.08) translate(' + (-t.cx).toFixed(1) + ' ' + (-t.cy).toFixed(1) + ')"><path d="' + t.d + '" fill="' + t.fill + '"/>' + label(t) + '</g>';
    fill(t); place(t, !wasOpen);
  }
  const stopTour = () => { if (touring) { touring = false; clearTimeout(tourT); } };
  tiles.forEach((e, i) => {
    e.addEventListener('pointerenter', ev => { if (ev.pointerType !== 'touch') { stopTour(); sel(i); } });
    e.addEventListener('click', () => { stopTour(); sel(i); });
    e.addEventListener('focus', () => { stopTour(); sel(i); });
    e.addEventListener('keydown', ev => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); stopTour(); sel(i); } });
  });
  svg.addEventListener('pointerleave', ev => { if (ev.pointerType === 'touch' || touring) return; closeT = setTimeout(shut, 260); });
  addEventListener('resize', () => { if (open && cur >= 0) place(T[cur], false); });
  const TOUR = [[2, 4], [4, 3], [5, 4], [0, 2], [6, 0]];
  function tour(j) { if (!touring) return; sel(TOUR[j % TOUR.length][0] * 7 + TOUR[j % TOUR.length][1]); tourT = setTimeout(() => tour(j + 1), 3800); }
  function live() { ready = true; root.classList.add('live'); if (NARROW.matches) { touring = false; sel(2 * 7 + 4); } else tour(0); }

  /* ---- the opening: FreePair-Bench -> the FreePair mark -> one dot per case -> tiles */
  if (REDUCED) { root.classList.add('in'); cv.remove(); live(); return; }
  const ctx = cv.getContext('2d'), WORD = 'FreePair-Bench', SUB = '362 cases · 7 changed × 7 kept dimensions';
  const GS = [[0, [63, 123, 255]], [.48, [154, 102, 255]], [1, [255, 138, 58]]];
  const ease = { o3: x => 1 - Math.pow(1 - x, 3), i2: x => x * x, io: x => x < .5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2, back: x => 1 + 2.4 * Math.pow(x - 1, 3) + 1.4 * Math.pow(x - 1, 2) };
  const cl = x => Math.min(1, Math.max(0, x)), lerp = (a, b, x) => a + (b - a) * x;
  const C0 = [W / 2, H / 2 - 14], LK = 1.55, LOGO = [[-37, -6, 49, 32, [63, 123, 255]], [-12, -26, 49, 32, [255, 155, 58]]];   // the mark, centred
  /* one dot per case, landing on a small grid inside its tile */
  const dots = [];
  T.forEach((t, ti) => {
    const w = t.x1 - t.x0 - 18, h = t.y1 - t.y0 - 18, n = t.v, cols = Math.max(1, Math.round(Math.sqrt(n * w / h))), rows = Math.ceil(n / cols);
    for (let i = 0; i < n; i++) {
      const c = i % cols, r = Math.floor(i / cols), L = LOGO[t.cx < W / 2 ? 0 : 1];
      const sx = C0[0] + (L[0] + Math.random() * L[2]) * LK, sy = C0[1] + (L[1] + Math.random() * L[3]) * LK;
      const tx = t.x0 + 9 + (c + .5) * w / cols, ty = t.y0 + 9 + (r + .5) * h / rows, dx = tx - sx, dy = ty - sy, sw = .32 + Math.random() * .1, far = Math.hypot(dx / W, dy / H) / .72;
      dots.push({ ti, sx, sy, tx, ty, qx: (sx + tx) / 2 - dy * sw, qy: (sy + ty) / 2 + dx * sw, a: 2.45 + far * .3 + Math.random() * .08, dur: .62 + far * .18 + Math.random() * .08, c0: L[4], c1: rgb(HUE[t.r]) });
    }
  });
  let t0 = 0, k = 1, letters = null; const REV = 3.72;
  function size() {
    k = scale(); const dpr = Math.min(2, devicePixelRatio || 1);
    cv.style.left = LW * k + 'px'; cv.style.top = TOP * k + 'px'; cv.style.width = W * k + 'px'; cv.style.height = H * k + 'px';
    cv.width = Math.round(W * k * dpr); cv.height = Math.round(H * k * dpr); ctx.setTransform(k * dpr, 0, 0, k * dpr, 0, 0);
  }
  function rr(x, y, w, h, r) { ctx.beginPath(); ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath(); }
  function frame(now) {
    const t = (now - t0) / 1000; ctx.clearRect(0, 0, W, H);
    /* 1 · the wordmark wipes in, holds, then every letter is pulled into the centre */
    if (t < 2.05) {
      ctx.font = '700 92px Poppins, sans-serif'; ctx.textBaseline = 'middle';
      if (!letters) { const tw = ctx.measureText(WORD).width, x0 = W / 2 - tw / 2; letters = { x0, tw, ch: WORD.split('').map((c, i) => ({ c, x: x0 + ctx.measureText(WORD.slice(0, i)).width, w: ctx.measureText(c).width })) }; }
      const wipe = ease.o3(cl(t / .8)), gc = x => { const u = cl((x - letters.x0) / letters.tw); for (let i = 1; i < GS.length; i++) if (u <= GS[i][0]) { const a = GS[i - 1], b = GS[i], q = (u - a[0]) / (b[0] - a[0]); return 'rgb(' + a[1].map((v, j) => Math.round(lerp(v, b[1][j], q))) + ')'; } };
      ctx.save(); ctx.beginPath(); ctx.rect(0, 0, letters.x0 + (letters.tw + 40) * wipe, H); ctx.clip();
      letters.ch.forEach((L, i) => { const q = ease.i2(cl((t - 1.45 - i * .016) / .42)), cx = L.x + L.w / 2, g = ctx.createLinearGradient(-L.w / 2, 0, L.w / 2, 0);
        g.addColorStop(0, gc(L.x)); g.addColorStop(1, gc(L.x + L.w));
        ctx.save(); ctx.globalAlpha = 1 - q; ctx.translate(lerp(cx, C0[0], q), C0[1]); ctx.scale(1 - .92 * q, 1 - .55 * q); ctx.fillStyle = g; ctx.fillText(L.c, -L.w / 2, 0); ctx.restore(); });
      ctx.restore();
      const sa = cl((t - .35) / .4) * (1 - cl((t - 1.3) / .25));
      if (sa > 0) { ctx.globalAlpha = sa; ctx.font = '600 18px Inter, sans-serif'; ctx.fillStyle = '#727D75'; ctx.textAlign = 'center'; ctx.fillText(SUB, W / 2, C0[1] + 70); ctx.textAlign = 'start'; ctx.globalAlpha = 1; }
    }
    /* 2 · the FreePair mark pops out of the collapse, squeezes, and bursts */
    if (t > 1.78 && t < 2.75) {
      const p = ease.back(cl((t - 1.78) / .38)), sq = 1 - .14 * Math.sin(Math.PI * cl((t - 2.2) / .25)), a = 1 - cl((t - 2.47) / .14), sc = LK * p * sq;
      ctx.save(); ctx.globalAlpha = a; ctx.translate(C0[0], C0[1]); ctx.scale(sc, sc);
      LOGO.forEach((L, i) => { rr(L[0], L[1], L[2], L[3], 8); ctx.fillStyle = 'rgb(' + L[4] + ')'; ctx.fill(); if (i) { ctx.lineWidth = 3; ctx.strokeStyle = 'rgba(0,0,0,.22)'; ctx.stroke(); } });
      ctx.restore();
    }
    /* 3 · one dot per case swirls out to its tile; 4 · each tile grows out of its dots */
    if (t > 2.4) {
      for (const d of dots) {
        const q = cl((t - d.a) / d.dur); if (q <= 0) continue;
        const e = ease.io(q), u = 1 - e, x = u * u * d.sx + 2 * u * e * d.qx + e * e * d.tx, y = u * u * d.sy + 2 * u * e * d.qy + e * e * d.ty;
        const tl = T[d.ti], g = cl((t - REV - tl.delay) / .3); if (g >= 1) continue;
        const px = lerp(x, tl.cx, ease.i2(g) * .6), py = lerp(y, tl.cy, ease.i2(g) * .6), cc = d.c0.map((v, j) => Math.round(lerp(v, d.c1[j], cl(q * 1.4))));
        ctx.globalAlpha = 1 - g; ctx.fillStyle = 'rgb(' + cc + ')'; ctx.beginPath(); ctx.arc(px, py, 3.3 + 1.2 * Math.sin(Math.PI * q), 0, 6.283); ctx.fill();
      }
      ctx.globalAlpha = 1;
    }
    if (t >= REV && !root.classList.contains('in')) root.classList.add('in');
    if (t < REV + 1.05) requestAnimationFrame(frame); else { cv.remove(); live(); }
  }
  function go() { size(); t0 = performance.now(); requestAnimationFrame(frame); }
  const io = new IntersectionObserver(es => { if (es[0].isIntersecting) { io.disconnect(); (document.fonts ? document.fonts.load('700 92px Poppins') : Promise.resolve()).then(go, go); } }, { threshold: .2, rootMargin: '0px 0px -30% 0px' });
  io.observe(inner);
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
