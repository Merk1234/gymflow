/* GymFlow — app logic (hash router, workout tracker, rest timer, cardio player, log). */
(() => {
const $ = (s, r = document) => r.querySelector(s);
const view = $('#view');
const store = {
  get: (k, d) => { try { const v = localStorage.getItem('gf_' + k); return v == null ? d : JSON.parse(v); } catch { return d; } },
  set: (k, v) => { try { localStorage.setItem('gf_' + k, JSON.stringify(v)); } catch {} },
};
const ICON = {
  back: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M15 18l-6-6 6-6"/></svg>',
  go: '<svg viewBox="0 0 24 24" fill="none" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><path d="M9 6l6 6-6 6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5l4.5 4.5L19 7.5"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="#F05A28" stroke-width="2.2" stroke-linecap="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
};
const fmt = s => { s = Math.max(0, Math.round(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
const flat = list => list.flatMap(x => Array.isArray(x) ? x : [x]);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ── Audio cue (iOS needs a user gesture first; we unlock on first tap) ── */
let actx;
document.addEventListener('pointerdown', () => { if (!actx) try { actx = new (window.AudioContext || window.webkitAudioContext)(); } catch {} }, { once: true });
function beep(n = 1) {
  if (navigator.vibrate) navigator.vibrate(n > 1 ? [120, 80, 120] : 150);
  if (!actx) return;
  for (let i = 0; i < n; i++) {
    const o = actx.createOscillator(), g = actx.createGain(), t = actx.currentTime + i * 0.22;
    o.frequency.value = 880; o.connect(g); g.connect(actx.destination);
    g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(0.25, t + 0.02); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.18);
    o.start(t); o.stop(t + 0.2);
  }
}
let toastT;
function toast(msg) { const t = $('#toast'); t.textContent = msg; t.classList.add('show'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('show'), 2200); }

/* ── Wake lock (keeps screen on during cardio) ── */
let lock = null;
async function keepAwake(on) {
  try { if (on && 'wakeLock' in navigator && !lock) lock = await navigator.wakeLock.request('screen'); else if (!on && lock) { await lock.release(); lock = null; } } catch {}
}

/* ── Router ── */
const routes = { '': home, split: splitView, day: dayView, cardio: cardioView, session: sessionView, log: logView };
function render() {
  const [r, ...args] = location.hash.replace(/^#\/?/, '').split('/');
  stopSession(false); hideRest(); view.onclick = null; view.onchange = null;
  Figure.unmountAll();
  (routes[r] || home)(...args);
  view.classList.remove('view'); void view.offsetWidth; view.classList.add('view');
  document.querySelectorAll('.tabs a').forEach(a => a.classList.toggle('on', a.dataset.tab === ({ '': 'train', split: 'train', day: 'train', cardio: 'cardio', session: 'cardio', log: 'log' }[r] || 'train')));
  window.scrollTo(0, 0);
  mountFigs();
}
function mountFigs() { view.querySelectorAll('[data-fig]').forEach(el => Figure.mountFigure(el, el.dataset.fig)); }
window.addEventListener('hashchange', render);
const topbar = (back) => back
  ? `<div class="topbar"><a class="back" href="${back}">${ICON.back}Back</a></div>`
  : `<div class="topbar"><div class="brand"><span class="brand-mark"><i></i></span>GymFlow</div><span class="pill dark">${GOALS[goal()].label}</span></div>`;

/* ── Goal ── */
const goal = () => store.get('goal', 'hypertrophy');
function scheme(id) { const g = GOALS[goal()]; return g[EXERCISES[id].type]; }

/* ── Home ── */
function home() {
  const g = goal();
  view.innerHTML = `${topbar()}
    <h1>Pick today's <em>session</em>.</h1>
    <p class="sub">Choose a goal, then a split. Sets, reps and rest adjust automatically.</p>
    <h2>Goal</h2>
    <div class="seg" id="goalSeg">${Object.entries(GOALS).map(([k, v]) => `<button data-g="${k}" class="${k === g ? 'on' : ''}">${v.label}</button>`).join('')}</div>
    <div class="seg-note">${GOALS[g].blurb} · compounds ${GOALS[g].compound.sets}×${GOALS[g].compound.reps}, accessories ${GOALS[g].accessory.sets}×${GOALS[g].accessory.reps}</div>
    <h2>Splits</h2>
    ${Object.entries(SPLITS).map(([k, s]) => `
      <a class="card split-card tap" href="#/split/${k}" style="text-decoration:none;color:inherit">
        <div class="row"><h3>${s.name}</h3><span class="pill">${s.tag}</span></div>
        <p>${s.desc}</p>
        <div class="chips">${s.days.map(d => `<span class="chip">${d.name}</span>`).join('')}</div>
        <div class="thumbs">${[...new Set(s.days.map(d => flat(d.list)[0]))].slice(0, 4).map(id => `<div class="fig" data-fig="${EXERCISES[id].anim}"></div>`).join('')}</div>
      </a>`).join('')}
    <h2>Cardio</h2>
    <a class="card split-card tap" href="#/cardio" style="text-decoration:none;color:inherit">
      <div class="row"><h3>Treadmill</h3><span class="pill">Timed</span></div>
      <p>Incline walks and run intervals with a guided timer.</p>
      <div class="thumbs"><div class="fig" data-fig="walk"></div><div class="fig" data-fig="run"></div></div>
    </a>`;
  $('#goalSeg').onclick = e => { const b = e.target.closest('button'); if (!b) return; store.set('goal', b.dataset.g); render(); };
}

/* ── Split ── */
function splitView(k) {
  const s = SPLITS[k]; if (!s) return home();
  view.innerHTML = `${topbar('#/')}
    <h1>${s.name}</h1><p class="sub">${s.desc}</p>
    ${s.days.map((d, i) => { const ex = flat(d.list); return `
      <a class="card day-card tap" href="#/day/${k}/${i}" style="text-decoration:none;color:inherit">
        <div class="fig" data-fig="${EXERCISES[ex[0]].anim}"></div>
        <div><h3>${d.name}</h3><p>${d.focus}</p><p style="color:var(--ink-3);margin-top:4px">${ex.length} exercises · ${ex.reduce((a, id) => a + scheme(id).sets, 0)} sets</p></div>
        <span class="go">${ICON.go}</span>
      </a>`; }).join('')}`;
}

/* ── Workout day ── */
let doneSets = {}, dayKey = '';
function dayView(k, i) {
  const s = SPLITS[k], d = s && s.days[+i]; if (!d) return home();
  dayKey = `${k}/${i}/${goal()}`;
  doneSets = store.get('progress', {})[dayKey] || {};
  const weights = store.get('weights', {});
  let ssCount = 0;
  const card = (id, nextInSS) => {
    const e = EXERCISES[id], sc = scheme(id), done = doneSets[id] || 0;
    return `<div class="card ex ${done >= sc.sets ? 'complete' : ''}" data-id="${id}" data-next="${nextInSS || ''}">
      <div class="ex-top">
        <div class="fig" data-fig="${e.anim}"></div>
        <div class="ex-info">
          <h3>${e.name}</h3><div class="muscles">${e.muscles}</div>
          <div class="meta"><span class="chip"><b>${sc.sets} × ${sc.reps}</b></span><span class="chip">Rest ${fmt(sc.rest)}</span></div>
        </div>
      </div>
      <div class="cue">${ICON.info}<span>${e.cue}</span></div>
      <div class="ex-bottom">
        <div class="sets">${Array.from({ length: sc.sets }, (_, n) => `<button class="set ${n < done ? 'done' : ''}" data-n="${n}" aria-label="Set ${n + 1}">${n < done ? ICON.check : n + 1}</button>`).join('')}</div>
        <div class="weight"><button data-w="-5" aria-label="Less weight">−</button><input inputmode="decimal" type="number" value="${weights[id] ?? ''}" placeholder="${e.bodyweight ? 'BW' : '—'}" aria-label="Weight in pounds"><small>LB</small><button data-w="5" aria-label="More weight">+</button></div>
      </div>
    </div>`;
  };
  const body = d.list.map(x => Array.isArray(x)
    ? `<div class="superset"><div class="superset-tag">Superset ${String.fromCharCode(65 + ssCount++)} · back-to-back</div>${x.map((id, j) => card(id, x[j + 1])).join('')}</div>`
    : card(x)).join('');
  view.innerHTML = `${topbar('#/split/' + k)}
    <h1>${d.name}</h1><p class="sub" style="margin-bottom:0">${d.focus} · <b style="color:var(--accent)">${GOALS[goal()].label}</b></p>
    <div class="progress"><i id="prog"></i></div><div class="progress-label"><span id="progTxt"></span><span>${s.name}</span></div>
    <div style="margin-top:16px">${body}</div>
    <button class="btn accent" id="finish">Finish workout</button>
    <button class="btn ghost" id="reset">Reset sets</button>`;
  updateProgress(d);

  view.onclick = e => {
    const setBtn = e.target.closest('.set'), wBtn = e.target.closest('[data-w]');
    const exEl = e.target.closest('.ex');
    if (setBtn && exEl) {
      const id = exEl.dataset.id, n = +setBtn.dataset.n, cur = doneSets[id] || 0;
      doneSets[id] = n < cur ? n : n + 1;            // tap a done set to undo back to it
      saveProgress(); refreshCard(exEl, id); updateProgress(d);
      if (doneSets[id] > cur) {
        const next = exEl.dataset.next;
        if (next) toast(`Superset → ${EXERCISES[next].name}`);
        else if (doneSets[id] < scheme(id).sets || !allDone(d)) startRest(scheme(id).rest, EXERCISES[id].name);
        if (allDone(d)) toast('All sets complete 🔥');
      }
    }
    if (wBtn && exEl) {
      const inp = exEl.querySelector('input'); const v = Math.max(0, (parseFloat(inp.value) || 0) + +wBtn.dataset.w);
      inp.value = v; saveWeight(exEl.dataset.id, v);
    }
  };
  view.onchange = e => { const exEl = e.target.closest('.ex'); if (exEl && e.target.matches('input')) saveWeight(exEl.dataset.id, parseFloat(e.target.value) || ''); };
  $('#finish').onclick = () => {
    const ex = flat(d.list), total = ex.reduce((a, id) => a + scheme(id).sets, 0), done = ex.reduce((a, id) => a + Math.min(doneSets[id] || 0, scheme(id).sets), 0);
    if (!done) return toast('Log at least one set first');
    const hist = store.get('history', []);
    hist.unshift({ t: Date.now(), kind: 'lift', title: `${d.name}`, sub: `${s.name} · ${GOALS[goal()].label}`, done, total });
    store.set('history', hist.slice(0, 300));
    const p = store.get('progress', {}); delete p[dayKey]; store.set('progress', p);
    toast('Workout saved'); location.hash = '#/log';
  };
  $('#reset').onclick = () => { doneSets = {}; saveProgress(); render(); };
}
function refreshCard(el, id) {
  const done = doneSets[id] || 0, sets = scheme(id).sets;
  el.querySelectorAll('.set').forEach((b, n) => { b.classList.toggle('done', n < done); b.innerHTML = n < done ? ICON.check : n + 1; });
  el.classList.toggle('complete', done >= sets);
}
const allDone = d => flat(d.list).every(id => (doneSets[id] || 0) >= scheme(id).sets);
function updateProgress(d) {
  const ex = flat(d.list), total = ex.reduce((a, id) => a + scheme(id).sets, 0), done = ex.reduce((a, id) => a + Math.min(doneSets[id] || 0, scheme(id).sets), 0);
  $('#prog').style.width = (done / total * 100) + '%'; $('#progTxt').textContent = `${done} / ${total} sets`;
}
function saveProgress() { const p = store.get('progress', {}); p[dayKey] = doneSets; store.set('progress', p); }
function saveWeight(id, v) { const w = store.get('weights', {}); w[id] = v; store.set('weights', w); }

/* ── Rest timer (timestamp-based, survives the phone sleeping) ── */
let restEnd = 0, restTotal = 0, restTick;
function startRest(sec, label) {
  restTotal = sec; restEnd = Date.now() + sec * 1000;
  $('#restLabel').textContent = `Rest · after ${label}`;
  $('#rest').classList.add('show'); clearInterval(restTick); restTick = setInterval(tickRest, 250); tickRest();
}
function tickRest() {
  const left = (restEnd - Date.now()) / 1000;
  $('#restTime').textContent = fmt(left);
  const c = 2 * Math.PI * 22; $('#restArc').style.strokeDasharray = c; $('#restArc').style.strokeDashoffset = c * (1 - Math.max(0, left) / restTotal);
  if (left <= 0) { beep(2); hideRest(); toast('Rest done — next set'); }
}
function hideRest() { clearInterval(restTick); $('#rest').classList.remove('show'); }
$('#restAdd').onclick = () => { restEnd += 15000; restTotal += 15; tickRest(); };
$('#restSkip').onclick = hideRest;

/* ── Cardio list ── */
const totalMin = c => c.segments.reduce((a, s) => a + s[1], 0);
function cardioView() {
  const groups = [...new Set(CARDIO.map(c => c.group))];
  view.innerHTML = `${topbar()}
    <h1>Treadmill <em>cardio</em>.</h1><p class="sub">Pick a session — the timer tells you exactly what to set and when.</p>
    ${groups.map(g => `<h2>${g}</h2>` + CARDIO.filter(c => c.group === g).map(c => `
      <a class="card cardio-card tap" href="#/session/${c.id}" style="text-decoration:none;color:inherit">
        <div class="fig" data-fig="${c.anim}"></div>
        <div><h3>${c.name}</h3><p>${c.desc}</p><p style="color:var(--ink-3);margin-top:3px">${c.flexible ? '30–45 min' : Math.round(totalMin(c)) + ' min total'}</p></div>
        <div class="bars">${[1, 2, 3].map(n => `<i class="${n <= c.intensity ? 'on' : ''}"></i>`).join('')}</div>
      </a>`).join('')).join('')}
    <div class="card note" style="margin-top:14px"><b>Interval progression.</b> Start at Level 1. Move up a level after two sessions where you finish every interval at ≤ 8/10 effort. Drop back a level if you can't finish the sprints. Keep intense run days to 1–2 per week with an easy or rest day between them.</div>`;
}

/* ── Cardio session player ── */
let sess = null;
function sessionView(id) {
  const c = CARDIO.find(x => x.id === id); if (!c) return cardioView();
  let segs = c.segments.map(s => [...s]);
  const durs = [30, 35, 40, 45];
  view.innerHTML = `${topbar('#/cardio')}
    <div class="card player">
      <div class="fig" data-fig="${c.anim}"></div>
      ${c.flexible ? `<div class="durations" id="durs">${durs.map(m => `<button data-m="${m}" class="${m === segs[0][1] ? 'on' : ''}">${m} min</button>`).join('')}</div>` : ''}
      <div class="seg-name" id="sName"></div>
      <div class="clock" id="sClock"></div>
      <div class="settings"><div><b id="sSpeed"></b><span>mph</span></div><div><b id="sIncl"></b><span>% incline</span></div></div>
      <div class="next" id="sNext"></div>
      <div class="timeline" id="tl"></div>
      <div class="progress-label" style="margin-top:6px"><span id="sElapsed"></span><span id="sTotal"></span></div>
      <div class="controls"><button class="btn ghost" id="sPrev">Back</button><button class="btn accent" id="sPlay">Start</button><button class="btn ghost" id="sSkip">Skip</button></div>
    </div>
    <button class="btn" id="sEnd" style="margin-top:12px">Finish &amp; save</button>
    <p class="seg-note" style="text-align:center">${c.group} · ${c.name}. Timer keeps time even if your screen locks.</p>`;

  sess = { c, segs, idx: 0, segStart: 0, paused: true, pausedAt: 0, elapsedBefore: 0, timer: null };
  const maxSpeed = Math.max(...segs.map(s => s[2]));
  const drawTL = () => { $('#tl').innerHTML = sess.segs.map(s => `<i style="flex:${s[1]};height:${30 + 70 * s[2] / maxSpeed}%"><u></u></i>`).join(''); };
  drawTL();
  if (c.flexible) $('#durs').onclick = e => { const b = e.target.closest('button'); if (!b || !sess.paused || sess.elapsedBefore) return; sess.segs[0][1] = +b.dataset.m; $('#durs').querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); drawTL(); paint(); };
  $('#sPlay').onclick = () => sess.paused ? play() : pause();
  $('#sSkip').onclick = () => jump(sess.idx + 1);
  $('#sPrev').onclick = () => jump(Math.max(0, sess.idx - 1));
  $('#sEnd').onclick = () => {
    const mins = Math.round(sessionElapsed() / 60);
    if (mins < 1) return toast('Run the timer first');
    const hist = store.get('history', []);
    hist.unshift({ t: Date.now(), kind: 'cardio', title: `${c.group} · ${c.name}`, sub: `${mins} min`, mins });
    store.set('history', hist.slice(0, 300)); stopSession(true); toast('Cardio saved'); location.hash = '#/log';
  };
  paint();
}
const segSec = i => sess.segs[i][1] * 60;
function segElapsed() { return sess.paused ? sess.pausedAt : (Date.now() - sess.segStart) / 1000; }
function sessionElapsed() { let t = 0; for (let i = 0; i < sess.idx; i++) t += segSec(i); return Math.min(t + segElapsed(), sess.segs.reduce((a, s) => a + s[1] * 60, 0)); }
function play() { sess.paused = false; sess.segStart = Date.now() - sess.pausedAt * 1000; clearInterval(sess.timer); sess.timer = setInterval(tick, 250); keepAwake(true); paint(); }
function pause() { sess.pausedAt = segElapsed(); sess.paused = true; clearInterval(sess.timer); keepAwake(false); paint(); }
function jump(i) {
  if (i >= sess.segs.length) { pause(); sess.pausedAt = segSec(sess.idx); beep(3); toast('Session complete — tap Finish & save'); paint(); return; }
  sess.idx = i; sess.pausedAt = 0; sess.segStart = Date.now(); if (!sess.paused) beep(2); paint();
}
function tick() {
  // catch up across multiple segments if the phone was asleep
  while (!sess.paused && segElapsed() >= segSec(sess.idx)) {
    if (sess.idx >= sess.segs.length - 1) { jump(sess.segs.length); return; }
    sess.segStart += segSec(sess.idx) * 1000; sess.idx++; beep(2);
  }
  paint();
}
function paint() {
  if (!sess || !$('#sClock')) return;
  const s = sess.segs[sess.idx], left = segSec(sess.idx) - segElapsed(), n = sess.segs[sess.idx + 1];
  $('#sName').textContent = s[0]; $('#sClock').textContent = fmt(left);
  $('#sSpeed').textContent = s[2].toFixed(1); $('#sIncl').textContent = s[3].toFixed(1);
  $('#sNext').innerHTML = n ? `Next: <b>${esc(n[0])}</b> · ${n[2].toFixed(1)} mph · ${n[3].toFixed(1)}%` : 'Last segment';
  $('#sPlay').textContent = sess.paused ? (sess.elapsedBefore || sess.pausedAt || sess.idx ? 'Resume' : 'Start') : 'Pause';
  const total = sess.segs.reduce((a, x) => a + x[1] * 60, 0);
  $('#sElapsed').textContent = `${fmt(sessionElapsed())} elapsed`; $('#sTotal').textContent = `${fmt(total)} total`;
  $('#tl').querySelectorAll('u').forEach((u, i) => u.style.width = i < sess.idx ? '100%' : i === sess.idx ? Math.min(100, segElapsed() / segSec(i) * 100) + '%' : '0');
}
function stopSession(save) { if (sess) { clearInterval(sess.timer); keepAwake(false); sess = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && sess && !sess.paused) { keepAwake(true); tick(); } });

/* ── Log ── */
function logView() {
  const hist = store.get('history', []);
  const weekAgo = Date.now() - 7 * 864e5;
  const wk = hist.filter(h => h.t > weekAgo);
  view.innerHTML = `${topbar()}
    <h1>Your <em>log</em>.</h1><p class="sub">Saved on this device only.</p>
    <div class="stats">
      <div class="card stat"><b>${wk.filter(h => h.kind === 'lift').length}</b><span>Lifts · 7d</span></div>
      <div class="card stat"><b>${wk.filter(h => h.kind === 'cardio').reduce((a, h) => a + (h.mins || 0), 0)}</b><span>Cardio min · 7d</span></div>
      <div class="card stat"><b>${hist.length}</b><span>All sessions</span></div>
    </div>
    <h2>History</h2>
    ${hist.length ? hist.map(h => `<div class="card log-item"><span class="dot ${h.kind === 'cardio' ? 'c' : ''}"></span>
      <div><h4>${esc(h.title)}</h4><p>${new Date(h.t).toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' })} · ${esc(h.sub)}</p></div>
      <span class="r">${h.kind === 'lift' ? `${h.done}/${h.total}` : ''}</span></div>`).join('') : '<div class="empty">No sessions yet. Finish a workout to see it here.</div>'}
    ${hist.length ? '<button class="btn ghost" id="clear" style="margin-top:16px">Clear history</button>' : ''}`;
  const c = $('#clear'); if (c) c.onclick = () => { if (confirm('Clear all history?')) { store.set('history', []); render(); } };
}

render();
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) navigator.serviceWorker.register('sw.js').catch(() => {});
})();
