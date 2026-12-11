/* GymFlow — block-figure animation engine.
   Each exercise animation is two poses (A ⇄ B) interpolated with easing.
   Side view: one near-side arm/leg (+ optional far-side limbs, drawn faded).
   Front view: mirrored left/right limbs. Angles in degrees, SVG convention
   (0 = right, 90 = down, -90 = up). */

const SEG = { torso: 44, neck: 5, head: 8.5, ua: 24, fa: 22, th: 30, sh: 30 };
const C = { ink: '#1E1E22', limb: '#2B2B31', far: '#C9C3BC', hl: '#F05A28', eq: '#8E8880', eqLight: '#DDD7D0', plate: '#F05A28' };

const rad = d => d * Math.PI / 180;
const pt = (p, a, l) => ({ x: p.x + Math.cos(rad(a)) * l, y: p.y + Math.sin(rad(a)) * l });
const ease = t => (1 - Math.cos(Math.PI * t)) / 2;

function lerpPose(A, B, t) {
  const o = {};
  for (const k in A) o[k] = typeof A[k] === 'number' && typeof B[k] === 'number' ? A[k] + (B[k] - A[k]) * t : A[k];
  return o;
}

/* Forward kinematics → joint positions */
function solve(p) {
  const j = {};
  const hip = { x: p.hx, y: p.hy };
  if (p.view === 'front') {
    const sc = { x: hip.x, y: hip.y - SEG.torso };
    j.hip = hip; j.sc = sc;
    j.head = { x: sc.x, y: sc.y - SEG.neck - SEG.head };
    const side = (s) => {
      const sh = { x: sc.x + s * 14, y: sc.y };
      const hp = { x: hip.x + s * 7, y: hip.y };
      const m = a => (s > 0 ? a : 180 - a);
      const el = pt(sh, m(p.ua), SEG.ua * (p.ual ?? 1));
      const ha = pt(el, m(p.fa), SEG.fa * (p.fal ?? 1));
      const kn = pt(hp, m(p.th), SEG.th * (p.thl ?? 1));
      const ft = pt(kn, m(p.sh), SEG.sh * (p.shl ?? 1));
      return { sh, el, ha, hp, kn, ft };
    };
    j.R = side(1); j.L = side(-1);
  } else {
    const s = pt(hip, p.torso, SEG.torso);
    j.hip = hip; j.sh = s;
    j.head = pt(s, p.torso, SEG.neck + SEG.head);
    j.el = pt(s, p.ua, SEG.ua); j.ha = pt(j.el, p.fa, SEG.fa);
    j.kn = pt(hip, p.th, SEG.th); j.ft = pt(j.kn, p.sh, SEG.sh);
    j.el2 = pt(s, p.ua2 ?? p.ua, SEG.ua); j.ha2 = pt(j.el2, p.fa2 ?? p.fa, SEG.fa);
    j.kn2 = pt(hip, p.th2 ?? p.th, SEG.th); j.ft2 = pt(j.kn2, p.sh2 ?? p.sh, SEG.sh);
  }
  // Anchor: keep a joint pinned (feet on floor, hands on bar)
  if (p.anchor) {
    const ref = p.view === 'front' ? j.R[p.anchor] : j[p.anchor];
    const dx = p.ax != null ? p.ax - ref.x : 0, dy = p.ay != null ? p.ay - ref.y : 0;
    shift(j, dx, dy);
  }
  return j;
}
function shift(o, dx, dy) {
  for (const k in o) {
    const v = o[k];
    if (v && typeof v.x === 'number') { v.x += dx; v.y += dy; }
    else if (v && typeof v === 'object') shift(v, dx, dy);
  }
}

/* SVG primitives */
const ln = (a, b, w, c, op = 1) => `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" stroke="${c}" stroke-width="${w}" stroke-linecap="round" opacity="${op}"/>`;
const circ = (p, r, c, extra = '') => `<circle cx="${p.x.toFixed(1)}" cy="${p.y.toFixed(1)}" r="${r}" fill="${c}" ${extra}/>`;
const rect = (x, y, w, h, c, r = 3) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${r}" fill="${c}"/>`;
const plate = (p, r = 12) => circ(p, r, C.plate) + circ(p, r * 0.32, '#fff');
const dumbbell = p => `<rect x="${(p.x - 8).toFixed(1)}" y="${(p.y - 5).toFixed(1)}" width="16" height="10" rx="3" fill="${C.plate}"/>`;
const handle = p => circ(p, 3.5, C.ink);
const cable = (a, p) => ln(a, p, 1.6, C.eq) + circ(a, 4, C.eq);
const floor = (y = 182) => ln({ x: 12, y }, { x: 188, y }, 2, C.eqLight);
const along = (j, off, ext1, ext2, angle) => { // pad parallel to torso, offset behind it
  const back = angle - 90;
  const a = pt(pt(j.hip, angle, -ext1), back, off), b = pt(pt(j.sh, angle, ext2), back, off);
  return ln(a, b, 7, C.eqLight);
};

function drawFigure(p, j, hl) {
  const H = k => (hl.includes(k) ? C.hl : C.limb);
  let s = '';
  if (p.view === 'front') {
    const { R, L } = j;
    for (const S of [L, R]) { s += ln(S.hp, S.kn, 9, H('leg')) + ln(S.kn, S.ft, 8, H('leg')); }
    s += ln(L.hp, R.hp, 12, C.ink);
    s += ln({ x: j.hip.x, y: j.hip.y - 2 }, { x: j.sc.x, y: j.sc.y + 4 }, 22, H('torso'));
    s += ln(L.sh, R.sh, 10, H('torso'));
    for (const S of [L, R]) { s += ln(S.sh, S.el, 8, H('arm')) + ln(S.el, S.ha, 7, H('arm')); }
    s += circ(j.head, SEG.head, C.ink);
  } else {
    const far = p.far !== false;
    if (far) {
      s += ln(j.hip, j.kn2, 8, C.far) + ln(j.kn2, j.ft2, 7, C.far);
      s += ln(j.sh, j.el2, 7, C.far) + ln(j.el2, j.ha2, 6, C.far);
    }
    s += ln(j.hip, j.kn, 9, H('leg')) + ln(j.kn, j.ft, 8, H('leg'));
    s += ln(j.hip, j.sh, 13, H('torso'));
    s += circ(j.head, SEG.head, C.ink);
    s += ln(j.sh, j.el, 8, H('arm')) + ln(j.el, j.ha, 7, H('arm'));
  }
  return s;
}

/* ───────── Animation library ───────── */
const lying = { view: 'side', hx: 122, hy: 128, torso: 180, th: 35, sh: 95, far: false };
const incline = { view: 'side', hx: 118, hy: 135, torso: -145, th: 10, sh: 95, far: false };
const stand = { view: 'side', hx: 95, hy: 118, torso: -91, th: 92, sh: 90, th2: 88, sh2: 90, anchor: 'ft', ay: 180 };
const front = { view: 'front', hx: 100, hy: 124, th: 95, sh: 90 };
const benchFlat = j => rect(58, 133, 80, 6, C.eqLight) + ln({ x: 72, y: 139 }, { x: 72, y: 182 }, 4, C.eqLight) + ln({ x: 124, y: 139 }, { x: 124, y: 182 }, 4, C.eqLight) + floor();
const benchIncline = j => along(j, 9, 4, 14, -145) + ln({ x: 112, y: 145 }, { x: 140, y: 145 }, 7, C.eqLight) + ln({ x: 118, y: 145 }, { x: 118, y: 182 }, 4, C.eqLight) + floor();

const ANIMS = {
  benchBB: { hl: ['arm', 'torso'], period: 2.6, A: { ...lying, ua: -88, fa: -90 }, B: { ...lying, ua: 40, fa: -110 },
    props: { back: benchFlat, front: j => plate(j.ha) } },
  benchDB: { hl: ['arm', 'torso'], period: 2.6, A: { ...lying, ua: -88, fa: -90 }, B: { ...lying, ua: 40, fa: -110 },
    props: { back: benchFlat, front: j => dumbbell(j.ha) } },
  inclineBB: { hl: ['arm', 'torso'], period: 2.6, A: { ...incline, ua: -85, fa: -88 }, B: { ...incline, ua: 60, fa: -95 },
    props: { back: benchIncline, front: j => plate(j.ha) } },
  inclineDB: { hl: ['arm', 'torso'], period: 2.6, A: { ...incline, ua: -85, fa: -88 }, B: { ...incline, ua: 60, fa: -95 },
    props: { back: benchIncline, front: j => dumbbell(j.ha) } },
  plateChest: { hl: ['arm', 'torso'], period: 2.6,
    A: { view: 'side', hx: 90, hy: 132, torso: -100, ua: -12, fa: -12, th: 5, sh: 90, far: false },
    B: { view: 'side', hx: 90, hy: 132, torso: -100, ua: 150, fa: -20, th: 5, sh: 90, far: false },
    props: { back: j => along(j, 9, 2, 12, -100) + ln({ x: 80, y: 140 }, { x: 118, y: 140 }, 7, C.eqLight) + ln({ x: 96, y: 140 }, { x: 96, y: 182 }, 4, C.eqLight) + ln({ x: 70, y: 26 }, j.ha, 4, C.eq) + floor(),
      front: j => handle(j.ha) + plate({ x: (70 + j.ha.x) / 2 + 4, y: (26 + j.ha.y) / 2 }, 10) } },
  fly: { hl: ['arm', 'torso'], period: 2.8, A: { ...front, ua: -10, fa: -4 }, B: { ...front, ua: 160, ual: 0.55, fa: 100, fal: 0.5 },
    props: { back: j => cable({ x: 188, y: 18 }, j.R.ha) + cable({ x: 12, y: 18 }, j.L.ha) + floor(), front: j => handle(j.R.ha) + handle(j.L.ha) } },
  lateral: { hl: ['arm'], period: 2.4, A: { ...front, ua: 80, fa: 84 }, B: { ...front, ua: -4, fa: 4 },
    props: { back: () => floor(), front: j => dumbbell(j.R.ha) + dumbbell(j.L.ha) } },
  pulldown: { hl: ['arm', 'torso'], period: 2.6,
    A: { ...front, hy: 140, ua: -65, fa: -76, th: 92, thl: 0.35, sh: 90 }, B: { ...front, hy: 140, ua: 40, fa: -95, th: 92, thl: 0.35, sh: 90 },
    props: { back: j => { const c = { x: 100, y: (j.R.ha.y + j.L.ha.y) / 2 }; return ln({ x: 100, y: 6 }, c, 1.6, C.eq) + rect(70, 144, 60, 7, C.eqLight) + floor(); },
      front: j => ln({ x: j.L.ha.x - 10, y: j.L.ha.y }, { x: j.R.ha.x + 10, y: j.R.ha.y }, 4, C.ink) } },
  pullup: { hl: ['arm', 'torso'], period: 2.8,
    A: { ...front, ua: -72, fa: -82, th: 94, sh: 100, anchor: 'ha', ay: 34 }, B: { ...front, ua: 35, fa: -96, th: 94, sh: 100, anchor: 'ha', ay: 34 },
    props: { back: () => ln({ x: 30, y: 34 }, { x: 170, y: 34 }, 5, C.ink) + ln({ x: 36, y: 34 }, { x: 36, y: 182 }, 4, C.eqLight) + ln({ x: 164, y: 34 }, { x: 164, y: 182 }, 4, C.eqLight) + floor(), front: () => '' } },
  tricepPD: { hl: ['arm'], period: 2.2, A: { ...stand, ua: 88, fa: -40 }, B: { ...stand, ua: 88, fa: 80 },
    props: { back: j => cable({ x: 150, y: 12 }, j.ha) + floor(), front: j => handle(j.ha) } },
  curlEZ: { hl: ['arm'], period: 2.4, A: { ...stand, ua: 95, fa: 88 }, B: { ...stand, ua: 95, fa: -75 },
    props: { back: () => floor(), front: j => plate(j.ha, 9) } },
  curlAlt: { hl: ['arm'], period: 2.4, A: { ...stand, ua: 95, fa: 88, ua2: 95, fa2: -75 }, B: { ...stand, ua: 95, fa: -75, ua2: 95, fa2: 88 },
    props: { back: () => floor(), front: j => dumbbell(j.ha) + `<g opacity=".45">${dumbbell(j.ha2)}</g>` } },
  skull: { hl: ['arm'], period: 2.4, A: { ...lying, ua: -100, fa: -100 }, B: { ...lying, ua: -100, fa: -172 },
    props: { back: benchFlat, front: j => plate(j.ha, 10) } },
  rowBB: { hl: ['arm', 'torso'], period: 2.4,
    A: { view: 'side', hx: 80, hy: 105, torso: -25, ua: 90, fa: 90, th: 80, sh: 100, anchor: 'ft', ay: 180 },
    B: { view: 'side', hx: 80, hy: 105, torso: -25, ua: 210, fa: 95, th: 80, sh: 100, anchor: 'ft', ay: 180 },
    props: { back: () => floor(), front: j => plate(j.ha) } },
  rowCable: { hl: ['arm', 'torso'], period: 2.6,
    A: { view: 'side', hx: 66, hy: 142, torso: -78, ua: 8, fa: 4, th: -4, sh: 12 },
    B: { view: 'side', hx: 66, hy: 142, torso: -98, ua: 160, fa: -8, th: -4, sh: 12 },
    props: { back: j => ln({ x: 40, y: 150 }, { x: 100, y: 150 }, 7, C.eqLight) + rect(128, 120, 8, 40, C.eqLight) + cable({ x: 186, y: 120 }, j.ha) + floor(), front: j => handle(j.ha) } },
  military: { hl: ['arm'], period: 2.6, A: { ...stand, ua: -90, fa: -90 }, B: { ...stand, ua: 30, fa: -95 },
    props: { back: j => ln({ x: j.sh.x + 6, y: 10 }, { x: j.sh.x + 6, y: 182 }, 3, C.eqLight) + ln({ x: j.sh.x + 30, y: 10 }, { x: j.sh.x + 30, y: 182 }, 3, C.eqLight) + floor(),
      front: j => plate(j.ha) } },
  squat: { hl: ['leg'], period: 2.8,
    A: { view: 'side', hx: 100, hy: 100, torso: -88, th: 92, sh: 88, ua: 140, fa: -60, anchor: 'ft', ax: 108, ay: 180 },
    B: { view: 'side', hx: 100, hy: 100, torso: -50, th: 5, sh: 115, ua: 175, fa: -30, anchor: 'ft', ax: 108, ay: 180 },
    props: { back: () => floor(), front: j => plate({ x: j.sh.x - 2, y: j.sh.y - 3 }) } },
  frontSquat: { hl: ['leg'], period: 2.8,
    A: { view: 'side', hx: 100, hy: 100, torso: -84, th: 92, sh: 88, ua: 60, fa: -110, anchor: 'ft', ax: 112, ay: 176 },
    B: { view: 'side', hx: 100, hy: 100, torso: -68, th: 8, sh: 112, ua: 80, fa: -100, anchor: 'ft', ax: 112, ay: 176 },
    props: { back: j => ln({ x: 30, y: 176 }, { x: 160, y: 176 }, 7, C.eqLight) + ln(pt(j.sh, 180, 6), { x: 26, y: j.sh.y + 30 }, 4, C.eq) + floor(),
      front: j => rect((j.sh.x - 10).toFixed(1), (j.sh.y - 7).toFixed(1), 16, 8, C.ink, 3) + plate({ x: 26, y: j.sh.y + 30 }, 11) } },
  legPress: { hl: ['leg'], period: 2.8,
    A: { view: 'side', hx: 82, hy: 142, torso: -152, ua: 70, fa: 0, th: -82, sh: 36, far: false },
    B: { view: 'side', hx: 82, hy: 142, torso: -152, ua: 70, fa: 0, th: -42, sh: -42, far: false },
    props: { back: j => along(j, 9, 0, 14, -152) + ln({ x: 92, y: 160 }, { x: 186, y: 66 }, 3, C.eqLight) + floor(),
      front: j => ln(pt(j.ft, 45, 16), pt(j.ft, 225, 16), 7, C.ink) + plate(pt(j.ft, -45, 16), 10) } },
  legExt: { hl: ['leg'], period: 2.4,
    A: { view: 'side', hx: 85, hy: 125, torso: -95, ua: 85, fa: 20, th: -3, sh: 95, far: false },
    B: { view: 'side', hx: 85, hy: 125, torso: -95, ua: 85, fa: 20, th: -3, sh: -5, far: false },
    props: { back: j => along(j, 9, 2, 10, -95) + ln({ x: 74, y: 133 }, { x: 116, y: 133 }, 7, C.eqLight) + ln({ x: 92, y: 133 }, { x: 92, y: 182 }, 4, C.eqLight) + floor(),
      front: j => circ(j.ft, 6, C.plate) } },
  hamCurl: { hl: ['leg'], period: 2.4,
    A: { view: 'side', hx: 120, hy: 120, torso: 180, ua: 100, fa: 0, th: 0, sh: 0, far: false },
    B: { view: 'side', hx: 120, hy: 120, torso: 180, ua: 100, fa: 0, th: 0, sh: -118, far: false },
    props: { back: () => rect(50, 127, 115, 6, C.eqLight) + ln({ x: 64, y: 133 }, { x: 64, y: 182 }, 4, C.eqLight) + ln({ x: 150, y: 133 }, { x: 150, y: 182 }, 4, C.eqLight) + floor(),
      front: j => circ(pt(j.ft, -90, 2), 6, C.plate) } },
  crunch: { hl: ['torso'], period: 2.6,
    A: { view: 'side', hx: 92, hy: 134, torso: -95, ua: 55, fa: -55, th: -5, sh: 85, far: false },
    B: { view: 'side', hx: 92, hy: 134, torso: -52, ua: 98, fa: -12, th: -5, sh: 85, far: false },
    props: { back: () => ln({ x: 78, y: 142 }, { x: 118, y: 142 }, 7, C.eqLight) + ln({ x: 96, y: 142 }, { x: 96, y: 182 }, 4, C.eqLight) + floor(),
      front: j => rect((j.ha.x - 5).toFixed(1), (j.ha.y - 5).toFixed(1), 10, 10, C.plate, 3) } },
  walk: { hl: ['leg'], period: 1.3,
    A: { view: 'side', hx: 96, hy: 113, torso: -87, th: 66, sh: 82, th2: 114, sh2: 118, ua: 70, fa: 60, ua2: 112, fa2: 100 },
    B: { view: 'side', hx: 96, hy: 113, torso: -87, th: 114, sh: 118, th2: 66, sh2: 82, ua: 112, fa: 100, ua2: 70, fa2: 60 },
    props: { back: () => treadmill(6), front: () => '' } },
  run: { hl: ['leg'], period: 0.62,
    A: { view: 'side', hx: 96, hy: 108, torso: -80, th: 50, sh: 100, th2: 125, sh2: 170, ua: 55, fa: -40, ua2: 125, fa2: 30 },
    B: { view: 'side', hx: 96, hy: 108, torso: -80, th: 125, sh: 170, th2: 50, sh2: 100, ua: 125, fa: 30, ua2: 55, fa2: -40 },
    props: { back: () => treadmill(0), front: () => '' } },
};
function treadmill(tilt) {
  const a = { x: 26, y: 172 }, b = pt(a, -tilt, 160);
  return ln(a, b, 8, C.ink) + ln(pt(a, -tilt, 140), { x: b.x - 8, y: 70 }, 3, C.eq) + ln({ x: b.x - 18, y: 72 }, { x: b.x + 2, y: 70 }, 5, C.eq);
}

/* ───────── Renderer: one RAF loop for all figures on screen ───────── */
const live = new Set();
const reduceMotion = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;

function frameSVG(key, t) {
  const a = ANIMS[key]; if (!a) return '';
  const p = lerpPose(a.A, a.B, ease(t));
  const j = solve(p);
  return a.props.back(j) + drawFigure(p, j, a.hl) + a.props.front(j);
}

function mountFigure(el, key) {
  el.innerHTML = `<svg viewBox="0 0 200 200" aria-hidden="true"><g></g></svg>`;
  const g = el.querySelector('g');
  const item = { el, g, key, offset: Math.random() };
  if (reduceMotion) { g.innerHTML = frameSVG(key, 0.5); return; }
  live.add(item);
}
function unmountAll() { live.clear(); }

let last = 0;
function loop(now) {
  if (now - last > 33) { // ~30fps is plenty and saves battery
    last = now;
    for (const it of live) {
      if (!it.el.isConnected) { live.delete(it); continue; }
      const per = ANIMS[it.key].period * 1000;
      const ph = ((now / per) + it.offset) % 2;          // 0→1 down, 1→2 up
      const t = ph < 1 ? ph : 2 - ph;
      it.g.innerHTML = frameSVG(it.key, t);
    }
  }
  requestAnimationFrame(loop);
}
requestAnimationFrame(loop);

window.Figure = { mountFigure, unmountAll, frameSVG, ANIMS };
