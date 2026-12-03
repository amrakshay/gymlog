/* GymLog — offline daily gym & weight tracker.
   All data lives in localStorage on this device. No network use at runtime. */
(() => {
'use strict';

const VERSION = '1.1.0';
const KEY = 'gymlog.v1';
const DEFAULT_WORKOUTS = ['Chest','Back','Shoulders','Biceps','Triceps','Legs','Abs','Cardio','Full Body'];
const REASONS = ['Work / Late','Rest Day','Sick / Injury','Travel','Other'];
const DAYS = ['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const MONTHS = ['January','February','March','April','May','June','July','August','September','October','November','December'];

/* Sample history, so a fresh install has something to show on the Log and Stats
   screens. Seeded once, on a first run only. Set this to [] to start empty. */
const SEED = [
  ['2026-11-12','attended','18:30',1,['Chest'],78.4,'',''],
  ['2026-11-13','attended','19:00',1,['Back'],78.2,'',''],
  ['2026-11-14','attended','08:00',1,['Legs'],78.0,'','Back squat PR today'],
  ['2026-11-15','missed','',null,[],null,'Rest Day',''],
  ['2026-11-16','attended','18:30',0,['Shoulders'],77.9,'',''],
  ['2026-11-17','attended','18:45',1,['Biceps','Triceps'],77.8,'',''],
  ['2026-11-18','missed','',null,[],null,'Work / Late',''],
  ['2026-11-19','attended','19:00',1,['Back'],77.6,'',''],
  ['2026-11-20','attended','18:30',1,['Chest'],77.5,'',''],
  ['2026-11-21','attended','09:00',0,['Legs'],77.3,'','Still sore from Tuesday'],
  ['2026-11-22','missed','',null,[],null,'Rest Day',''],
  ['2026-11-23','attended','18:30',1,['Shoulders'],77.2,'',''],
  ['2026-11-24','missed','',null,[],null,'Travel',''],
  ['2026-11-25','missed','',null,[],null,'Travel',''],
  ['2026-11-26','attended','20:00',0,['Full Body'],77.4,'','Hotel gym - light session'],
  ['2026-11-27','attended','18:30',1,['Back'],77.2,'',''],
  ['2026-11-28','attended','08:30',1,['Legs'],77.0,'',''],
  ['2026-11-29','missed','',null,[],null,'Rest Day',''],
  ['2026-11-30','attended','18:30',1,['Chest'],76.9,'',''],
  ['2026-12-01','missed','',null,[],null,'Sick / Injury',''],
  ['2026-12-02','attended','18:45',1,['Biceps','Abs'],76.8,'','']
];
/* ---------------- date helpers (all local time, no UTC drift) ---------------- */
const iso = d => `${d.getFullYear()}-${String(d.getMonth()+1).padStart(2,'0')}-${String(d.getDate()).padStart(2,'0')}`;
const parse = s => { const [y,m,d] = s.split('-').map(Number); return new Date(y, m-1, d); };
const todayISO = () => iso(new Date());
const addDays = (s, n) => { const d = parse(s); d.setDate(d.getDate()+n); return iso(d); };
const daysBetween = (a, b) => Math.round((parse(b) - parse(a)) / 86400000);

function prettyDate(s){
  const d = parse(s), t = todayISO();
  if (s === t) return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)}`;
  if (s === addDays(t,-1)) return 'Yesterday';
  return `${DAYS[d.getDay()]}, ${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)} ${d.getFullYear()}`;
}
const kg = w => (Math.round(w * 10) / 10).toFixed(1);

function prettyTime(hhmm){
  if (!hhmm) return '';
  const [h, m] = hhmm.split(':').map(Number);
  const ap = h >= 12 ? 'PM' : 'AM';
  return `${((h + 11) % 12) + 1}:${String(m).padStart(2,'0')} ${ap}`;
}

/* ---------------- state ---------------- */
const blank = date => ({ date, status:null, time:'', trainer:null, workout:[], weight:null, reason:'', comments:'' });

let state = load();
let cur = todayISO();          // the day the Today tab is pointed at
let view = 'today';

function load(){
  let s = null;
  try { s = JSON.parse(localStorage.getItem(KEY)); } catch(_) {}
  if (!s || typeof s !== 'object') {
    s = { entries:{}, settings:{ workouts:[...DEFAULT_WORKOUTS], goal:null,
                                timer:{ duration:60, sound:true } }, seeded:false };
    for (const [date,status,time,trainer,workout,weight,reason,comments] of SEED) {
      s.entries[date] = { date, status, time, trainer: trainer === null ? null : !!trainer,
                          workout, weight, reason, comments };
    }
    s.seeded = true;
  }
  s.entries  = s.entries  || {};
  s.settings = s.settings || {};
  if (!Array.isArray(s.settings.workouts) || !s.settings.workouts.length)
    s.settings.workouts = [...DEFAULT_WORKOUTS];
  if (!('goal' in s.settings)) s.settings.goal = null;
  const t = s.settings.timer;
  s.settings.timer = {
    duration: Number.isFinite(t && +t.duration) ? Math.min(3600, Math.max(5, +t.duration)) : 60,
    sound:    !t || t.sound !== false
  };
  return s;
}
function save(){
  try { localStorage.setItem(KEY, JSON.stringify(state)); }
  catch(_) { toast("Couldn't save — phone storage is full"); }
}
const entry   = date => state.entries[date] || blank(date);
const isLogged = e => !!(e && e.status);
const sortedDates = () => Object.keys(state.entries).filter(d => isLogged(state.entries[d])).sort();

function putEntry(e){
  if (!e.status) delete state.entries[e.date];
  else state.entries[e.date] = e;
  save();
}

/* ---------------- tiny DOM helpers ---------------- */
const $  = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));

let toastTimer;
function toast(msg){
  const t = $('#toast');
  t.textContent = msg; t.hidden = false;
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => { t.hidden = true; }, 2200);
}
function flashSaved(){
  const c = $('#savedChip');
  c.classList.add('show');
  clearTimeout(c._t);
  c._t = setTimeout(() => c.classList.remove('show'), 1400);
}

/* ---------------- TODAY ---------------- */
function renderToday(){
  const e = entry(cur), t = todayISO();
  $('#todayTitle').textContent = cur === t ? 'Today' : (cur > t ? 'Upcoming' : 'That day');
  $('#todayDate').textContent  = prettyDate(cur);
  $('#btnBackToday').hidden = (cur === t);

  renderStreak();

  $$('#statusSeg .seg-btn').forEach(b => b.classList.toggle('on', b.dataset.status === e.status));

  const att = e.status === 'attended', mis = e.status === 'missed';
  $('#attendedFields').hidden = !att;
  $('#missedFields').hidden   = !mis;
  $('#notesCard').hidden      = !e.status;
  $('#saveRow').hidden        = !e.status;

  $('#fTime').value     = e.time || '';
  $('#fWeight').value   = e.weight ?? '';
  $('#fComments').value = e.comments || '';
  $$('#trainerSeg .seg-btn').forEach(b =>
    b.classList.toggle('on', e.trainer !== null && (b.dataset.trainer === 'yes') === !!e.trainer));

  $('#workoutChips').innerHTML = state.settings.workouts
    .map(w => `<button class="chip${e.workout.includes(w) ? ' on' : ''}" data-w="${esc(w)}">${esc(w)}</button>`).join('');
  $('#reasonChips').innerHTML = REASONS
    .map(r => `<button class="chip${e.reason === r ? ' on' : ''}" data-r="${esc(r)}">${esc(r)}</button>`).join('');

  renderWeightHint(e);
}

function renderWeightHint(e){
  const el = $('#weightHint');
  const prev = sortedDates().filter(d => d < e.date && state.entries[d].weight != null).pop();
  const bits = [];
  if (prev != null) {
    const pw = state.entries[prev].weight;
    const when = prettyDate(prev);
    bits.push(`Last logged <b>${kg(pw)} kg</b> ${when === 'Yesterday' ? 'yesterday' : 'on ' + when}`);
    if (e.weight != null) {
      const d = +(e.weight - pw).toFixed(1);
      bits.push(d === 0 ? 'no change' : `<b>${d > 0 ? '+' : ''}${kg(d)} kg</b>`);
    }
  }
  const goal = state.settings.goal;
  if (goal != null && e.weight != null) {
    const togo = +(e.weight - goal).toFixed(1);
    bits.push(Math.abs(togo) < 0.05 ? 'goal reached' : `${kg(Math.abs(togo))} kg ${togo > 0 ? 'above' : 'below'} goal`);
  }
  el.innerHTML = bits.join(' · ');
}

function renderStreak(){
  const t = todayISO();
  $('#streakRow').innerHTML = [...Array(7)].map((_, i) => {
    const d = addDays(t, i - 6), e = state.entries[d];
    const cls = e && e.status === 'attended' ? 'att' : e && e.status === 'missed' ? 'mis' : '';
    return `<button class="sq ${cls}${d === cur ? ' today' : ''}" data-d="${d}">
      <i></i><b>${DAYS[parse(d).getDay()][0]}</b></button>`;
  }).join('');
}

function edit(fn){
  const e = { ...entry(cur), workout:[...entry(cur).workout] };
  fn(e);
  putEntry(e);
  renderToday();
  flashSaved();
}

/* ---------------- LOG ---------------- */
function renderLog(){
  const dates = sortedDates().reverse();
  $('#logSub').textContent = dates.length ? `${dates.length} day${dates.length>1?'s':''} logged` : 'Nothing yet';

  if (!dates.length) {
    $('#logList').innerHTML = `<p class="empty">No days logged yet.<br>Head to Today and mark your first one.</p>`;
    return;
  }
  let html = '', month = '';
  for (const d of dates) {
    const dt = parse(d), mk = `${MONTHS[dt.getMonth()]} ${dt.getFullYear()}`;
    if (mk !== month) { month = mk; html += `<div class="month-h">${mk}</div>`; }
    const e = state.entries[d], att = e.status === 'attended';
    const mid = att
      ? [e.workout.join(' · '), prettyTime(e.time), e.trainer === false ? 'no trainer' : '']
          .filter(Boolean).join('  ·  ')
      : (e.reason || 'No reason noted');
    html += `<button class="row" data-d="${d}">
      <span class="row-date"><b>${dt.getDate()}</b><span>${DAYS[dt.getDay()]}</span></span>
      <span class="row-main">
        <span class="row-top">
          <span class="pill ${att?'att':'mis'}">${att?'Attended':'Missed'}</span>
          ${e.comments ? '<span class="pill" style="background:var(--surface-2);color:var(--text-3)">note</span>' : ''}
        </span>
        <span class="row-work">${esc(mid)}</span>
      </span>
      ${e.weight != null ? `<span class="row-right"><b>${kg(e.weight)}</b><span>kg</span></span>` : ''}
    </button>`;
  }
  $('#logList').innerHTML = html;
}

/* ---------------- STATS ---------------- */
function windowDates(){
  const all = sortedDates();
  const r = $('#rangeSel').value;
  if (r === 'all') return all;
  const from = addDays(todayISO(), -(+r - 1));
  return all.filter(d => d >= from);
}

function renderStats(){
  const dates = windowDates();
  const body = $('#statsBody');
  $('#statsSub').textContent = dates.length ? `${dates.length} day${dates.length>1?'s':''} logged` : 'Nothing yet';

  if (!dates.length) {
    body.innerHTML = `<p class="empty">Nothing to crunch yet.<br>Log a few days first.</p>`;
    return;
  }
  const es  = dates.map(d => state.entries[d]);
  const att = es.filter(e => e.status === 'attended');
  const rate = Math.round(att.length / es.length * 1000) / 10;

  const withTrainer = att.filter(e => e.trainer !== null);
  const trainerPct = withTrainer.length
    ? Math.round(withTrainer.filter(e => e.trainer).length / withTrainer.length * 1000) / 10 : null;

  const weights = es.filter(e => e.weight != null).map(e => ({ d:e.date, w:e.weight }));
  const latest  = weights.length ? weights[weights.length-1] : null;
  const net     = weights.length > 1 ? +(latest.w - weights[0].w).toFixed(1) : null;

  const streak = currentStreak();

  const kpi = (val, lbl, sub, cls='') =>
    `<div class="kpi"><b class="${cls}">${val}</b><span>${lbl}</span>${sub?`<em>${sub}</em>`:''}</div>`;

  let html = `<div class="kpis">
    ${kpi(rate + '%', 'Attendance', `${att.length} of ${es.length} days`, rate >= 60 ? 'good' : rate < 40 ? 'bad' : '')}
    ${kpi(`${att.length} / ${es.length - att.length}`, 'Went / Missed', 'attended vs missed')}
    ${kpi(latest ? kg(latest.w) + ' kg' : '—', 'Latest weight',
         net != null ? `${net > 0 ? '+' : ''}${kg(net)} kg over this period` : 'one reading only',
         net == null ? '' : net < 0 ? 'good' : net > 0 ? 'bad' : '')}
    ${kpi(streak.n || '0', streak.kind === 'missed' ? 'Missed streak' : 'Gym streak',
         streak.n ? `${streak.n} day${streak.n>1?'s':''} in a row` : 'log today to start one',
         streak.kind === 'attended' && streak.n ? 'good' : '')}
  </div>`;

  html += `<div class="card"><h2 class="card-h">Weight</h2>${weightChart(weights)}</div>`;

  const split = {};
  att.forEach(e => e.workout.forEach(w => split[w] = (split[w] || 0) + 1));
  const rows = Object.entries(split).sort((a,b) => b[1]-a[1]);
  if (rows.length) {
    const max = rows[0][1];
    html += `<div class="card"><h2 class="card-h">Workout split</h2>` + rows.map(([w,n]) =>
      `<div class="bar-row"><span class="bar-lbl">${esc(w)}</span>
       <span class="bar-track"><span class="bar-fill" style="width:${n/max*100}%"></span></span>
       <span class="bar-n">${n}</span></div>`).join('') + `</div>`;
  }

  const miss = {};
  es.filter(e => e.status === 'missed').forEach(e => {
    const r = e.reason || 'Not noted'; miss[r] = (miss[r] || 0) + 1;
  });
  const mrows = Object.entries(miss).sort((a,b) => b[1]-a[1]);
  if (mrows.length) {
    const max = mrows[0][1];
    html += `<div class="card"><h2 class="card-h">Why you missed</h2>` + mrows.map(([r,n]) =>
      `<div class="bar-row"><span class="bar-lbl">${esc(r)}</span>
       <span class="bar-track"><span class="bar-fill" style="width:${n/max*100}%;background:var(--no)"></span></span>
       <span class="bar-n">${n}</span></div>`).join('') + `</div>`;
  }

  if (trainerPct != null) {
    html += `<div class="card"><h2 class="card-h">Trainer</h2>
      <p class="muted">Available on <b style="color:var(--text)">${trainerPct}%</b> of your gym days
      (${withTrainer.filter(e=>e.trainer).length} of ${withTrainer.length}).</p></div>`;
  }

  const hours = {};
  att.filter(e => e.time).forEach(e => {
    const h = +e.time.split(':')[0];
    const slot = h < 10 ? 'Early (before 10am)' : h < 14 ? 'Midday (10am–2pm)' : h < 18 ? 'Afternoon (2–6pm)' : 'Evening (after 6pm)';
    hours[slot] = (hours[slot] || 0) + 1;
  });
  const hrows = Object.entries(hours).sort((a,b) => b[1]-a[1]);
  if (hrows.length) {
    const max = hrows[0][1];
    html += `<div class="card"><h2 class="card-h">When you train</h2>` + hrows.map(([s,n]) =>
      `<div class="bar-row"><span class="bar-lbl" style="width:108px">${esc(s.split(' (')[0])}</span>
       <span class="bar-track"><span class="bar-fill" style="width:${n/max*100}%"></span></span>
       <span class="bar-n">${n}</span></div>`).join('') + `</div>`;
  }

  body.innerHTML = html + '<div class="pad"></div>';
}

function currentStreak(){
  const t = todayISO();
  let d = state.entries[t] ? t : addDays(t,-1);
  const first = state.entries[d];
  if (!isLogged(first)) return { n:0, kind:null };
  const kind = first.status;
  let n = 0;
  while (true) {
    const e = state.entries[d];
    if (!isLogged(e) || e.status !== kind) break;
    n++; d = addDays(d,-1);
  }
  return { n, kind };
}

function weightChart(pts){
  if (pts.length < 2) {
    return `<p class="muted">${pts.length ? 'One reading so far — log a couple more to see the trend.' : 'No weight logged in this period.'}</p>`;
  }
  const W = 340, H = 180, L = 36, R = 10, T = 12, B = 26;
  const iw = W - L - R, ih = H - T - B;
  const goal = state.settings.goal;

  const vals = pts.map(p => p.w).concat(goal != null ? [goal] : []);
  let lo = Math.min(...vals), hi = Math.max(...vals);
  if (hi - lo < 1) { const m = (hi+lo)/2; lo = m - 0.5; hi = m + 0.5; }
  const padY = (hi - lo) * 0.18; lo -= padY; hi += padY;

  const t0 = parse(pts[0].d).getTime(), t1 = parse(pts[pts.length-1].d).getTime();
  const span = Math.max(t1 - t0, 1);
  const x = p => L + (parse(p.d).getTime() - t0) / span * iw;
  const y = w => T + (hi - w) / (hi - lo) * ih;

  const line = pts.map((p,i) => `${i?'L':'M'}${x(p).toFixed(1)} ${y(p.w).toFixed(1)}`).join(' ');
  const area = `${line} L${x(pts[pts.length-1]).toFixed(1)} ${T+ih} L${x(pts[0]).toFixed(1)} ${T+ih} Z`;

  const ticks = [hi - padY, (hi+lo)/2, lo + padY].map(v => {
    const yy = y(v).toFixed(1);
    return `<line class="ax" x1="${L}" y1="${yy}" x2="${W-R}" y2="${yy}"/>
            <text class="axt" x="${L-6}" y="${+yy+3.5}" text-anchor="end">${v.toFixed(1)}</text>`;
  }).join('');

  const fmt = s => { const d = parse(s); return `${d.getDate()} ${MONTHS[d.getMonth()].slice(0,3)}`; };
  const goalLine = goal != null && goal >= lo && goal <= hi
    ? `<line class="goal" x1="${L}" y1="${y(goal).toFixed(1)}" x2="${W-R}" y2="${y(goal).toFixed(1)}"/>
       <text class="axt" x="${W-R}" y="${y(goal)-5}" text-anchor="end">goal ${goal}</text>` : '';

  const dots = pts.length <= 40
    ? pts.map(p => `<circle class="wdot" cx="${x(p).toFixed(1)}" cy="${y(p.w).toFixed(1)}" r="3"/>`).join('') : '';

  return `<div class="chartbox"><svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img"
      aria-label="Weight from ${pts[0].w} kg on ${fmt(pts[0].d)} to ${pts[pts.length-1].w} kg on ${fmt(pts[pts.length-1].d)}">
    ${ticks}${goalLine}
    <path class="warea" d="${area}"/><path class="wline" d="${line}"/>${dots}
    <text class="axt" x="${L}" y="${H-7}">${fmt(pts[0].d)}</text>
    <text class="axt" x="${W-R}" y="${H-7}" text-anchor="end">${fmt(pts[pts.length-1].d)}</text>
  </svg></div>`;
}

/* ---------------- MORE ---------------- */
function renderMore(){
  $('#verLine').textContent = `Version ${VERSION}.`;
  $('#fGoal').value = state.settings.goal ?? '';
  const used = new Set();
  sortedDates().forEach(d => state.entries[d].workout.forEach(w => used.add(w)));
  $('#settingsWorkoutChips').innerHTML = [...new Set([...state.settings.workouts, ...used])]
    .map(w => {
      const on = state.settings.workouts.includes(w);
      return `<button class="chip${on ? ' on' : ' off'}" data-sw="${esc(w)}">${esc(w)}</button>`;
    }).join('');
  const n = sortedDates().length;
  $('#backupStatus').textContent = n ? `${n} day${n>1?'s':''} of history on this phone.` : 'Nothing to back up yet.';
}

function download(name, text, type){
  const url = URL.createObjectURL(new Blob([text], { type }));
  const a = document.createElement('a');
  a.href = url; a.download = name;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}
const stamp = () => todayISO().replace(/-/g,'');

function exportCsv(){
  const head = ['Date','Day','Status','Gym Time','Trainer','Workout','Weight (kg)','Reason if Missed','Comments'];
  const q = v => `"${String(v ?? '').replace(/"/g,'""')}"`;
  const rows = sortedDates().map(d => {
    const e = state.entries[d];
    return [d, DAYS[parse(d).getDay()], e.status === 'attended' ? 'Attended' : 'Missed',
            prettyTime(e.time), e.trainer === null ? '' : (e.trainer ? 'Yes' : 'No'),
            e.workout.join(', '), e.weight ?? '', e.reason, e.comments].map(q).join(',');
  });
  download(`gymlog-${stamp()}.csv`, [head.map(q).join(','), ...rows].join('\n'), 'text/csv');
  toast('CSV exported');
}

function importBackup(file){
  const r = new FileReader();
  r.onload = () => {
    let d;
    try { d = JSON.parse(r.result); } catch(_) { return toast("That file isn't a GymLog backup"); }
    if (!d || typeof d !== 'object' || !d.entries || typeof d.entries !== 'object')
      return toast("That file isn't a GymLog backup");

    let added = 0, updated = 0;
    for (const [date, raw] of Object.entries(d.entries)) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !raw || !raw.status) continue;
      const e = {
        date,
        status:   raw.status === 'attended' ? 'attended' : 'missed',
        time:     typeof raw.time === 'string' ? raw.time : '',
        trainer:  raw.trainer === true ? true : raw.trainer === false ? false : null,
        workout:  Array.isArray(raw.workout) ? raw.workout.filter(w => typeof w === 'string') : [],
        weight:   Number.isFinite(+raw.weight) && raw.weight !== null && raw.weight !== '' ? +raw.weight : null,
        reason:   typeof raw.reason === 'string' ? raw.reason : '',
        comments: typeof raw.comments === 'string' ? raw.comments : ''
      };
      if (state.entries[date]) updated++; else added++;
      state.entries[date] = e;
    }
    if (d.settings && Array.isArray(d.settings.workouts) && d.settings.workouts.length)
      state.settings.workouts = [...new Set([...state.settings.workouts, ...d.settings.workouts])];
    if (d.settings && Number.isFinite(+d.settings.goal)) state.settings.goal = +d.settings.goal;

    save(); renderAll();
    toast(added + updated ? `Restored ${added} new, ${updated} updated` : 'Nothing new in that file');
  };
  r.readAsText(file);
}

/* ---------------- TIMER ----------------
   A plank/hold countdown: a 5 second lead-in to get into position, then the
   set duration counting down to zero. Driven by performance.now() rather than
   setInterval, so it stays accurate even if frames are dropped. */
const LEAD = 5;
const T_PRESETS = [20, 30, 45, 60, 90, 120, 180];
const T_CIRC = 2 * Math.PI * 136;

let tState = 'idle';            // idle | lead | run | paused | done
let tT0 = 0, tLeftAtPause = 0, tRaf = 0, tLastWhole = null, tWakeLock = null, ac = null;

const tSecs  = () => state.settings.timer.duration;
const tClock = s => {
  s = Math.max(0, Math.ceil(s));
  return s < 60 ? String(s) : `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;
};
const tLabel = s =>
  s < 60 ? `${s}s` : s % 60 === 0 ? `${s/60}:00` : `${Math.floor(s/60)}:${String(s%60).padStart(2,'0')}`;

function beep(freq, dur = 0.12, vol = 0.22){
  if (!state.settings.timer.sound) return;
  try {
    ac = ac || new (window.AudioContext || window.webkitAudioContext)();
    if (ac.state === 'suspended') ac.resume();
    const o = ac.createOscillator(), g = ac.createGain();
    o.type = 'sine'; o.frequency.value = freq;
    g.gain.setValueAtTime(0.0001, ac.currentTime);
    g.gain.exponentialRampToValueAtTime(vol, ac.currentTime + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, ac.currentTime + dur);
    o.connect(g).connect(ac.destination);
    o.start(); o.stop(ac.currentTime + dur + 0.02);
  } catch (_) {}
}

async function tWake(on){
  try {
    if (on && 'wakeLock' in navigator && !tWakeLock) tWakeLock = await navigator.wakeLock.request('screen');
    else if (!on && tWakeLock) { tWakeLock.release(); tWakeLock = null; }
  } catch (_) {}
}

const tAccent = frac =>
  tState === 'lead' ? 'var(--teal)' : frac <= 0.10 ? '#dc2626' : frac <= 0.30 ? '#d97706' : 'var(--teal)';

function tFrame(){
  const dial = $('#tDial');
  const total = tState === 'lead' ? LEAD : tSecs();
  const left = tT0 + total - performance.now() / 1000;

  if (left <= 0) { tState === 'lead' ? tStartRun() : tFinish(); return; }

  const frac = left / total;
  dial.style.setProperty('--accent', tAccent(frac));
  $('#tProg').style.strokeDashoffset = T_CIRC * (1 - frac);
  $('#tBig').textContent = tState === 'lead' ? String(Math.ceil(left)) : tClock(left);

  const whole = Math.ceil(left);
  if (whole !== tLastWhole) {
    tLastWhole = whole;
    if (tState === 'lead') {
      const b = $('#tBig');
      b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
      beep(620, 0.09, 0.18);
    } else if (whole <= 3) beep(740, 0.1, 0.2);
  }
  tRaf = requestAnimationFrame(tFrame);
}

function tStartLead(){
  tState = 'lead'; tLastWhole = null;
  tT0 = performance.now() / 1000;
  $('#tDial').classList.add('lead');
  $('#tCap').textContent = 'Get ready'; $('#tCap').classList.add('hot');
  $('#tGo').textContent = 'Pause';
  tWake(true); beep(520, 0.1, 0.18);
  cancelAnimationFrame(tRaf); tRaf = requestAnimationFrame(tFrame);
}
function tStartRun(){
  tState = 'run'; tLastWhole = null;
  tT0 = performance.now() / 1000;
  $('#tDial').classList.remove('lead');
  $('#tCap').textContent = 'Hold'; $('#tCap').classList.remove('hot');
  beep(880, 0.22, 0.26);
  tRaf = requestAnimationFrame(tFrame);
}
function tPause(){
  const total = tState === 'lead' ? LEAD : tSecs();
  tLeftAtPause = tT0 + total - performance.now() / 1000;
  tState = tState === 'lead' ? 'paused-lead' : 'paused';
  cancelAnimationFrame(tRaf);
  $('#tCap').textContent = 'Paused'; $('#tCap').classList.remove('hot');
  $('#tGo').textContent = 'Resume';
  tWake(false);
}
function tResume(){
  const wasLead = tState === 'paused-lead';
  tState = wasLead ? 'lead' : 'run';
  tT0 = performance.now() / 1000 - ((wasLead ? LEAD : tSecs()) - tLeftAtPause);
  $('#tCap').textContent = wasLead ? 'Get ready' : 'Hold';
  $('#tCap').classList.toggle('hot', wasLead);
  $('#tGo').textContent = 'Pause';
  tWake(true);
  tRaf = requestAnimationFrame(tFrame);
}
function tFinish(){
  tState = 'done';
  cancelAnimationFrame(tRaf);
  $('#tProg').style.strokeDashoffset = T_CIRC;
  $('#tBig').textContent = '0';
  $('#tCap').textContent = 'Done'; $('#tCap').classList.add('hot');
  $('#tDial').classList.remove('lead');
  $('#tGo').textContent = 'Start';
  const f = $('#tFlash');
  f.style.background = $('#tDial').style.getPropertyValue('--accent') || 'var(--teal)';
  f.classList.remove('go'); void f.offsetWidth; f.classList.add('go');
  beep(660, 0.18, 0.28);
  setTimeout(() => beep(880, 0.45, 0.3), 190);
  tWake(false);
}
function tReset(){
  tState = 'idle'; tLastWhole = null;
  cancelAnimationFrame(tRaf);
  const dial = $('#tDial');
  dial.classList.remove('lead');
  dial.style.removeProperty('--accent');
  $('#tProg').style.strokeDashoffset = 0;
  $('#tBig').textContent = tClock(tSecs());
  $('#tCap').textContent = 'Ready'; $('#tCap').classList.remove('hot');
  $('#tGo').textContent = 'Start';
  tWake(false);
}
const tRunning = () => tState === 'lead' || tState === 'run';

function tSetDuration(secs){
  state.settings.timer.duration = Math.max(5, Math.min(3600, Math.round(secs)));
  save();
  renderTimer();
  if (!tRunning()) tReset();
}

function renderTimer(){
  $('#tProg').style.strokeDasharray = T_CIRC;
  $('#tDur').textContent = tLabel(tSecs());
  $('#tPresets').innerHTML = T_PRESETS
    .map(s => `<button class="t-preset${s === tSecs() ? ' on' : ''}" data-s="${s}">${tLabel(s)}</button>`).join('');
  $('#btnSound').setAttribute('aria-pressed', String(state.settings.timer.sound));
  $('#btnSound').setAttribute('aria-label', state.settings.timer.sound ? 'Sound on' : 'Sound off');
  if (tState === 'idle') tReset();
}

/* ---------------- navigation ---------------- */
function show(v){
  view = v;
  $$('.view').forEach(s => s.hidden = (s.id !== 'view-' + v));
  $$('.tab').forEach(b => b.classList.toggle('active', b.dataset.view === v));
  ({ today:renderToday, log:renderLog, timer:renderTimer, stats:renderStats, more:renderMore })[v]();
  const sc = $('#view-' + v + ' .scroll'); if (sc) sc.scrollTop = 0;
}
function renderAll(){ ({ today:renderToday, log:renderLog, timer:renderTimer, stats:renderStats, more:renderMore })[view](); }

/* ---------------- wiring ---------------- */
function wire(){
  $('#tabs').addEventListener('click', ev => {
    const b = ev.target.closest('.tab'); if (b) show(b.dataset.view);
  });

  $('#statusSeg').addEventListener('click', ev => {
    const b = ev.target.closest('.seg-btn'); if (!b) return;
    edit(e => { e.status = (e.status === b.dataset.status) ? null : b.dataset.status; });
  });
  $('#trainerSeg').addEventListener('click', ev => {
    const b = ev.target.closest('.seg-btn'); if (!b) return;
    const v = b.dataset.trainer === 'yes';
    edit(e => { e.trainer = (e.trainer === v) ? null : v; });
  });
  $('#workoutChips').addEventListener('click', ev => {
    const b = ev.target.closest('.chip'); if (!b) return;
    const w = b.dataset.w;
    edit(e => { e.workout = e.workout.includes(w) ? e.workout.filter(x => x !== w) : [...e.workout, w]; });
  });
  $('#reasonChips').addEventListener('click', ev => {
    const b = ev.target.closest('.chip'); if (!b) return;
    edit(e => { e.reason = (e.reason === b.dataset.r) ? '' : b.dataset.r; });
  });
  $('#fTime').addEventListener('change', ev => edit(e => { e.time = ev.target.value; }));
  $('#fWeight').addEventListener('change', ev => {
    const v = parseFloat(ev.target.value);
    edit(e => { e.weight = Number.isFinite(v) ? Math.round(v*10)/10 : null; });
  });
  $('#fComments').addEventListener('input', ev => {
    const e = { ...entry(cur), workout:[...entry(cur).workout] };
    e.comments = ev.target.value; putEntry(e); flashSaved();
  });
  $('#btnClearDay').addEventListener('click', () => {
    delete state.entries[cur]; save(); renderToday(); toast('Day cleared');
  });

  $('#streakRow').addEventListener('click', ev => {
    const b = ev.target.closest('.sq'); if (!b) return;
    cur = b.dataset.d; renderToday();
  });
  $('#btnBackToday').addEventListener('click', () => { cur = todayISO(); renderToday(); });

  const dp = $('#datePicker');
  $('#btnJumpDate').addEventListener('click', () => {
    dp.value = cur;
    if (dp.showPicker) { try { dp.showPicker(); return; } catch(_) {} }
    dp.click();
  });
  dp.addEventListener('change', () => {
    if (!dp.value) return;
    cur = dp.value; show('today');
  });

  $('#btnAddDay').addEventListener('click', () => { cur = todayISO(); show('today'); });
  $('#logList').addEventListener('click', ev => {
    const b = ev.target.closest('.row'); if (!b) return;
    cur = b.dataset.d; show('today');
  });
  $('#rangeSel').addEventListener('change', renderStats);

  $('#btnExportJson').addEventListener('click', () => {
    download(`gymlog-backup-${stamp()}.json`,
      JSON.stringify({ app:'gymlog', version:VERSION, exported:new Date().toISOString(),
                       entries:state.entries, settings:state.settings }, null, 2),
      'application/json');
    toast('Backup exported');
  });
  $('#btnExportCsv').addEventListener('click', exportCsv);
  $('#btnImport').addEventListener('click', () => $('#fileImport').click());
  $('#fileImport').addEventListener('change', ev => {
    const f = ev.target.files[0]; if (f) importBackup(f);
    ev.target.value = '';
  });

  $('#settingsWorkoutChips').addEventListener('click', ev => {
    const b = ev.target.closest('.chip'); if (!b) return;
    const w = b.dataset.sw, list = state.settings.workouts;
    state.settings.workouts = list.includes(w) ? list.filter(x => x !== w) : [...list, w];
    save(); renderMore();
  });
  $('#addWorkoutForm').addEventListener('submit', ev => {
    ev.preventDefault();
    const i = $('#newWorkout'), w = i.value.trim();
    if (!w) return;
    if (!state.settings.workouts.some(x => x.toLowerCase() === w.toLowerCase()))
      state.settings.workouts.push(w);
    i.value = ''; i.blur(); save(); renderMore(); toast(`Added ${w}`);
  });
  $('#fGoal').addEventListener('change', ev => {
    const v = parseFloat(ev.target.value);
    state.settings.goal = Number.isFinite(v) ? Math.round(v*10)/10 : null;
    save(); toast(state.settings.goal ? `Goal set to ${state.settings.goal} kg` : 'Goal cleared');
  });
  $('#btnWipe').addEventListener('click', () => {
    if (!confirm('Erase every logged day on this phone? This cannot be undone — export a backup first.')) return;
    if (!confirm('Really erase everything?')) return;
    state = { entries:{}, settings:{ workouts:[...DEFAULT_WORKOUTS], goal:null,
                                     timer:{ duration:60, sound:true } }, seeded:true };
    save(); cur = todayISO(); renderAll(); toast('All data erased');
  });


  // ---- timer ----
  $('#tGo').addEventListener('click', () => {
    if (tState === 'idle' || tState === 'done') tStartLead();
    else if (tState === 'paused' || tState === 'paused-lead') tResume();
    else tPause();
  });
  $('#tReset').addEventListener('click', tReset);
  $('#tPlus').addEventListener('click',  () => tSetDuration(tSecs() + (tSecs() < 60 ? 5 : 15)));
  $('#tMinus').addEventListener('click', () => tSetDuration(tSecs() - (tSecs() <= 60 ? 5 : 15)));
  $('#tPresets').addEventListener('click', ev => {
    const b = ev.target.closest('.t-preset'); if (b) tSetDuration(+b.dataset.s);
  });
  $('#btnSound').addEventListener('click', () => {
    state.settings.timer.sound = !state.settings.timer.sound;
    save(); renderTimer();
    if (state.settings.timer.sound) beep(760, 0.1, 0.2);
  });

  // Returning to the app after midnight should land on the new day.
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return;
    if (tRunning()) { tWake(true); return; }   // never interrupt a running set
    renderAll();
  });
}

/* ---------------- boot ---------------- */
wire();
show('today');

if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => navigator.serviceWorker.register('sw.js').catch(() => {}));
}
})();
