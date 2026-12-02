/* Concept F · BOBO's Cozy Home (experimental preview, simulated data) */
const $ = id => document.getElementById(id);
const PX = 3;            // whole-number pixel scale at every phone width
const CX = 12;           // the 120-wide composition sits in the middle of the 144-wide base

const SCEN = {
  meal:   ['Meal reminder', { rem: ['meal', 'water'], stress: 'steady' }],
  water:  ['Water reminder', { rem: ['water'], stress: 'relaxed' }],
  stress: ['Stress check', { rem: ['meal'], stress: 'high' }],
  conv:   ['Supportive conversation', { conv: true, mood: 'sad', inten: 3, ack: true, tag: 'sad', rem: ['meal'], stress: 'steady' }],
  sad:    ['You said: sad', { rem: ['meal'], mood: 'sad', inten: 4, stress: 'steady' }],
  lowhp:  ['Low HP 40%', { hp: 40, rem: ['water'], stress: 'steady' }],
  quiet:  ['Quiet hours', { quiet: true, rem: ['water'], stress: 'steady' }],
  idle:   ['Calm idle', { stress: 'steady' }],
  nodata: ['No data', { stress: 'none' }],
};
const BASE0 = { rem: [], mood: '', inten: 3, ack: false, stress: 'steady', moved: false, prompts: 0, stressAns: '', hp: 72, conv: false, tag: 'none', safety: false, rest: false, quiet: false };
const H = { scen: 'meal', unlock: 0, time: 'day', W: 390, rm: false, lamp: true, hot: false, hide: {} };
let S = {}, Q = {}, ov = null, ovT = 0, toastMsg = '', toastT = 0;
function loadScen(k) { H.scen = k; S = Object.assign({}, BASE0, { rem: [] }, JSON.parse(JSON.stringify(SCEN[k][1]))); Q = { meals: 0, water: 1, rest: 0, hugs: 1 }; ov = null; if (k === 'quiet') H.time = 'night'; draw(); }
const RM = () => H.rm || matchMedia('(prefers-reduced-motion: reduce)').matches;
function overlay(o, ms, after) { ov = o; clearTimeout(ovT); draw(); if (ms) ovT = setTimeout(() => { ov = null; if (after) after(); draw(); }, ms); }
function toast(m) { toastMsg = m; clearTimeout(toastT); draw(); toastT = setTimeout(() => { toastMsg = ''; draw(); }, 2600); }
const drop = k => { S.rem = S.rem.filter(x => x !== k); };
const gentle = () => difficult(S);
function celebrate(sub) { overlay(gentle() ? { e: 15, anim: 'squish', line: 'That counts. Proud of you ♡', sub } : { e: 31, anim: 'hop', line: 'Yay! You did it ♡', sub }, 2500); }
function hug() { Q.hugs = Math.min(Q.hugs + 1, 3); const sub = '+10 HP · hug ' + Q.hugs + ' of 3 today'; overlay(gentle() ? { e: 15, anim: 'squish', line: 'Jason sent you a hug ♡', sub } : { e: 20, anim: 'hop', line: 'Jason sent you a hug ♡', sub }, 2500); }

/* every room object calls the same functions the bubble buttons and quests use: no second reward path */
function act(a, ctx) {
  const r = (ov && ov.ctx) || ctx;
  if (S.safety) return;
  if ((a === 'Done' && r === 'meal') || a === 'meal') return overlay({ e: 11, anim: 'squish', line: 'Yum! You ate? Me too ♡', sub: 'Meal logged · +20 HP' }, 1600, () => { drop('meal'); Q.meals = 1; S.hp = Math.min(100, S.hp + 20); if (H.unlock < 1) { H.unlock = 1; celebrate('Picnic blanket unlocked!'); } else celebrate('Quest done: Eat a meal'); });
  if (a === 'Not yet') return overlay({ ctx: 'meal', e: 10, anim: 'squish', line: 'Busy or not hungry? Even a small snack later counts.', acts: ['Busy', 'Not hungry'] });
  if (a === 'Busy' && r === 'meal') return overlay({ e: 21, anim: 'hop', line: "Okay! I'll ask again in 30 minutes." }, 1500, () => drop('meal'));
  if (a === 'Not hungry') { drop('meal'); return overlay({ ctx: 'water', e: 12, anim: 'idle', line: 'Then a few sips of water with me?', acts: ['Done', 'Later'] }); }
  if ((a === 'Done' && r === 'water') || a === 'water') return overlay({ e: 12, anim: 'squish', line: 'Gulp gulp… refreshing!', sub: 'Water logged · +10 HP' }, 1600, () => { drop('water'); Q.water = Math.min(4, Q.water + 1); S.hp = Math.min(100, S.hp + 10); });
  if (a === 'Later') return overlay({ e: 21, anim: 'hop', line: "Okay! I'll ask again later." }, 1400, () => { if (r) drop(r); });
  if (a === 'Chat with BOBO' || a === 'Talk to BOBO') return toast('Opens Chat with BOBO (simulated)');
  if (a === 'Calm') { S.mood = 'calm'; S.prompts++; return overlay({ e: 9, anim: 'idle', line: 'Calm it is. Your answer counts more than the watch.' }, 2000); }
  if (a === 'Busy') { S.stressAns = 'busy'; S.prompts++; return overlay({ e: 33, anim: 'idle', line: "Busy day! I'll keep things short." }, 2000); }
  if (a === 'Stressed') { S.mood = 'stressed'; S.inten = 3; S.prompts++; ov = null; return draw(); }
  if (a === 'Breathe with me') return overlay({ e: 9, anim: 'breathe', line: "In… 4 s. And out… 6 s. I'm breathing with you." }, 4000);
  if (a === 'Not now') { S.ack = true; return overlay({ e: 9, anim: 'idle', line: "Okay. I'm here whenever you want ♡" }, 1800); }
  if (a === 'Take a break' || a === 'rest' || a === 'bed') return overlay({ e: a === 'bed' ? 7 : 9, anim: 'breathe', line: a === 'bed' ? 'A cozy little rest together…' : 'Ahh. A small break together.', sub: 'Rest logged · +10 HP' }, 2000, () => { S.hp = Math.min(100, S.hp + 10); Q.rest = 1; if (H.unlock === 1) { H.unlock = 2; celebrate('Cozy bedroom unlocked!'); } });
  if (a === 'Log a meal' || a === 'Log a snack') return act('meal');
  if (a === 'Rest mode') { S.rest = true; return overlay({ e: 9, anim: 'breathe', line: 'Rest mode on. No HP loss while we rest.' }, 1800); }
  if (a === 'Check in') return overlay({ ctx: 'checkin', e: 3, anim: 'idle', line: 'How are you today? Tap a face.', acts: ['happy', 'calm', 'tired', 'sad', 'stressed', 'angry'] });
  if (['happy', 'calm', 'tired', 'sad', 'stressed', 'angry'].includes(a)) { S.mood = a; S.inten = 3; S.ack = false; ov = null; return draw(); }
  if (a === 'pet') { const k = Math.floor(Math.random() * 3); return overlay({ e: [1, 5, 21][k], anim: 'hop', line: ['Hehe, hi!', 'Oh! You found me.', 'Hi hi! I see you.'][k] }, 1300); }
  if (a === 'picnic') return overlay({ e: 18, anim: 'hop', line: 'Picnic spot! My favourite place ♡' }, 1500);
  if (a === 'window' || a === 'body') return toast('Opens Body · watch stress ' + STRESS[S.stress].tag + ' · demo');
  if (a === 'lamp') { H.lamp = !H.lamp; return draw(); }
  if (a === 'lock1') return toast('🔒 Picnic blanket: log a meal to unlock it');
  if (a === 'lock2') return toast('🔒 Cozy bedroom: take a rest to unlock it');
  if (a === 'bell') return toast(S.rem.length + ' reminder(s) waiting · opens the reminder list');
  if (a === 'watch') return toast('Opens the Watch simulator (simulated)');
  if (a === 'help') return toast('Need help: support options and the crisis card');
  if (a === 'music') return toast('Music on / off');
  if (a === 'hugs') return toast('Recent hugs: Jason ♡ (today)');
  if (a === 'log') return toast('Quick Log: meal, water, rest, sleep, mood');
  if (a === 'hpinfo') return toast('How HP works: opens the plain-words HP sheet');
}

/* ---------- drawing ---------- */
function state() {
  const R = resolve(S), W = R.win, o = ov || {};
  return { R, W, e: ov ? o.e : W.e, anim: ov ? o.anim : W.anim, line: ov ? o.line : W.line, sub: ov ? (o.sub || '') : (W.sub || ''), acts: ov ? (o.acts || []) : (W.acts || []), ctx: ov ? o.ctx : W.rem };
}
let crop = 12;
const gx = x => (x + CX - crop) * PX;     // central-120 grid → css px
function img(n, x, y, layer, extra = '') { const [w, h] = SZ[n]; return '<img class="px L ' + layer + '" src="art/' + n + '.png" style="left:' + gx(x) + 'px;top:' + y * PX + 'px;width:' + w * PX + 'px;height:' + h * PX + 'px" alt=""' + extra + '>'; }
function hot(act, x, y, w, h, label, extra = '') {   // invisible button over an object; at least 44 × 44 px
  let L = gx(x), T = y * PX, Wd = w * PX, Ht = h * PX;
  if (Wd < 44) { L -= (44 - Wd) / 2; Wd = 44; } if (Ht < 44) { T -= (44 - Ht) / 2; Ht = 44; }
  return '<button class="hot L Lhot" data-act="' + act + '" aria-label="' + label + '" style="left:' + L + 'px;top:' + T + 'px;width:' + Wd + 'px;height:' + Ht + 'px"' + extra + '><span>' + label + '</span></button>';
}
const skyWx = () => ({ none: 'none', busy: 'busy', high: 'high' })[S.stress];
function room(st) {
  const t = H.time, night = t === 'night', eve = t === 'eve', due = st.W.rem;
  let h = '<img class="px L Lbase base" src="art/f_base.png" style="left:' + (-crop * PX) + 'px;top:0;width:' + 144 * PX + 'px;height:' + 108 * PX + 'px" alt="">';
  // window scenery + weather (stress score lives only here, as weather, with a tag)
  h += img('f_scene_' + t, 24, 7, 'Lscene') + (skyWx() ? img('f_wx_' + skyWx(), 24, 7, 'Lwx') : '') + (!RM() && S.stress === 'high' ? '<div class="L Lwx rain" style="left:' + gx(24) + 'px;top:21px;width:156px;height:108px"></div>' : '') + img('f_window', 16, 3, 'Lfurn');
  h += '<div class="wtag L Lhot" style="left:' + gx(36) + 'px;top:' + 47 * PX + 'px">' + (S.stress === 'none' ? 'No watch data' : STRESS[S.stress].tag) + '<small>' + (S.stress === 'none' ? 'add or load demo' : 'watch score · demo') + '</small></div>';
  h += img(H.lamp ? 'flamp' : 'f_lamp_off', 1, 26, 'Lfurn') + img('f_hplant', 84, 1, 'Lfurn') + img('f_shelf', 98, 14, 'Lfurn');
  // unlocks
  h += H.unlock >= 2 ? img('bed', 74, 58, 'Lbed') + img('moon', 62, 64, 'Lbed') : img('bed_g', 74, 58, 'Lbed ghost') + img('moon_g', 62, 64, 'Lbed ghost') + '<span class="lock L Lbed" style="left:' + gx(84) + 'px;top:' + 68 * PX + 'px">🔒 Take a rest</span>';
  h += img('rug', 30, 79, 'Lfurn');
  h += H.unlock >= 1 ? img('picnic', 2, 85, 'Lpicnic') : img('picnic_g', 2, 85, 'Lpicnic ghost') + '<span class="lock L Lpicnic" style="left:' + gx(10) + 'px;top:' + 90 * PX + 'px">🔒 Eat a meal</span>';
  // food bowl + water cup on a little tray
  h += img('f_tray', 86, 92, 'Lfurn') + img('bowl', 88, 88, 'Lfurn', ' data-feed="meal"') + img('cup', 104, 85, 'Lfurn', ' data-feed="water"') + img('frame', 81, 29, 'Lfurn');
  // lighting
  h += '<div class="L Llight light ' + t + (H.lamp ? ' lampon' : '') + '"></div>';
  if (night) h += '<div class="L Llight moon" style="inset:0"></div>' + (H.lamp ? '<div class="L Llight glow" style="left:' + (gx(8) - 150) + 'px;top:' + (31 * PX - 150) + 'px"></div>' : '');
  // effects
  if (due === 'meal' && !ov) h += img('sparkle', 92, 82, 'Lfx fx spk') + img('steam', 93, 83, 'Lfx fx steam');
  if (due === 'water' && !ov) h += img('sparkle', 106, 79, 'Lfx fx spk');
  if (S.quiet && !ov) h += img('zzz', 70, 40, 'Lfx fx zzz');
  // BOBO
  const size = 150, cx = gx(58), bottom = 92 * PX;
  h += '<button class="petb L Lbobo" data-act="pet" aria-label="BOBO, ' + NAME[st.e] + '. Tap to say hi" style="left:' + (cx - size / 2) + 'px;top:' + (bottom - size) + 'px;width:' + size + 'px;height:' + size + 'px"><img class="px ' + (RM() || st.anim === 'still' ? '' : 'a-' + st.anim) + '" src="' + SP(st.e) + '" alt=""></button>';
  // hotspots (≥ 44 px), all keyboard reachable
  h += hot('window', 24, 7, 52, 36, 'Window: weather report') + hot('lamp', 1, 26, 14, 40, 'Lamp: lights ' + (H.lamp ? 'off' : 'on')) +
    hot('meal', 88, 87, 16, 10, 'Food bowl: log a meal', ' data-feed="meal"') + hot('water', 103, 84, 11, 13, 'Water cup: log water', ' data-feed="water"') +
    (H.unlock >= 2 ? hot('bed', 74, 60, 46, 26, 'Bed: take a rest') : hot('lock2', 66, 60, 54, 26, 'Locked: cozy bedroom')) +
    (H.unlock >= 1 ? hot('picnic', 2, 85, 30, 14, 'Picnic blanket') : hot('lock1', 2, 85, 30, 14, 'Locked: picnic blanket'));
  return { html: h, tail: cx };
}
function dialogue(st, tail) {
  const many = st.acts.length > 2;
  return '<div class="dlg' + (st.acts.length ? ' has' : ' compact') + '" style="--tail:' + tail + 'px" aria-live="polite"><span class="dn">BOBO</span><div class="bl">' + st.line + '</div>' + (st.sub ? '<div class="bs">' + st.sub + '</div>' : '') +
    (st.acts.length ? '<div class="ba' + (many ? ' many' : '') + '">' + st.acts.map((a, i) => '<button class="chip sm' + (i === 0 ? ' p' : '') + '" data-act="' + a + '" data-ctx="' + (st.ctx || '') + '">' + a + '</button>').join('') + '</div>' : '') +
    (st.W.rem && !ov && (st.W.rem === 'meal' || st.W.rem === 'water') ? '<small class="tip">or drag the ' + (st.W.rem === 'meal' ? 'bowl' : 'cup') + ' to BOBO</small>' : '') + '</div>';
}
function quests() {
  const qs = [['meal', 'Eat a meal', '+20 HP', Q.meals >= 1, '🍙'], ['water', 'Drink water', Q.water + '/4 glasses · +10 HP', Q.water >= 4, '💧'], ['rest', 'Take a rest', '10 min · +10 HP', Q.rest >= 1, '🌙']];
  const done = qs.filter(q => q[3]).length;
  return '<section class="today"><div class="th"><b>Today\'s tiny things</b><button class="pill" data-act="hugs">♡ ' + Q.hugs + (Q.hugs === 1 ? ' hug' : ' hugs') + ' today</button><span class="cnt">' + done + '/3</span></div><div class="notes">' +
    qs.map(q => '<button class="note' + (q[3] ? ' done' : '') + '" data-act="' + q[0] + '" aria-label="' + q[1] + ', ' + q[2] + (q[3] ? ', done' : '') + '"><span>' + q[4] + '</span><b>' + q[1] + '</b><small>' + q[2] + '</small></button>').join('') +
    '</div><div class="row3"><button class="chip" data-act="Check in">☺ Check in</button><button class="chip" data-act="log">＋ Log</button><button class="wx" data-act="body">📊 Weather report<small>' + STRESS[S.stress].tag + ' · demo</small></button></div></section>';
}
function phone(st) {
  const r = room(st);
  const low = S.hp <= 40, R = st.R;
  return '<div class="top"><div class="nm"><b>BOBO</b><span class="lv">LV 1</span><span class="gro"><i style="width:40%"></i></span></div><button class="ib" data-act="music" aria-label="Music">♪</button><button class="help" data-act="help">♥ Need help</button></div>' +
    '<div class="row2"><button class="hp' + (low ? ' low' : '') + '" data-act="hpinfo" aria-label="HP ' + S.hp + ' percent, 3 revive stars"><span class="hrt">♥</span><span class="bar"><i style="width:' + S.hp + '%"></i></span><b>' + S.hp + '%</b><span class="stars">★★★</span></button><button class="ib" data-act="bell" aria-label="Reminders, ' + R.bell + ' waiting">🔔' + (R.bell ? '<span class="dot">' + R.bell + '</span>' : '') + '</button><button class="ib" data-act="watch" aria-label="Watch simulator">⌚</button></div>' +
    '<div class="scroll"><div class="room" style="height:' + 102 * PX + 'px">' + r.html + '</div>' + dialogue(st, r.tail) + quests() + '</div>' +
    (toastMsg ? '<div class="toast" role="status">' + toastMsg + '</div>' : '') +
    '<nav class="nav" aria-label="Tabs"><span class="on">⌂<small>Home</small></span><span>💬<small>Chat</small></span><span>📔<small>Memories</small></span><span>🏝<small>Friends</small></span><span>☺<small>Me</small></span></nav>';
}
function draw() {
  document.body.classList.toggle('rm', RM());
  document.body.classList.toggle('showhot', H.hot);
  ['Lbase', 'Lscene', 'Lwx', 'Lfurn', 'Lpicnic', 'Lbed', 'Llight', 'Lbobo', 'Lfx', 'Lhot'].forEach(k => document.body.classList.toggle('hide-' + k, !!H.hide[k]));
  const vis = Math.floor(H.W / PX); crop = Math.floor((144 - vis) / 2);
  const st = state(), ph = $('phone');
  ph.style.width = H.W + 'px'; ph.style.height = { 360: 780, 390: 844, 430: 932 }[H.W] + 'px';
  ph.innerHTML = phone(st);
  $('trace').textContent = (ov ? 'Short feedback, then the resolver runs again' : st.W.rule) + ' · sprite ' + pad(st.e) + ' ' + NAME[st.e] + ' · ' + (RM() ? 'no motion' : st.anim);
  [['scen', H.scen], ['unl', H.unlock], ['tod', H.time], ['wid', H.W]].forEach(([id, v]) => document.querySelectorAll('#' + id + ' .chip').forEach(b => b.classList.toggle('on', b.dataset.k == v)));
}

/* ---------- controls ---------- */
const mk = (p, n, k, f) => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = n; if (k !== undefined) b.dataset.k = k; b.onclick = f; $(p).append(b); };
Object.entries(SCEN).forEach(([k, [n]]) => mk('scen', n, k, () => loadScen(k)));
mk('evts', '♡ Hug arrives', undefined, hug); mk('evts', '✓ Task done', undefined, () => celebrate('Quest done'));
[[0, 'Default room'], [1, 'Picnic blanket'], [2, '+ Cozy bedroom']].forEach(([k, n]) => mk('unl', n, k, () => { H.unlock = k; draw(); }));
[['day', 'Day'], ['eve', 'Evening'], ['night', 'Night']].forEach(([k, n]) => mk('tod', n, k, () => { H.time = k; if (k !== 'night' && S.quiet) loadScen('idle'); draw(); }));
[360, 390, 430].forEach(w => mk('wid', w + ' px', w, () => { H.W = w; draw(); }));
$('rmc').onchange = e => { H.rm = e.target.checked; draw(); };
$('hotc').onchange = e => { H.hot = e.target.checked; draw(); };
[['Lbase', 'Base interior'], ['Lscene', 'Window scenery'], ['Lwx', 'Weather overlay'], ['Lfurn', 'Furniture'], ['Lpicnic', 'Picnic blanket'], ['Lbed', 'Cozy bedroom'], ['Llight', 'Lighting'], ['Lbobo', 'BOBO sprite'], ['Lfx', 'Effects'], ['Lhot', 'UI and hotspots']].forEach(([k, n]) => {
  const l = document.createElement('label'); l.innerHTML = '<input type="checkbox" checked> ' + n; l.querySelector('input').onchange = e => { H.hide[k] = !e.target.checked; draw(); }; $('layers').append(l);
});
document.addEventListener('click', e => { const t = e.target.closest('#phone [data-act]'); if (!t || t.dataset.dragged) return; act(t.dataset.act, t.dataset.ctx || state().ctx); });
/* drag the bowl or the cup onto BOBO (tapping does the same thing) */
let drag = null;
document.addEventListener('pointerdown', e => { const t = e.target.closest('#phone [data-feed]'); if (!t) return; e.preventDefault(); const src = t.closest('.room').querySelector('img[data-feed="' + t.dataset.feed + '"]'); const r = src.getBoundingClientRect(); const g = src.cloneNode(); g.className = 'px'; g.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;pointer-events:none;z-index:99'; document.body.append(g); drag = { g, kind: t.dataset.feed, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false, x0: e.clientX, y0: e.clientY }; });
document.addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 6) drag.moved = true; drag.g.style.left = (e.clientX - drag.dx) + 'px'; drag.g.style.top = (e.clientY - drag.dy) + 'px'; });
document.addEventListener('pointerup', e => { if (!drag) return; const d = drag; drag = null; d.g.remove(); const p = $('phone').querySelector('.petb').getBoundingClientRect(); const onPet = e.clientX > p.left && e.clientX < p.right && e.clientY > p.top && e.clientY < p.bottom; if (onPet || !d.moved) act(d.kind); });
document.addEventListener('click', e => { if (e.detail > 0 && e.target.closest('#phone [data-feed]')) e.stopImmediatePropagation(); }, true);
loadScen('meal');
