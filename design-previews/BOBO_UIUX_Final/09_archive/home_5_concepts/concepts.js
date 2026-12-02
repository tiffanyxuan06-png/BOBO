/* BOBO Home tab concepts · experimental preview (simulated) */
const u = n => n * 3 + 'px';
const $ = id => document.getElementById(id);

/* ---------- scenario state, shared by every concept ---------- */
const SCEN = {
  meal:   ['Morning · meal due', { rem: ['meal', 'water'], stress: 'steady' }],
  water:  ['Water due', { rem: ['water'], stress: 'relaxed' }],
  stress: ['Watch stress high', { rem: ['meal'], stress: 'high' }],
  sad:    ['You said: sad', { rem: ['meal'], mood: 'sad', inten: 4, stress: 'steady' }],
  lowhp:  ['Low HP 40%', { hp: 40, rem: ['water'], stress: 'steady' }],
  idle:   ['Calm idle', { stress: 'relaxed' }],
  nodata: ['No data', { stress: 'none' }],
  night:  ['Night · quiet hours', { quiet: true, rem: ['water'], stress: 'steady' }],
  rest:   ['Rest mode', { rest: true, hp: 40, stress: 'steady' }],
};
const BASE0 = { rem: [], mood: '', inten: 3, ack: false, stress: 'steady', moved: false, prompts: 0, stressAns: '', hp: 72, conv: false, tag: 'none', safety: false, rest: false, quiet: false };
let H = { scen: 'meal', unlock: 0, time: 'day', rm: false, lamp: true };
let S = {}, Q = {}, ov = null, ovT = 0, toastMsg = '', toastT = 0;
function loadScen(k) { H.scen = k; S = Object.assign({}, BASE0, { rem: [] }, JSON.parse(JSON.stringify(SCEN[k][1]))); Q = { meals: 0, water: 1, rest: 0, hugs: 1 }; ov = null; if (k === 'night') H.time = 'night'; else if (H.time === 'night') H.time = 'day'; draw(); }
const RM = () => H.rm || matchMedia('(prefers-reduced-motion: reduce)').matches;
function overlay(o, ms, after) { ov = o; clearTimeout(ovT); draw(); if (ms) ovT = setTimeout(() => { ov = null; if (after) after(); draw(); }, ms); }
function toast(m) { toastMsg = m; clearTimeout(toastT); draw(); toastT = setTimeout(() => { toastMsg = ''; draw(); }, 2600); }
const drop = k => { S.rem = S.rem.filter(x => x !== k); };
const gentle = () => difficult(S);
function celebrate(sub) { overlay(gentle() ? { e: 15, anim: 'squish', line: 'That counts. Proud of you ♡', sub } : { e: 31, anim: 'hop', line: 'Yay! You did it ♡', sub }, 2500); }

function act(a, ctx) {
  const r = (ov && ov.ctx) || ctx;
  if ((a === 'Done' && r === 'meal') || a === 'feed:meal') return overlay({ e: 11, anim: 'squish', line: 'Yum! You ate? Me too ♡', sub: 'Meal logged · +20 HP' }, 1600, () => { drop('meal'); Q.meals = 1; S.hp = Math.min(100, S.hp + 20); if (H.unlock < 1) { H.unlock = 1; celebrate('Picnic blanket unlocked!'); } else celebrate('Quest done: Eat a meal'); });
  if (a === 'Not yet') return overlay({ ctx: 'meal', e: 10, anim: 'squish', line: 'Busy or not hungry? Even a small snack later counts.', acts: ['Busy', 'Not hungry'] });
  if (a === 'Busy' && r === 'meal') return overlay({ e: 21, anim: 'hop', line: "Okay! I'll ask again in 30 minutes." }, 1500, () => drop('meal'));
  if (a === 'Not hungry') { drop('meal'); return overlay({ ctx: 'water', e: 12, anim: 'idle', line: 'Then a few sips of water with me?', acts: ['Done', 'Later'] }); }
  if ((a === 'Done' && r === 'water') || a === 'feed:water') return overlay({ e: 12, anim: 'squish', line: 'Gulp gulp… refreshing!', sub: 'Water logged · +10 HP' }, 1600, () => { drop('water'); Q.water = Math.min(4, Q.water + 1); S.hp = Math.min(100, S.hp + 10); draw(); });
  if (a === 'Later') return overlay({ e: 21, anim: 'hop', line: "Okay! I'll ask again later." }, 1400, () => { if (r) drop(r); });
  if (a === 'Calm') { S.mood = 'calm'; S.prompts++; return overlay({ e: 9, anim: 'idle', line: 'Calm it is. Your answer counts more than the watch.' }, 2000); }
  if (a === 'Busy') { S.stressAns = 'busy'; S.prompts++; return overlay({ e: 33, anim: 'idle', line: "Busy day! I'll keep things short." }, 2000); }
  if (a === 'Stressed') { S.mood = 'stressed'; S.inten = 3; S.prompts++; ov = null; return draw(); }
  if (a === 'Breathe with me') return overlay({ e: 9, anim: 'breathe', line: "In… 4 s. And out… 6 s. I'm breathing with you." }, 4000);
  if (a === 'Talk to BOBO' || a === 'Chat') return toast('Opens Chat (simulated)');
  if (a === 'Not now') { S.ack = true; return overlay({ e: 9, anim: 'idle', line: "Okay. I'm here whenever you want ♡" }, 1800); }
  if (a === 'Take a break' || a === 'rest') return overlay({ e: 9, anim: 'breathe', line: 'Ahh. A small break together.', sub: 'Rest logged · +10 HP' }, 2000, () => { S.hp = Math.min(100, S.hp + 10); Q.rest = 1; if (H.unlock === 1) { H.unlock = 2; celebrate('Cozy bedroom unlocked!'); } });
  if (a === 'Log a meal' || a === 'Log a snack') return act('feed:meal');
  if (a === 'Rest mode') { S.rest = true; return overlay({ e: 9, anim: 'breathe', line: 'Rest mode on. No HP loss while we rest.' }, 1800); }
  if (a === 'Check in') return overlay({ ctx: 'checkin', e: 3, anim: 'idle', line: 'How are you today? Tap a face.', acts: ['happy', 'calm', 'tired', 'sad', 'stressed', 'angry'] });
  if (['happy', 'calm', 'tired', 'sad', 'stressed', 'angry'].includes(a)) { S.mood = a; S.inten = 3; S.ack = false; ov = null; return draw(); }
  if (a === 'pet') { const e = [1, 5, 21][Math.floor(Math.random() * 3)]; return overlay({ e, anim: 'hop', line: ['Hehe, hi!', 'Oh! You found me.', 'Hi hi! I see you.'][[1, 5, 21].indexOf(e)] }, 1300); }
  if (a === 'window') return toast('Opens Body · watch stress ' + STRESS[S.stress].tag + ' · demo');
  if (a === 'lamp') { H.lamp = !H.lamp; return draw(); }
  if (a === 'lock1') return toast('🔒 Picnic blanket: log a meal to unlock it');
  if (a === 'lock2') return toast('🔒 Cozy bedroom: take a rest to unlock it');
  if (a === 'door') return hug();
  if (a === 'bell') return toast(S.rem.length + ' reminder(s) waiting · opens the reminder list');
  if (a === 'watch') return toast('Opens the Watch simulator (simulated)');
  if (a === 'help') return toast('Need help: opens support options and the crisis card');
  if (a === 'music') return toast('Music on / off');
  if (a === 'quest:meal') return act('feed:meal');
  if (a === 'quest:water') return act('feed:water');
  if (a === 'quest:rest') return act('rest');
  if (a === 'body') return act('window');
  if (a === 'drawer') { H.drawer = !H.drawer; return draw(); }
}
function hug() {
  Q.hugs = Math.min(Q.hugs + 1, 3);
  overlay(gentle() ? { e: 15, anim: 'squish', line: 'Jason sent you a hug ♡', sub: '+10 HP · hug ' + Q.hugs + ' of 3 today' } : { e: 20, anim: 'hop', line: 'Jason sent you a hug ♡', sub: '+10 HP · hug ' + Q.hugs + ' of 3 today' }, 2500);
}

/* ---------- shared pieces ---------- */
function state() {
  const R = resolve(S); const W = R.win;
  const o = ov || {};
  return { R, W, e: ov ? o.e : W.e, anim: ov ? o.anim : W.anim, line: ov ? o.line : W.line, sub: ov ? (o.sub || '') : (W.sub || ''), acts: ov ? (o.acts || []) : (W.acts || []), ctx: ov ? o.ctx : W.rem, night: H.time === 'night' || S.quiet, eve: H.time === 'eve' };
}
const skyKind = st => st.night ? 'night' : { none: 'none', relaxed: 'sunny', steady: 'steady', busy: 'busy', high: 'high' }[S.stress];
const img = (n, x, y, cls = '', act = '', extra = '') => { const [w, h] = SZ[n]; return '<img class="px prop ' + cls + '" src="art/' + n + '.png" style="left:' + u(x) + ';top:' + u(y) + ';width:' + u(w) + ';height:' + u(h) + '" alt=""' + (act ? ' data-act="' + act + '" role="button" tabindex="0"' : '') + extra + '>'; };
function win(x, y, st, cur) {
  const k = skyKind(st), gx = cur ? 6 : 2, wn = cur ? 'window_cur' : 'window';
  return '<div class="sky" style="left:' + u(x + gx) + ';top:' + u(y + 2) + ';width:' + u(28) + ';height:' + u(22) + '" data-act="window" role="button" aria-label="Window weather: ' + STRESS[S.stress].tag + '"><img class="px" src="art/sky_' + k + '.png">' + (k === 'steady' || k === 'sunny' ? '<img class="px cloud" src="art/cloud.png">' : '') + (k === 'high' ? '<div class="rain"></div>' : '') + '</div>' + img(wn, x, y, 'nohit') +
    '<div class="wtag" style="left:' + u(x + 12) + ';top:' + u(y + 29) + '">' + (S.stress === 'none' ? 'No watch data' : STRESS[S.stress].tag) + '<small>' + (S.stress === 'none' ? 'add or load demo' : 'watch score · demo') + '</small></div>';
}
function unlocks(p1, p2, m2) {
  let h = '';
  h += H.unlock >= 1 ? img('picnic', p1[0], p1[1], 'z1') : img('picnic_g', p1[0], p1[1], 'z1 ghost', 'lock1') + lockTag(p1[0] + 14, p1[1] + 3, 'Eat a meal');
  h += H.unlock >= 2 ? img('bed', p2[0], p2[1], '', 'rest') + img('moon', m2[0], m2[1], '', 'lamp') : img('bed_g', p2[0], p2[1], 'ghost', 'lock2') + img('moon_g', m2[0], m2[1], 'ghost', 'lock2') + lockTag(p2[0] + 12, p2[1] + 10, 'Take a rest');
  return h;
}
const lockTag = (x, y, t) => '<span class="lock" style="left:' + u(x) + ';top:' + u(y) + '">🔒 ' + t + '</span>';
function pet(st, cx, bottom, size) {
  return '<button class="petb" data-act="pet" aria-label="BOBO, ' + NAME[st.e] + '. Tap to say hi" style="left:' + (cx - size / 2) + 'px;top:' + (bottom - size) + 'px;width:' + size + 'px;height:' + size + 'px"><img class="px ' + (RM() || st.anim === 'still' ? '' : 'a-' + st.anim) + '" src="' + SP(st.e) + '" alt=""></button>' +
    (S.quiet && !ov ? '<img class="px fx zzz" src="art/zzz.png" style="left:' + (cx + size / 4) + 'px;top:' + (bottom - size - 6) + 'px;width:27px">' : '');
}
function bubble(st, cls, style) {
  return '<div class="bub ' + cls + '" style="' + style + '" aria-live="polite"><div class="bl">' + st.line + '</div>' + (st.sub ? '<div class="bs">' + st.sub + '</div>' : '') + (st.acts.length ? '<div class="ba">' + st.acts.map((a, i) => '<button class="chip sm' + (i === 0 ? ' p' : '') + '" data-act="' + a + '" data-ctx="' + (st.ctx || '') + '">' + a + '</button>').join('') + '</div>' : '') + '</div>';
}
function hp(compact) {
  const low = S.hp <= 40;
  return '<button class="hp' + (low ? ' low' : '') + (compact ? ' cmp' : '') + '" data-act="hpinfo" aria-label="HP ' + S.hp + ' percent, 3 revive stars"><span class="hrt">♥</span><span class="bar"><i style="width:' + S.hp + '%"></i></span><b>' + S.hp + '%</b>' + (compact ? '' : '<span class="stars">★★★</span>') + '</button>';
}
const bell = st => '<button class="ib" data-act="bell" aria-label="Reminders, ' + st.R.bell + ' waiting">🔔' + (st.R.bell ? '<span class="dot">' + st.R.bell + '</span>' : '') + '</button>';
const watchB = () => '<button class="ib" data-act="watch" aria-label="Watch simulator">⌚</button>';
const musicB = () => '<button class="ib" data-act="music" aria-label="Music">♪</button>';
const helpB = () => '<button class="help" data-act="help">♥ Need help</button>';
const nameLv = () => '<div class="nm"><b>BOBO</b><span class="lv">LV 1</span><span class="gro"><i style="width:40%"></i></span></div>';
function quests() {
  const qs = [['meal', 'Eat a meal', '+20 HP', Q.meals >= 1, '🍙', 'Meal'], ['water', 'Drink 4 glasses', Q.water + '/4 · +10 HP', Q.water >= 4, '💧', 'Water ' + Q.water + '/4'], ['rest', 'Take a 10-minute rest', '+10 HP', Q.rest >= 1, '🌙', 'Rest']];
  return qs;
}
const doneCount = () => quests().filter(q => q[3]).length;
const nav = () => '<nav class="nav"><span class="on">⌂<small>Home</small></span><span>💬<small>Chat</small></span><span>📔<small>Memories</small></span><span>🏝<small>Friends</small></span><span>☺<small>Me</small></span></nav>';
const toastEl = () => toastMsg ? '<div class="toast" role="status">' + toastMsg + '</div>' : '';
function nightFx(st, glow) {
  if (!st.night && !st.eve) return '';
  return '<div class="nightov ' + (st.eve ? 'eve' : '') + '"></div>' + (H.lamp && glow ? '<div class="glow" style="left:' + glow[0] + 'px;top:' + glow[1] + 'px"></div>' : '');
}
const dueFx = (st, k, x, y) => S.rem.includes(k) && st.R.win.rem === k && !st.night ? '<img class="px fx spk" src="art/sparkle.png" style="left:' + u(x) + ';top:' + u(y) + ';width:21px">' + (k === 'meal' ? '<img class="px fx steam" src="art/steam.png" style="left:' + u(x + 4) + ';top:' + u(y + 1) + ';width:15px">' : '') : '';

/* ---------- concept A · Cozy corner ---------- */
function cA(st) {
  return '<div class="top">' + nameLv() + musicB() + helpB() + '</div><div class="row2">' + hp() + bell(st) + watchB() + '</div>' +
    '<div class="room" style="height:300px"><img class="px bgimg" src="art/bg_a.png">' + win(5, 7, st, true) + img('shelf', 82, 4) + img('frame', 58, 10) + img('flamp', 104, 54, '', 'lamp') +
    img('stable', 6, 48, '', '', ' data-feed="meal"') + dueFx(st, 'meal', 8, 44) + unlocks([2, 82], [74, 62], [62, 74]) + img('rug', 30, 82, 'z0') + nightFx(st, [300, 150]) +
    pet(st, 165, 290, 132) + (st.acts.length > 3 || st.acts.join('').length > 24 ? bubble(st, 'wide', 'left:10px;top:10px;width:340px') : bubble(st, 'tl', 'left:144px;top:12px;width:208px')) + '<span class="hint" style="left:14px;top:210px">drag to feed</span></div>' +
    '<section class="today"><div class="th"><b>Today\'s tiny things</b><span class="pill">♡ ' + Q.hugs + (Q.hugs === 1 ? ' hug' : ' hugs') + '</span><span class="cnt">' + doneCount() + '/3</span></div><div class="notes">' + quests().map(q => '<button class="note' + (q[3] ? ' done' : '') + '" data-act="quest:' + q[0] + '"><span>' + q[4] + '</span><b>' + q[1] + '</b><small>' + q[2] + '</small></button>').join('') + '</div>' +
    '<div class="row3"><button class="chip" data-act="Check in">☺ Check in</button><button class="chip" data-act="log">＋ Log</button><button class="wx" data-act="body">📊 Weather report<small>' + STRESS[S.stress].tag + ' · demo</small></button></div></section>' + toastEl() + nav();
}
/* ---------- concept B · Full-bleed room ---------- */
function cB(st) {
  const qs = quests();
  return '<div class="room full"><img class="px bgimg" src="art/bg_b.png">' + img('bunting', 30, 28) + win(40, 40, st, true) + img('shelf', 4, 70) + img('frame', 96, 74) + img('flamp', 104, 128, '', 'lamp') + img('plant', 2, 140) +
    img('stable', 8, 156 + 4, '', '', ' data-feed="meal"') + dueFx(st, 'meal', 10, 155) + unlocks([4, 184], [70, 146], [60, 160]) + img('rug_sage', 34, 196, 'z0') + nightFx(st, [320, 400]) +
    pet(st, 190, 592, 168) + bubble(st, 'big', 'left:30px;top:' + (st.acts.length > 2 ? 226 : 262) + 'px;width:300px') + '</div>' +
    '<div class="hud"><div class="hl">' + nameLv() + hp(true) + '</div><div class="hr">' + bell(st) + watchB() + musicB() + '</div></div><div class="hud2">' + helpB() + '</div>' +
    '<div class="drawer' + (H.drawer ? ' open' : '') + '"><button class="grab" data-act="drawer" aria-expanded="' + !!H.drawer + '"><span></span>Today\'s tiny things · ' + doneCount() + '/3 · ♡ ' + Q.hugs + '</button><div class="dq">' + qs.map(q => '<button class="qc' + (q[3] ? ' done' : '') + '" data-act="quest:' + q[0] + '" aria-label="' + q[1] + '">' + q[4] + '<small>' + q[5] + '</small></button>').join('') + '<button class="qc" data-act="Check in">☺<small>Check in</small></button></div>' +
    (H.drawer ? '<div class="dfull">' + qs.map(q => '<div class="ql' + (q[3] ? ' done' : '') + '">' + q[4] + ' <b>' + q[1] + '</b> <small>' + q[2] + '</small></div>').join('') + '<button class="wx" data-act="body">📊 Weather report<small>' + STRESS[S.stress].tag + ' · demo</small></button></div>' : '') + '</div>' + toastEl() + nav();
}
/* ---------- concept C · Living objects + dialogue box ---------- */
function cC(st) {
  const due = S.rem.filter(k => k !== 'checkin');
  return '<div class="top">' + nameLv() + hp(true) + bell(st) + '</div>' +
    '<div class="room" style="height:360px"><img class="px bgimg" src="art/bg_c.png">' + win(8, 8, st, false) + img('door', 92, 20, '', 'door') + (Q.hugs ? img('letter', 96, 50, 'fx bob') : '') + img('shelf', 46, 10) + img('plant', 100, 86) +
    unlocks([62, 98], [14, 48], [4, 58]) +
    '<div class="objtag" style="left:' + u(12) + ';top:' + u(108) + '">Meal</div>' + img('bowl', 10, 100, '', '', ' data-feed="meal"') + dueFx(st, 'meal', 14, 94) +
    '<div class="objtag" style="left:' + u(32) + ';top:' + u(108) + '">Water</div>' + img('cup', 34, 96, '', '', ' data-feed="water"') + dueFx(st, 'water', 34, 90) +
    nightFx(st, [60, 160]) + pet(st, 200, 336, 150) + '</div>' +
    '<div class="dlg" aria-live="polite"><div class="dn">BOBO</div><div class="bl">' + st.line + '</div>' + (st.sub ? '<div class="bs">' + st.sub + '</div>' : '') + (st.acts.length ? '<div class="ba">' + st.acts.map((a, i) => '<button class="chip sm' + (i === 0 ? ' p' : '') + '" data-act="' + a + '" data-ctx="' + (st.ctx || '') + '">' + a + '</button>').join('') + '</div>' : '') + '<small class="tip">' + (due.length && !st.night ? 'Tip: drag the ' + (due[0] === 'meal' ? 'bowl' : due[0] === 'water' ? 'cup' : 'item') + ' to BOBO' : 'Tap things in the room') + '</small></div>' +
    '<div class="strip">' + quests().map(q => '<button class="sq' + (q[3] ? ' done' : '') + '" data-act="quest:' + q[0] + '">' + q[4] + ' ' + q[5] + '</button>').join('') + '<button class="sq" data-act="body">📊 ' + STRESS[S.stress].tag.split(' ')[0] + '</button></div>' + toastEl() + nav();
}
/* ---------- concept D · Dollhouse island ---------- */
function cD(st) {
  return '<div class="skyp ' + (st.eve ? 'eve' : skyKind(st)) + '"><img class="px cloud c1" src="art/cloud.png"><img class="px cloud c2" src="art/cloud.png"></div><div class="top glass">' + nameLv() + hp(true) + bell(st) + watchB() + '</div>' +
    bubble(st, 'float', 'left:22px;top:84px;width:316px') +
    '<div class="room dio" style="top:' + (st.acts.length > 2 ? 248 : 224) + 'px;height:360px;background:none"><img class="px bgimg" src="art/bg_d.png" style="height:360px">' + win(16, 18, st, false) + img('frame', 52, 16) + img('shelf', 74, 22) + img('tlamp', 98, 44, '', 'lamp') +
    img('stable', 14, 52, '', '', ' data-feed="meal"') + dueFx(st, 'meal', 16, 48) + unlocks([14, 80], [62, 56], [100, 66]) + nightFx(st, [300, 140]) + pet(st, 170, 284, 120) + img('fx_butterfly_px', 96, 100, 'fx fly') + '</div>' +
    '<div class="cards"><div class="qcard">' + quests().map(q => '<button class="ql2' + (q[3] ? ' done' : '') + '" data-act="quest:' + q[0] + '">' + q[4] + '<b>' + q[1] + '</b><small>' + q[2] + '</small></button>').join('') + '</div><div class="row3"><button class="chip" data-act="Check in">☺ Check in</button><button class="wx" data-act="body">📊 Weather<small>' + STRESS[S.stress].tag + ' · demo</small></button><button class="help sm" data-act="help">♥ Help</button></div></div>' + toastEl() + nav();
}
/* ---------- concept E · Polaroid + journal ---------- */
function cE(st) {
  return '<div class="top">' + nameLv() + hp(true) + bell(st) + '<button class="help" data-act="help" aria-label="Need help">♥ Help</button></div>' +
    '<div class="pola"><span class="tape"></span><div class="room" style="height:210px;width:312px;position:relative"><img class="px bgimg" src="art/bg_e.png">' + win(6, 6, st, false) + img('frame', 44, 8) + img('shelf', 66, 6) + unlocks([2, 50], [56, 36], [92, 50]) +
    img('bowl', 40, 58, '', '', ' data-feed="meal"') + dueFx(st, 'meal', 42, 52) + nightFx(st, [250, 90]) + pet(st, 150, 204, 108) + '</div><div class="cap">' + st.line + (st.sub ? ' <small>' + st.sub + '</small>' : '') + '</div>' + (st.acts.length ? '<div class="ba">' + st.acts.map((a, i) => '<button class="chip sm' + (i === 0 ? ' p' : '') + '" data-act="' + a + '" data-ctx="' + (st.ctx || '') + '">' + a + '</button>').join('') + '</div>' : '') + '</div>' +
    '<div class="page"><div class="ph">Today · Tue 1 Dec <span>' + doneCount() + '/3 · ♡ ' + Q.hugs + '</span></div>' + quests().map(q => '<button class="pl' + (q[3] ? ' done' : '') + '" data-act="quest:' + q[0] + '"><span class="box">' + (q[3] ? '✓' : '') + '</span>' + q[1] + ' <small>' + q[2] + '</small></button>').join('') +
    '<div class="moods">' + [[18, 'happy'], [9, 'calm'], [23, 'tired'], [25, 'sad'], [28, 'stressed'], [27, 'angry']].map(m => '<button data-act="' + m[1] + '" aria-label="' + m[1] + '"><img class="px" src="' + SP(m[0]) + '" alt=""></button>').join('') + '</div><button class="wx" data-act="body">📊 Weather report<small>' + STRESS[S.stress].tag + ' · demo</small></button></div>' + toastEl() + nav();
}

const CONCEPTS = [['A', 'Cozy corner', cA], ['B', 'Full-bleed room', cB], ['C', 'Living objects', cC], ['D', 'Dollhouse island', cD], ['E', 'Polaroid & journal', cE]];
function draw() {
  document.body.classList.toggle('rm', RM());
  const st = state();
  CONCEPTS.forEach(([id, , fn]) => { $('ph' + id).innerHTML = fn(st); $('ph' + id).className = 'phone c' + id + (st.night ? ' isnight' : ''); });
  $('trace').textContent = (ov ? 'Short feedback, then the resolver runs again' : st.W.rule) + ' · sprite ' + pad(st.e) + ' ' + NAME[st.e] + ' · ' + (RM() ? 'no motion' : st.anim);
  document.querySelectorAll('#scen .chip').forEach(b => b.classList.toggle('on', b.dataset.k === H.scen));
  document.querySelectorAll('#unl .chip').forEach(b => b.classList.toggle('on', +b.dataset.k === H.unlock));
  document.querySelectorAll('#tod .chip').forEach(b => b.classList.toggle('on', b.dataset.k === H.time));
}

/* ---------- controls and input ---------- */
Object.entries(SCEN).forEach(([k, [n]]) => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = n; b.dataset.k = k; b.onclick = () => loadScen(k); $('scen').append(b); });
[['♡ Hug arrives', hug], ['✓ Task done', () => celebrate('Quest done')]].forEach(([n, f]) => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = n; b.onclick = f; $('evts').append(b); });
[[0, 'Nothing unlocked'], [1, 'Picnic blanket'], [2, '+ Cozy bedroom']].forEach(([k, n]) => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = n; b.dataset.k = k; b.onclick = () => { H.unlock = k; draw(); }; $('unl').append(b); });
[['day', 'Day'], ['eve', 'Evening'], ['night', 'Night']].forEach(([k, n]) => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = n; b.dataset.k = k; b.onclick = () => { H.time = k; draw(); }; $('tod').append(b); });
$('rmc').onchange = e => { H.rm = e.target.checked; draw(); };
document.addEventListener('click', e => { const t = e.target.closest('[data-act]'); if (!t || t.dataset.dragged) return; act(t.dataset.act, t.dataset.ctx || (state().ctx)); });
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches('img[data-act]')) { e.preventDefault(); act(e.target.dataset.act); } });
/* drag to feed: drag the food or the cup onto BOBO */
let drag = null;
document.addEventListener('pointerdown', e => { const t = e.target.closest('[data-feed]'); if (!t) return; e.preventDefault(); const r = t.getBoundingClientRect(); const g = t.cloneNode(); g.className = 'px dragghost'; g.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;pointer-events:none;z-index:99'; document.body.append(g); drag = { t, g, dx: e.clientX - r.left, dy: e.clientY - r.top, kind: t.dataset.feed, moved: false }; });
document.addEventListener('pointermove', e => { if (!drag) return; drag.moved = true; drag.g.style.left = (e.clientX - drag.dx) + 'px'; drag.g.style.top = (e.clientY - drag.dy) + 'px'; });
document.addEventListener('pointerup', e => { if (!drag) return; const d = drag; drag = null; d.g.remove(); const ph = d.t.closest('.phone'); const p = ph && ph.querySelector('.petb'); if (p) { const r = p.getBoundingClientRect(); if (e.clientX > r.left && e.clientX < r.right && e.clientY > r.top && e.clientY < r.bottom) return act('feed:' + d.kind); } if (!d.moved) act('feed:' + d.kind); });
loadScen('meal');
