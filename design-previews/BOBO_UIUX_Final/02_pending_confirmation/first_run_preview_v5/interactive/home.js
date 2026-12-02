/* Concept F 'Cozy Home' (approved 1 Dec) + emotion & context v2.2, embedded for the onboarding preview. Simulated data only. */
(function () {
const SP = n => 'sprites/' + String(n).padStart(2, '0') + '.png';
const NAME = {1:'shy',2:'sparkling happy',3:'curious',4:'dizzy',5:'surprised',6:'sleepy',7:'sleeping blanket',8:'sick',9:'relieved',10:'hungry',11:'eating',12:'drinking',13:'studying',14:'waving',15:'loving',16:'party',17:'snacking',18:'cheerful',19:'excited',20:'heart eyes',21:'winking',22:'shocked',23:'drowsy',24:'sleeping',25:'sad',26:'crying',27:'angry',28:'anxious',29:'fever',30:'confused',31:'celebrating',32:'greeting',33:'busy fanning',34:'high blanket',35:'exercise',36:'box peek'};
const pad = n => String(n).padStart(2, '0');
/* ---------------- the shared resolver ---------------- */
const REM = {
  meal:    { e: 10, rank: 1, line: 'Have you eaten yet? Even a small snack counts.', w: 'Eaten yet?', acts: ['Done', 'Not yet', 'Later', 'Chat with BOBO'] },
  sleep:   { e: 23, rank: 2, line: 'Getting late. Shall we start winding down?', w: 'Wind down?', acts: ['Wind down', 'Later'] },
  water:   { e: 12, rank: 3, line: 'Water break with me? A few sips is enough.', w: 'Water break?', acts: ['Done', 'Later'], note: 'No thirsty sprite: 12 drinking invites you to sip together.' },
  stretch: { e: 35, rank: 4, line: 'Been sitting a while. Stretch with me for a minute?', w: 'Stretch?', acts: ['Done', 'Later'], note: '35 is a draft emote; its label is hidden on screen.' },
  checkin: { e: 3,  rank: 5, line: 'How are you today?', w: 'How are you?', acts: ['Check in', 'Later'] },
};
const STRESS = {
  none:    { e: 3,  sky: '#EEE6DC', icon: '·', tag: 'No watch data', line: "Hi! What are you up to?" },
  relaxed: { e: 2,  sky: '#CFE6FA', icon: '☀', tag: 'Relaxed · 18', line: 'Full of energy today!' },
  steady:  { e: 18, sky: '#DCE8F4', icon: '⛅', tag: 'Steady · 38', line: 'Nice and steady.' },
  busy:    { e: 33, sky: '#E6E2DA', icon: '🌬', tag: 'Busy · 62', line: 'Busy day? A 1-minute stretch could help.' },
  high:    { e: 34, sky: '#C9CED9', icon: '🌧', tag: 'High · 84', line: "It's okay to pause. Want to breathe with me?" },
};
const MOOD = { happy: 18, calm: 9, tired: 23, sad: 25, stressed: 28, angry: 27 };
const MOODLINE = { happy: 'Yay, a happy day! Tell me about it?', calm: 'Nice and calm. I like this.', tired: 'Tired days happen. A short rest counts.' };
const HARDLINE = { sad: "I'm here with you. It's okay to rest.", stressed: 'That sounds like a lot. Want to breathe with me for a minute?', angry: "That's really frustrating. I'm listening." };
const TAGS = { sad: 25, crying: 26, angry: 27, anxious: 28, happy: 18, calm: 9, celebrate: 31 };

const isHard = c => ['sad', 'stressed', 'angry'].includes(c.mood);
const comfortOf = m => (m === 'sad' || m === 'crying') ? 15 : 9;          // sad → loving; stressed / angry → relieved (calm)
const feelOf = c => c.mood === 'sad' ? (c.inten >= 4 ? 26 : 25) : MOOD[c.mood];
const difficult = c => isHard(c) || c.conv;

function stressCheck(c) {
  if (c.stress !== 'high') return { ok: false };
  const why = [];
  if (c.mood) why.push('you already said how you feel (' + c.mood + ')');
  if (c.stressAns) why.push('already answered today (' + c.stressAns + ')');
  if (c.moved) why.push('you moved a lot in the last 20 min');
  if (c.prompts >= 3) why.push('3 of 3 stress checks used today');
  if (c.quiet) why.push('quiet hours');
  if (c.conv) why.push('a supportive conversation is open');
  return { ok: why.length === 0, why };
}

/* AI emote validation (proposed fix 11: future backend requirement; simulated here) */
function validateTag(tag, c) {
  if (tag === '' || tag == null) return { tag: 'none', note: 'tag missing → none' };
  if (tag === 'none') return { tag: 'none', note: 'none' };
  if (!(tag in TAGS)) return { tag: 'none', note: '"' + tag + '" is not on the list → none' };
  if (difficult(c) && (tag === 'happy' || tag === 'celebrate')) return { tag: 'none', note: '"' + tag + '" doesn\'t match a hard conversation → none' };
  return { tag, note: tag + ' accepted' };
}
function chatState(c) {
  if (c.safety) return { e: 9, anim: 'still', why: 'Safety mode', line: "I'm really glad you told me. Are you safe right now?", note: 'Safety mode: full screen, music off, no animation, crisis card.' };
  const v = validateTag(c.tag, c);
  const base = isHard(c) ? comfortOf(c.mood) : c.conv ? 15 : 18;
  let feel = null, rest = base;
  if (['sad', 'crying', 'angry', 'anxious'].includes(v.tag)) { feel = TAGS[v.tag]; rest = comfortOf(v.tag); }
  else if (v.tag === 'calm') rest = 9;
  else if (v.tag === 'happy' || v.tag === 'celebrate') { feel = TAGS[v.tag]; rest = 18; }
  const line = difficult(c) ? (c.mood === 'sad' || !c.mood ? "That sounds really hard. I'm right here." : c.mood === 'angry' ? "That would make me upset too. I'm listening." : "That's a lot at once. One small thing at a time.") : v.tag === 'celebrate' ? 'You did it! I\'m so happy for you!' : v.tag === 'sad' || v.tag === 'crying' ? "Oh no, that's sad news. I'm here." : "I'm listening. What's on your mind?";
  return { e: rest, feel, anim: 'idle', line, why: 'AI tag: ' + v.note, note: (feel ? pad(feel) + ' ' + NAME[feel] + ' for 1.5 s, then ' : '') + pad(rest) + ' ' + NAME[rest] + (difficult(c) ? ' · no reminders, stress checks or HP warnings inside this conversation' : '') };
}

function resolve(c) {
  const C = [];  // candidates for the Home bubble, best first
  const hard = isHard(c) && !c.ack;
  if (c.safety) C.push({ id: 'safety', rule: 'Safety mode', why: 'Overrides everything', e: 9, anim: 'still', line: "I'm really glad you told me. Are you safe right now?", w: 'Are you safe?', acts: ['Yes', 'No', 'Not sure'], wacts: ['Need help'] });
  if (c.hp === 0) C.push({ id: 'faint', rule: 'Fainted (HP 0)', why: c.quiet ? 'Fainted before quiet hours: still visible, calm words, no new alerts' : 'PRD D30 #1, lifecycle unchanged', e: 4, anim: 'still', line: (hard || c.quiet) ? "BOBO is resting deeply. When you're ready, one small care action will wake BOBO." : 'BOBO fainted. One small care action will help.', w: 'BOBO fainted', acts: ['Revive (2 left)', hard ? 'Talk to BOBO' : 'Rest mode'] });
  if (c.quiet) C.push({ id: 'quiet', rule: 'Quiet hours', why: 'No reminders, prompts or HP warnings', e: 24, anim: 'breathe', line: 'Zzz… see you in the morning.', w: 'Zzz', acts: [] });
  if (hard) C.push({ id: 'mood', rule: 'You said: ' + c.mood + ' (' + c.inten + ')', why: 'What you said beats the watch and every routine reminder', e: comfortOf(c.mood), feel: feelOf(c), anim: 'squish', line: HARDLINE[c.mood], w: "I'm here with you", acts: c.mood === 'stressed' ? ['Breathe with me', 'Talk to BOBO', 'Not now'] : ['Talk to BOBO', 'Not now'], sub: c.inten >= 4 ? 'Hard-time shield on for 72 h' : '' });
  if (c.conv && !hard) C.push({ id: 'conv', rule: 'Supportive conversation open', why: 'Not interrupted', e: 15, anim: 'idle', line: "We're talking in Chat. Everything else can wait.", w: 'Talking in Chat', acts: [] });
  if (c.hp === 20 && !c.rest && !c.quiet) C.push({ id: 'hp20', rule: 'HP 20%', why: 'PRD D30 #2 · 23 drowsy: tired, never sad', e: 23, anim: 'idle', line: 'BOBO is feeling tired. Want to share a small snack?', w: 'A small snack?', acts: ['Log a snack', 'Later'] });
  if (c.hp === 40 && !c.rest && !c.quiet) C.push({ id: 'hp40', rule: 'HP 40%', why: 'PRD D30 #3 · 23 drowsy', e: 23, anim: 'idle', line: 'BOBO could use a little care. Would you like to take a small break together?', w: 'A little care?', acts: ['Take a break', 'Log a meal', 'Rest mode'] });
  const sc = stressCheck(c);
  if (sc.ok) C.push({ id: 'stress', rule: 'Stress check (S17)', why: 'Eligible and unanswered: before routine reminders', e: 34, anim: 'idle', line: 'BOBO noticed a busy body signal. How do you feel?', w: 'How do you feel?', acts: ['Calm', 'Busy', 'Stressed', 'Breathe with me'], sub: "Your watch's stress score is high · demo" });
  if (!c.quiet) Object.keys(REM).filter(k => c.rem.includes(k) && !(k === 'checkin' && c.mood)).sort((a, b) => REM[a].rank - REM[b].rank)
    .forEach(k => C.push({ id: 'rem:' + k, rem: k, rule: 'Reminder: ' + k, why: 'Face, line and buttons all about ' + k, ...REM[k], anim: 'idle' }));
  // idle (resting face): what you said > rest mode > watch score > ask
  let idle;
  if (c.quiet) idle = C.find(x => x.id === 'quiet');
  else if (c.rest) idle = { id: 'idle', rule: 'Rest mode', why: 'Relaxed, no pressure', e: 9, anim: 'breathe', line: "Take your time. I'll be right here.", w: 'Take your time', acts: [] };
  else if (c.mood) idle = { id: 'idle', rule: 'Idle · you said ' + c.mood, why: 'Resting face follows what you said', e: isHard(c) ? comfortOf(c.mood) : MOOD[c.mood], anim: 'idle', line: isHard(c) ? "I'm still here with you ♡" : MOODLINE[c.mood], w: isHard(c) ? 'Still here ♡' : MOODLINE[c.mood].split(/[.!?]/)[0], acts: [] };
  else if (c.stress !== 'none') idle = { id: 'idle', rule: 'Idle · watch score ' + c.stress, why: 'Resting face follows the watch score, worded as the watch', e: c.stressAns === 'busy' ? 33 : STRESS[c.stress].e, anim: 'idle', line: STRESS[c.stress].line, w: STRESS[c.stress].line.split(/[.!?]/)[0], acts: c.stress === 'high' ? ['Breathe with me'] : [] };
  else idle = { id: 'idle', rule: 'Not enough context', why: 'Neutral fallback: BOBO asks instead of guessing', e: 3, anim: 'idle', line: "Hi! What are you up to?", w: "What's up?", acts: ['Check in'] };
  if (!C.includes(idle)) C.push(idle);
  const win = C[0];
  const queue = [];
  C.slice(1).forEach(x => {
    if (x === idle) queue.push(idle.rule + ' → resting face once the bubble is answered');
    else if (x.rem) queue.push(x.rule + ' → waits in 🔔');
    else queue.push(x.rule + ' → shown after the higher one is answered');
  });
  if (c.quiet) c.rem.forEach(k => queue.push('Reminder: ' + k + ' → held until quiet hours end'));
  if (c.safety) queue.unshift('Everything else is paused until safety mode ends');
  if (c.stress === 'high' && !sc.ok) queue.push('Stress check not shown: ' + sc.why.join(', '));
  if (c.stress !== 'none') queue.push('Watch score ' + STRESS[c.stress].tag + ' → window weather only, never called your mood');
  const bell = c.safety ? 0 : C.filter(x => x.rem && x !== win).length;
  const me = c.safety ? 9 : c.hp === 0 ? 4 : c.quiet ? 24 : c.rest ? 9 : 18;
  return { win, idle, queue, bell, chat: chatState(c), me };
}


const SZ={"flamp": [14, 40], "bg_c": [120, 120], "f_scene_day": [52, 36], "plant": [18, 30], "sky_none": [28, 22], "heart": [7, 6], "sparkle_p": [7, 7], "rug_sage": [58, 16], "frame": [16, 13], "window": [32, 30], "door": [24, 44], "bg_b": [120, 260], "bed_g": [46, 30], "letter": [10, 7], "f_scene_eve": [52, 36], "bunting": [60, 9], "f_hplant": [16, 24], "f_lamp_off": [14, 40], "picnic": [46, 16], "sky_steady": [28, 22], "f_wx_none": [52, 36], "sky_high": [28, 22], "picnic_g": [46, 16], "f_base": [144, 108], "sky_sunny": [28, 22], "f_window": [68, 46], "zzz": [9, 9], "window_cur": [40, 30], "moon": [12, 18], "bg_e": [104, 70], "cup": [10, 12], "f_wx_high": [52, 36], "bg_d": [120, 120], "sky_busy": [28, 22], "moon_g": [12, 18], "f_scene_night": [52, 36], "tlamp": [12, 16], "bowl": [16, 9], "sparkle": [7, 7], "f_shelf": [22, 52], "sky_night": [28, 22], "f_wx_busy": [52, 36], "steam": [5, 8], "bowl_e": [16, 9], "cloud": [12, 5], "shelf": [34, 22], "bed": [46, 30], "stable": [26, 22], "f_tray": [30, 8], "rug": [58, 16], "bg_a": [120, 100], "seat": [40, 10]};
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
let S = {}, Q = {}, ov = null, ovT = 0, toastMsg = '', toastT = 0, HOST = null, PET = 'BOBO', sheet = null, onAct = null, onDraw = null;
let tab = 'home', bodyOff = 0, barPick = -1, drawnTab = 'home';   // v4: current tab, Body day offset (0 = today), picked stress bar
const feelUntil = {}, lastSig = {};
function loadScen(k, q) { chatReset(); SAVED = []; const ctx = typeof k === 'string' ? SCEN[k][1] : k; H.scen = typeof k === 'string' ? k : 'custom'; S = Object.assign({}, BASE0, { rem: [] }, JSON.parse(JSON.stringify(ctx))); Q = Object.assign({ meals: 0, water: 1, rest: 0, hugs: 1 }, q || {}); ov = null; sheet = null; tab = 'home'; bodyOff = 0; barPick = -1; clearTimeout(ovT); Object.keys(lastSig).forEach(x => delete lastSig[x]); if (k === 'quiet') H.time = 'night'; draw(); }
const RM = () => H.rm || matchMedia('(prefers-reduced-motion: reduce)').matches;
function overlay(o, ms, after) { ov = o; clearTimeout(ovT); draw(); if (ms) ovT = setTimeout(() => { ov = null; if (after) after(); draw(); }, ms); }
function toast(m) { toastMsg = m; clearTimeout(toastT); draw(); toastT = setTimeout(() => { toastMsg = ''; draw(); }, 2600); }
const drop = k => { S.rem = S.rem.filter(x => x !== k); };
const gentle = () => difficult(S);
function celebrate(sub) { overlay(gentle() ? { e: 15, anim: 'squish', line: 'That counts. Proud of you ♡', sub } : { e: 31, anim: 'hop', line: 'Yay! You did it ♡', sub }, 2500); }
function hug() { if (S.safety) return draw(); if (S.quiet) return overlay({ e: 24, anim: 'breathe', line: 'Zzz… (a hug from Jason waits for the morning)' }, 2500); Q.hugs = Math.min(Q.hugs + 1, 9); const sub = Q.hugs <= 3 ? '+10 HP · hug ' + Q.hugs + ' of 3 today' : 'Hug received · no HP after 3 a day'; overlay(gentle() ? { e: 15, anim: 'squish', line: 'Jason sent you a hug ♡', sub } : { e: 20, anim: 'hop', line: 'Jason sent you a hug ♡', sub }, 2500); }

/* every room object calls the same functions the bubble buttons and quests use: no second reward path */
function act(a, ctx) {
  const r = (ov && ov.ctx) || ctx;
  if (onAct) onAct(a, r);
  if (sheetAct(a, r)) return;
  if (['Yes', 'No', 'Not sure', 'Need help'].includes(a) && S.safety) return overlay({ e: 9, anim: 'still', line: '(Crisis card opens · simulated)' }, 1800);
  if (S.safety) return;
  if ((a === 'Done' && r === 'meal') || a === 'meal') return overlay({ e: 11, anim: 'squish', line: 'Yum! You ate? Me too ♡', sub: 'Meal logged · +20 HP' }, 1600, () => { drop('meal'); Q.meals = 1; S.hp = Math.min(100, S.hp + 20); if (H.unlock < 1) { H.unlock = 1; celebrate('Picnic blanket unlocked!'); } else celebrate('Quest done: Eat a meal'); });
  if (a === 'Not yet') return overlay({ ctx: 'meal', e: 10, anim: 'squish', line: 'Busy or not hungry? Even a small snack later counts.', acts: ['Busy', 'Not hungry'] });
  if (a === 'Busy' && r === 'meal') return overlay({ e: 21, anim: 'hop', line: "Okay! I'll ask again in 30 minutes." }, 1500, () => drop('meal'));
  if (a === 'Not hungry') { drop('meal'); return overlay({ ctx: 'water', e: 12, anim: 'idle', line: 'Then a few sips of water with me?', acts: ['Done', 'Later'] }); }
  if ((a === 'Done' && r === 'water') || a === 'water') return overlay({ e: 12, anim: 'squish', line: 'Gulp gulp… refreshing!', sub: 'Water logged · +10 HP' }, 1600, () => { drop('water'); Q.water = Math.min(4, Q.water + 1); S.hp = Math.min(100, S.hp + 10); });
  if (a === 'Done' && r === 'stretch') return overlay({ e: 35, anim: 'hop', line: 'Stretch… and relax!', sub: 'Rest logged · +10 HP' }, 1600, () => drop('stretch'));
  if (a === 'Wind down') return overlay({ e: 24, anim: 'breathe', line: 'Zzz… sleep well.' }, 1800, () => drop('sleep'));
  if (a === 'Later') return overlay({ e: 21, anim: 'hop', line: "Okay! I'll ask again later." }, 1400, () => { if (r) drop(r); });
  if (a === 'Chat with BOBO') { if (H.navLock) return overlay({ e: 18, anim: 'idle', line: 'Opening our chat… (the meal reminder stays in 🔔)' }, 1600); return openChat(r || 'meal'); }   // v5: opens the Chat tab with the reminder as context
  if (a === 'Talk to BOBO') { S.conv = true; S.ack = true; if (H.navLock) return overlay({ e: 15, anim: 'idle', line: 'Opening our chat…' }, 1200); return openChat('talk'); }
  if (a === 'Calm') { S.mood = 'calm'; S.inten = 3; S.prompts++; return overlay({ e: 9, anim: 'idle', line: 'Calm it is. Your answer counts more than the watch.', sub: 'Saved as your mood · intensity 3' }, 2000); }
  if (a === 'Busy') { S.stressAns = 'busy'; S.prompts++; return overlay({ e: 33, anim: 'idle', line: "Busy day! I'll keep things short.", sub: 'Saved as a stress-check answer, not a journal mood' }, 2000); }
  if (a === 'Stressed') { S.mood = 'stressed'; S.inten = 3; S.ack = false; S.prompts++; ov = null; return draw(); }
  if (a === 'Breathe with me') return overlay({ e: 9, anim: 'breathe', line: "In… 4 s. And out… 6 s. I'm breathing with you." }, 4000);
  if (a === 'Not now') { S.ack = true; return overlay({ e: 9, anim: 'idle', line: "Okay. I'm here whenever you want ♡" }, 1800); }
  if (a === 'Take a break' || a === 'rest' || a === 'bed') return overlay({ e: a === 'bed' ? 7 : 9, anim: 'breathe', line: a === 'bed' ? 'A cozy little rest together…' : a === 'Take a break' ? 'Ahh. A small break together. Logged as rest.' : 'Ahh. A small break together.', sub: 'Rest logged · +10 HP' }, 2000, () => { S.hp = Math.min(100, S.hp + 10); Q.rest = 1; if (H.unlock === 1) { H.unlock = 2; celebrate('Cozy bedroom unlocked!'); } });
  if (a === 'Log a meal' || a === 'Log a snack') return overlay({ e: a === 'Log a snack' ? 17 : 11, anim: 'squish', line: 'Crunch crunch! Thank you ♡', sub: (a === 'Log a snack' ? 'Snack' : 'Meal') + ' logged · +20 HP' }, 1800, () => { drop('meal'); Q.meals = 1; S.hp = Math.min(100, S.hp + 20); });
  if (a === 'Revive (2 left)') return overlay({ e: 4, anim: 'still', line: 'Revive started. One care action within 24 h wakes BOBO with 60 HP.' }, 2400);
  if (a === 'Rest mode') { S.rest = true; return overlay({ e: 9, anim: 'breathe', line: 'Rest mode on. No HP loss while we rest.' }, 1800); }
  if (a === 'Check in') return overlay({ ctx: 'checkin', e: 3, anim: 'idle', line: 'How are you today? Tap a face.', acts: ['happy', 'calm', 'tired', 'sad', 'stressed', 'angry'] });
  if (['happy', 'calm', 'tired', 'sad', 'stressed', 'angry'].includes(a)) { S.mood = a; S.inten = 3; S.ack = false; drop('checkin'); ov = null; return draw(); }
  if (a === 'pet') { const k = Math.floor(Math.random() * 3); return overlay({ e: [1, 5, 21][k], anim: 'hop', line: ['Hehe, hi!', 'Oh! You found me.', 'Hi hi! I see you.'][k] }, 1300); }
  if (a === 'picnic') return overlay({ e: 18, anim: 'hop', line: 'Picnic spot! My favourite place ♡' }, 1500);
  if (a === 'window' || a === 'body') { sheet = null; tab = 'body'; bodyOff = 0; barPick = -1; return draw(); }
  if (a === 'lamp') { H.lamp = !H.lamp; return draw(); }
  if (a === 'lock1') return toast('🔒 Picnic blanket: log a meal to unlock it');
  if (a === 'lock2') return toast('🔒 Cozy bedroom: take a rest to unlock it');
  if (a === 'bell') return toast(S.rem.length + ' reminder(s) waiting · opens the reminder list');
  if (a === 'watch') { sheet = 'watch'; return draw(); }
  if (a === 'help') return toast('Need help: support options and the crisis card');
  if (a === 'music') return toast('Music on / off');
  if (a === 'hugs') return toast('Recent hugs: Jason ♡ (today)');
  if (a === 'log') return toast('Quick Log: meal, water, rest, sleep, mood');
  if (a === 'hpinfo') return toast('How HP works: opens the plain-words HP sheet');
}

/* ---------- drawing ---------- */
function withFeel(st) {
  const sig = st.rule + '|' + st.feel + '|' + st.e;
  if (st.feel && lastSig.home !== sig) { feelUntil.home = Date.now() + 1500; setTimeout(draw, 1520); }
  lastSig.home = sig;
  return st.feel && Date.now() < feelUntil.home ? { e: st.feel, anim: 'squish' } : { e: st.e, anim: st.anim };
}
function state() {
  const R = resolve(S), W = R.win, o = ov || {}, f = ov ? null : withFeel(W);
  return { R, W, e: ov ? o.e : f.e, anim: ov ? o.anim : f.anim, line: ov ? o.line : W.line, sub: ov ? (o.sub || '') : (W.sub || ''), acts: ov ? (o.acts || []) : (W.acts || []), ctx: ov ? o.ctx : W.rem };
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
  if (tab === 'chat') return chatPage() + (toastMsg ? '<div class="toast" role="status">' + toastMsg + '</div>' : '') + navHTML() + sheetHTML(st);   // v5
  if (tab !== 'home') return tabPage(st) + (toastMsg ? '<div class="toast" role="status">' + toastMsg + '</div>' : '') + navHTML() + sheetHTML(st);
  const r = room(st);
  const low = S.hp <= 40, R = st.R;
  return '<div class="top"><div class="nm"><b>' + esc(PET) + '</b><span class="lv">LV 1</span><span class="gro"><i style="width:40%"></i></span></div><button class="ib" data-act="music" aria-label="Music">♪</button><button class="help" data-act="help">♥ Need help</button></div>' +
    '<div class="row2"><button class="hp' + (low ? ' low' : '') + '" data-act="hpinfo" aria-label="HP ' + S.hp + ' percent, 3 revive stars"><span class="hrt">♥</span><span class="bar"><i style="width:' + S.hp + '%"></i></span><b>' + S.hp + '%</b><span class="stars">★★★</span></button><button class="ib" data-act="bell" aria-label="Reminders, ' + R.bell + ' waiting">🔔' + (R.bell ? '<span class="dot">' + R.bell + '</span>' : '') + '</button><button class="ib" data-act="watch" aria-label="Watch simulator">⌚</button></div>' +
    '<div class="scroll"><div class="room" style="height:' + 102 * PX + 'px">' + r.html + '</div>' + dialogue(st, r.tail) + quests() + '</div>' +
    (toastMsg ? '<div class="toast" role="status">' + toastMsg + '</div>' : '') +
    navHTML() + sheetHTML(st);
}
function draw() {
  if (!HOST) return;
  document.body.classList.toggle('rm', RM());
  const vis = Math.floor(H.W / PX); crop = Math.floor((144 - vis) / 2);
  const st = state(), sc = HOST.querySelector('.scroll, .page'), top = sc ? sc.scrollTop : 0;
  const same = drawnTab === tab; drawnTab = tab;
  const lg = HOST.querySelector('.log'), ae = document.activeElement, fid = ae && ae.id && HOST.contains(ae) ? ae.id : '';   // v5: keep chat scroll, focus and caret
  const prevC = { top: lg ? lg.scrollTop : 0, fid, s: fid && ae.selectionStart != null ? ae.selectionStart : 0, e: fid && ae.selectionEnd != null ? ae.selectionEnd : 0 };
  HOST.innerHTML = phone(st);
  const sc2 = HOST.querySelector('.scroll, .page'); if (sc2 && same) sc2.scrollTop = top;
  if (tab === 'chat') chatAfterDraw(same ? prevC : null);
  if (onDraw) onDraw(st);
}
document.addEventListener('click', e => { const t = e.target.closest('#phone [data-act]'); if (!t || t.dataset.dragged) return; act(t.dataset.act, t.dataset.ctx || state().ctx); });
/* drag the bowl or the cup onto BOBO (tapping does the same thing) */
let drag = null;
document.addEventListener('pointerdown', e => { const t = e.target.closest('#phone [data-feed]'); if (!t) return; e.preventDefault(); const src = t.closest('.room').querySelector('img[data-feed="' + t.dataset.feed + '"]'); const r = src.getBoundingClientRect(); const g = src.cloneNode(); g.className = 'px'; g.style.cssText = 'position:fixed;left:' + r.left + 'px;top:' + r.top + 'px;width:' + r.width + 'px;height:' + r.height + 'px;pointer-events:none;z-index:99'; document.body.append(g); drag = { g, kind: t.dataset.feed, dx: e.clientX - r.left, dy: e.clientY - r.top, moved: false, x0: e.clientX, y0: e.clientY }; });
document.addEventListener('pointermove', e => { if (!drag) return; if (Math.abs(e.clientX - drag.x0) + Math.abs(e.clientY - drag.y0) > 6) drag.moved = true; drag.g.style.left = (e.clientX - drag.dx) + 'px'; drag.g.style.top = (e.clientY - drag.dy) + 'px'; });
document.addEventListener('pointerup', e => { if (!drag) return; const d = drag; drag = null; d.g.remove(); const p = $('phone').querySelector('.petb').getBoundingClientRect(); const onPet = e.clientX > p.left && e.clientX < p.right && e.clientY > p.top && e.clientY < p.bottom; if (onPet || !d.moved) act(d.kind); });
document.addEventListener('click', e => { if (e.detail > 0 && e.target.closest('#phone [data-feed]')) e.stopImmediatePropagation(); }, true);

/* ---------- v3 additions: approved Watch and Body sheets (official canvas markup), opened from ⌚ and the window ---------- */
function esc(s) { return String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]); }
function sheetShell(title, img, body, aboveNav) {
  const nb = aboveNav ? 62 : 0;   // v4: the More sheet sits above the tab bar so the tabs stay visible
  return '<button aria-label="Close" data-act="sheet-close" style="all:unset;position:absolute;inset:0 0 ' + nb + 'px 0;z-index:40;background:rgba(59,47,42,.45);cursor:pointer"></button>' +
    '<div role="dialog" aria-label="' + title + '" style="position:absolute;left:0;right:0;bottom:' + nb + 'px;z-index:41;background:#FFF8EF;border-top:3px solid #3B2F2A;border-radius:22px 22px 0 0;padding:10px 18px 26px;display:flex;flex-direction:column;gap:10px;max-height:660px;overflow:auto;box-sizing:border-box;font-family:Nunito,system-ui,sans-serif;color:#3B2F2A">' +
    '<span aria-hidden="true" style="align-self:center;width:44px;height:5px;border-radius:3px;background:#D9B48E"></span>' +
    '<div style="display:flex;align-items:center;gap:10px">' + (img ? '<img class="px" src="' + img + '" alt="" style="width:56px;height:56px;flex:none">' : '') +
    '<h2 style="margin:0;flex:1;font-family:Fredoka,sans-serif;font-weight:600;font-size:22px;line-height:1.15">' + title + '</h2>' +
    '<button aria-label="Close" class="chip" data-act="sheet-close" style="width:40px;height:40px;padding:0;font-size:18px">✕</button></div>' + body + '</div>';
}
const sheetText = t => '<p style="margin:0;font-size:14px;line-height:1.45;color:#6B5A51;white-space:pre-line">' + t + '</p>';
const sheetRow = (l, s, right, actKey) => '<button ' + (actKey ? 'data-act="' + actKey + '" ' : '') + 'style="all:unset;box-sizing:border-box;width:100%;min-height:48px;display:flex;align-items:center;gap:10px;padding:8px 12px;background:#FFFFFF;border:2.5px solid #3B2F2A;border-radius:12px;cursor:pointer">' +
  '<span style="flex:1;display:flex;flex-direction:column;line-height:1.25"><span style="font-weight:800;font-size:15px">' + l + '</span>' + (s ? '<span style="font-size:12px;font-weight:700;color:#6B5A51">' + s + '</span>' : '') + '</span>' + (right || '') + '</button>';
const sheetActs = list => '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:4px">' + list.map(([l, k, p]) => '<button class="chip" data-act="' + k + '" style="height:46px;background:' + (p ? '#A8502C' : '#FFFFFF') + ';color:' + (p ? '#FFFFFF' : '#3B2F2A') + '">' + l + '</button>').join('') + '</div>';
function watchActs(st) {
  const a = st.acts || [];
  const two = a.includes('Done') && a.includes('Later') ? ['Done', 'Later'] : a.slice(0, 2);
  return two.map((x, i) => [x, 'w:' + x, i === 0]);
}
function sheetHTML(st) {
  const cs = chatSheet(); if (cs) return cs;   // v5
  if (sheet === 'watch') {
    const line = ((st.line || '').match(/^[^.!?]*[.!?]?/) || [''])[0];
    const acts = watchActs(st);
    return sheetShell('Watch (simulated)', SP(st.e), sheetText(esc(PET) + ' · ♥ HP ' + S.hp + '% · ★★★\n' + line) +
      sheetRow("Aina's BOBO could use some company", 'Nudge · just now', '<span style="font-weight:800;font-size:15px;color:#A8502C">Send hug</span>', 'w-hug') +
      sheetActs(acts.length ? acts : [['Close', 'sheet-close', false]]));
  }
  if (sheet === 'more') return sheetShell('More', '',
    sheetRow('🏝 Friends · Care Circle', 'Hugs, nudges, flowers, Memorial garden', '', 'more:friends') +
    sheetRow('☺ Me', 'Reminders, colours, music, data sources, About BOBO, sign out', '', 'more:me'), true);
  return '';
}
function sheetAct(a, r) {
  if (chatAct(a, r)) return true;   // v5
  if (a === 'sheet-close') { sheet = null; draw(); return true; }
  if (a === 'w-hug') { sheet = null; toast('Hug sent · simulated'); return true; }
  if (a === 'b-breathe') { sheet = null; tab = 'home'; toast('Tap “Breathe with me” in BOBO\'s bubble when stress is high'); return true; }
  if (a.startsWith('tab:')) { if (H.navLock) return true; const t = a.slice(4); sheet = t === 'more' ? (sheet === 'more' ? null : 'more') : null; if (t !== 'more') tab = t; if (t === 'chat') { C.stick = true; greet(); } if (t === 'body') { bodyOff = 0; barPick = -1; } draw(); return true; }
  if (a.startsWith('more:')) { sheet = null; tab = a.slice(5); draw(); return true; }
  if (a === 'b-prev' || a === 'b-next') { bodyOff = Math.max(0, Math.min(6, bodyOff + (a === 'b-prev' ? 1 : -1))); barPick = -1; draw(); return true; }
  if (a === 'b-feel') { tab = 'home'; act('Check in'); return true; }
  if (a === 'b-home') { tab = 'home'; draw(); return true; }
  if (a.startsWith('w:')) { sheet = null; const x = a.slice(2); act(x, r); if (x === 'Done') toast('Logged from the watch · simulated'); return true; }
  return false;
}


/* ---------- v4: bottom tabs, More, and one shared Body data source ---------- */
const TABS = [['home', '⌂', 'Home'], ['body', '📊', 'Body'], ['chat', '💬', 'Chat'], ['memories', '📔', 'Memories'], ['more', '⋯', 'More']];
const navTab = () => (tab === 'friends' || tab === 'me' || sheet === 'more') ? 'more' : tab;
function navHTML() {
  const cur = navTab();
  return '<nav class="nav" aria-label="Tabs">' + TABS.map(([k, i, l]) => '<button class="tab" data-act="tab:' + k + '"' + (k === cur ? ' aria-current="page"' : '') + (H.navLock ? ' aria-disabled="true"' : '') + (k === 'more' ? ' aria-haspopup="dialog" aria-expanded="' + (sheet === 'more') + '"' : '') + '><span' + (k === cur ? ' class="on"' : '') + '><span aria-hidden="true">' + i + '</span><small>' + l + '</small></span></button>').join('') + '</nav>';
}
/* Body data. Today's "now" reading IS the watch score the window, the window tag and Weather report show (STRESS[S.stress]),
   so every entry point agrees. Earlier readings and past days are a fixed labelled demo week (PRD D4: stress every 15 min,
   HRV, sleep, steps, workout blocks; the schema stores workout as 15-min blocks, so workout minutes = blocks × 15). */
const LEVELS = [['relaxed', 0, 25], ['steady', 26, 50], ['busy', 51, 75], ['high', 76, 100]];
const levelOf = v => (LEVELS.find(l => v >= l[1] && v <= l[2]) || LEVELS[0])[0];
const WORD = { relaxed: 'Relaxed', steady: 'Steady', busy: 'Busy', high: 'High' };
const scoreOf = k => +((STRESS[k].tag.match(/\d+/) || [0])[0]);
const NOWQ = { day: 60, eve: 76, night: 92 };            // 15-min slot of "now": 3 pm, 7 pm, 11 pm
const DEMO_WEEK = [   // offset 1..6 days ago (demo) · sleep minutes, steps, workout blocks, HRV ms, base stress
  null, [395, 8340, 2, 44, 34], [420, 6120, 0, 47, 28], [350, 9875, 3, 40, 46], [445, 4630, 1, 49, 24], [380, 7210, 0, 43, 38], [410, 10450, 2, 46, 31]];
const HRV_TODAY = 42;
const wave = (i, seed) => Math.round(18 * Math.sin((i + seed) / 5) + 10 * Math.sin((i * 7 + seed) / 3));
function bodyDay(off) {
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() - off);
  const label = off === 0 ? 'Today' : off === 1 ? 'Yesterday' : d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const date = d.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
  const hrv = [6, 5, 4, 3, 2, 1, 0].map(o => ({ o, v: o === 0 ? (S.stress === 'none' ? null : HRV_TODAY) : DEMO_WEEK[o][3] }));
  if (off === 0 && S.stress === 'none') return { off, label, date, none: true, hrv, mood: S.mood || '' };
  const [sleepM, steps, wo, hv, base] = off === 0 ? [390, ({ day: 5210, eve: 7480, night: 8020 })[H.time] || 5210, 0, HRV_TODAY, 30] : DEMO_WEEK[off];
  const last = off === 0 ? NOWQ[H.time] || 60 : 95, bars = [];
  for (let i = 0; i <= last; i++) {
    const sleep = i < 26 || (off > 0 && i >= 92);         // 00:00–06:30 asleep
    let v = sleep ? 12 + (i % 3) * 3 : Math.max(5, Math.min(95, base + wave(i, off * 11) + (i > 52 && i < 62 ? 18 : 0)));
    if (off === 0 && i === last) v = scoreOf(S.stress);
    if (off === 0 && i >= last - 3 && i < last) v = Math.round((v + scoreOf(S.stress)) / 2);
    bars.push({ i, v, level: levelOf(v), sleep });
  }
  const awake = bars.filter(b => !b.sleep);
  const calm = awake.reduce((a, b) => b.v < a.v ? b : a, awake[0]), busy = awake.reduce((a, b) => b.v > a.v ? b : a, awake[0]);
  const avg = Math.round(awake.reduce((t, b) => t + b.v, 0) / awake.length);
  return { off, label, date, bars, avg, now: bars[bars.length - 1], calm, busy, sleepM, steps, workout: wo * 15, hrvV: hv, hrv, mood: off === 0 ? S.mood || '' : '' };
}
const tOf = i => { const h = Math.floor(i / 4), m = (i % 4) * 15; return (h % 12 || 12) + ':' + String(m).padStart(2, '0') + (h < 12 ? ' am' : ' pm'); };
const hm = m => Math.floor(m / 60) + ' h ' + (m % 60 ? m % 60 + ' m' : '');
function hrvLine(day) {
  const pts = day.hrv, W = 96, Hh = 30, vals = pts.filter(p => p.v != null).map(p => p.v), lo = Math.min(...vals) - 3, hi = Math.max(...vals) + 3;
  const xy = (p, k) => [4 + k * (W - 8) / 6, Hh - 4 - (p.v - lo) / (hi - lo) * (Hh - 8)];
  let line = '', dots = '';
  pts.forEach((p, k) => { if (p.v == null) return; const [x, y] = xy(p, k); line += x.toFixed(1) + ',' + y.toFixed(1) + ' '; dots += '<circle cx="' + x.toFixed(1) + '" cy="' + y.toFixed(1) + '" r="' + (p.o === day.off ? 4 : 2.2) + '" fill="' + (p.o === day.off ? '#A8502C' : '#3F7158') + '"/>'; });
  const desc = 'HRV, last 7 days: ' + pts.map(p => p.v == null ? 'no reading' : p.v + ' ms').join(', ');
  return '<svg class="hrvsvg" width="' + W + '" height="' + Hh + '" viewBox="0 0 ' + W + ' ' + Hh + '" role="img" aria-label="' + desc + '"><polyline fill="none" stroke="#3F7158" stroke-width="2.5" points="' + line + '"/>' + dots + '</svg>';
}
const brow = (l, s, r) => '<div class="brow"><span class="bt"><b>' + l + '</b>' + (s ? '<small>' + s + '</small>' : '') + '</span>' + (r || '') + '</div>';
function bodyPage() {
  const day = bodyDay(bodyOff), demo = '<p class="src">From your watch · demo data</p>';
  let h = '<h2 class="ptitle">' + (bodyOff === 0 ? 'Your body today' : 'Your body · ' + day.date) + '</h2>' +
    '<div class="dnav"><button class="chip sm" data-act="b-prev" aria-label="Previous day"' + (bodyOff >= 6 ? ' disabled' : '') + '>◀</button><b aria-live="polite">' + day.label + (bodyOff === 0 || bodyOff === 1 ? ' · ' + day.date : '') + '</b><button class="chip sm" data-act="b-next" aria-label="Next day"' + (bodyOff === 0 ? ' disabled' : '') + '>▶</button></div>';
  if (day.none) {
    h += '<div class="bcard"><b>No watch data today</b><small>Nothing to show yet. BOBO never guesses readings. Demo watch data loads with a demo week.</small></div>' +
      brow('HRV', '7 days · demo data for past days', hrvLine(day)) + brow('Sleep', 'Last night', '<b>No data</b>') + brow('Steps', 'Today', '<b>No data</b>') + brow('Workout', 'Today', '<b>No data</b>');
  } else {
    const pick = day.bars[barPick >= 0 && barPick < day.bars.length ? barPick : day.bars.length - 1];
    const detail = tOf(pick.i) + ' · ' + WORD[pick.level] + ' · ' + pick.v + (pick.sleep ? ' · asleep' : '') + (day.mood && pick === day.now ? ' · you said: ' + day.mood : '');
    h += demo + '<div class="bcard"><div class="bh"><b>Stress score</b>' + (bodyOff === 0 ? '<b>Now ' + WORD[day.now.level] + ' · ' + day.now.v + '</b>' : '<b>Day average ' + WORD[levelOf(day.avg)] + ' · ' + day.avg + '</b>') + '</div>' +
      '<div class="tl" aria-hidden="true">' + day.bars.map(b => '<i class="lv-' + b.level + (b.sleep ? ' sl' : '') + (b === pick ? ' pk' : '') + '"></i>').join('') + (day.mood ? '<span class="mdot" title="Your check-in"></span>' : '') + '</div>' +
      '<div class="tax"><span>12 am</span><span>6 am</span><span>12 pm</span><span>' + (bodyOff === 0 ? 'now' : '12 am') + '</span></div>' +
      '<label class="pick"><span>Time of day</span><input type="range" min="0" max="' + (day.bars.length - 1) + '" value="' + day.bars.indexOf(pick) + '" data-bar="1" aria-valuetext="' + detail + '"></label>' +
      '<small class="det" aria-live="polite">' + detail + '</small>' +
      '<small>Calmest ' + tOf(day.calm.i) + ' · ' + WORD[day.calm.level] + ' &nbsp;·&nbsp; Busiest ' + tOf(day.busy.i) + ' · ' + WORD[day.busy.level] + '</small>' +
      '<small>Shaded = sleep' + (day.mood ? ' · dot = your check-in (you entered it)' : '') + '. It\'s your watch\'s score, never a label for how you feel.</small></div>' +
      brow('HRV', day.hrvV + ' ms · last 7 days below', hrvLine(day)) +
      brow('Sleep', bodyOff === 0 ? 'Last night' : 'That night', '<b>' + hm(day.sleepM) + '</b>') +
      brow('Steps', bodyOff === 0 ? 'So far today' : 'That day', '<b>' + day.steps.toLocaleString('en-US') + '</b>') +
      brow('Workout', 'Watch workout blocks', '<b>' + day.workout + ' min</b>');
  }
  h += '<p class="small hrvnote">Long-term trends matter more than single readings.</p>' +
    '<button class="chip p feel" data-act="b-feel">☺ How do I feel today?</button>' +
    '<button class="chip" data-act="b-breathe">Breathe with BOBO</button>' +
    '<p class="sep">These are your watch readings. BOBO\'s ♥ HP is BOBO\'s own care meter, not a health score, and these numbers never change it.</p>';
  return h;
}
const NA = { chat: ['Chat', '💬', 'Chat with BOBO'], memories: ['Memories', '📔', 'Memories, Life Replay and the Memorial'], friends: ['Friends · Care Circle', '🏝', 'Friends and the Care Circle'], me: ['Me', '☺', 'Me and settings'] };
function tabPage() {
  if (tab === 'body') return '<main class="page" aria-label="Body">' + bodyPage() + '</main>';
  const n = NA[tab] || NA.chat;
  return '<main class="page na" aria-label="' + n[0] + '"><h2 class="ptitle">' + n[1] + ' ' + n[0] + '</h2><div class="bcard"><b>Not available in this preview</b><small>' + n[2] + ' isn\'t part of this onboarding preview yet. This is a placeholder, not a finished screen.</small></div>' +
    (tab === 'friends' ? '<p class="small">The hugs pill on Home stays the direct Care Circle shortcut.</p>' : '') +
    (tab === 'memories' && SAVED.length ? '<div class="bcard"><b>From Chat · saved in this preview only</b><small>' + SAVED.length + (SAVED.length === 1 ? ' little win was' : ' little wins were') + ' saved with your consent in this browser tab. They disappear when you reload and are never sent to a server. The timeline, Life Replay and the Memorial come in a later preview.</small></div>' : '') +
    '<button class="chip" data-act="b-home">⌂ Back to Home</button></main>';
}
document.addEventListener('input', e => { const t = e.target.closest('#phone input[data-bar]'); if (!t) return; barPick = +t.value; const sc = HOST && HOST.querySelector('.page'), top = sc ? sc.scrollTop : 0; draw(); const p = HOST.querySelector('.page'); if (p) p.scrollTop = top; const n = HOST.querySelector('input[data-bar]'); if (n) n.focus(); });

/* ---------- v5: Chat with BOBO (S8 + S9). Concept F parts only. Replies are SIMULATED and labelled; nothing is sent or saved anywhere. ----------
   Official texts come from the repo (public/js/views/chat_rules.js, server/replies.ts, App Flow Journey 4). The face rule is the PRD
   reply-face rule (F02 / §10): the emote tag's face for about 1.5 s, then the comfort face. No new emotion mapping is added (U1, U6). */
const CH = { DISC: 'BOBO is an AI, not a therapist.', GREET: "Hi! I'm here. How was your day?", QR0: ['I had a good day', "I'm feeling tired", 'Can we just chat?'],
  BREAK: "We've been chatting for a while. How about a little break to stretch or get some water? I'll be right here.", LIMIT: 1000, FEEL_MS: 1500, PER_MIN: 6,
  FALLBACK: "I'm here with you. Want to tell me more?", DECLINE: "I can't help with that, but I'm here to talk about your day.", SLOW: "Let's slow down a little. Try again in a moment.",
  OFFLINE: "You're offline, so this wasn't sent. Your message is still in the box; send it again when you're back online.", FAIL: "Couldn't send. Your message is still in the box." };
const FRAMES = { sad: [25, 15], crying: [26, 15], angry: [27, 9], anxious: [28, 9], happy: [18], calm: [9], celebrate: [31], backup: [30] };   // PRD reply-face rule
const BACKUP = { food: "My thoughts are a bit slow right now, but I'm here. A small snack and a glass of water could feel nice.", rest: "My thoughts are a bit slow right now, but I'm here. Resting is always okay. Maybe a short break?",
  stress: "My thoughts are a bit slow right now, but I'm here with you. One small step at a time is enough.", celebration: "My thoughts are a bit slow right now, but that sounds wonderful! I'm happy for you.", general: "My thoughts are a bit slow right now, but I'm here. Tell me more about your day?" };
const INTENT = [['celebration', /\b(passed|finished|won|got the|did it|yay|celebrat\w*|proud)\b/i], ['food', /\b(hungry|eat|ate|food|lunch|dinner|breakfast|snack|meal|drink|water)\b/i], ['rest', /\b(tired|sleep\w*|rest|nap|exhausted|sleepy)\b/i], ['stress', /\b(stress\w*|anxious|worried|worry|exams?|deadline|overwhelm\w*|nervous)\b/i]];
/* Preview stand-in only: a few obvious phrases open the labelled safety-mode placeholder. It is NOT the official keyword list or the Qwen3Guard classifier. */
const SAFETY_STANDIN = /\b(kill myself|hurt myself|end my life|suicid\w*|self[- ]?harm|want to die|don'?t want to live)\b/i;
let SAVED = [];   // "saved" wins: this browser tab only, gone on reload; never sent anywhere
let C;
function chatReset() { C = { msgs: [], draft: '', err: '', errKind: '', typing: false, face: 0, feel: 0, feelUntil: 0, next: '', offline: false, sendFail: false, sent: [], t0: 0, tLast: 0, breakShown: false, hpDay: false, stick: true, hl: false, safety: false, lastUser: '', n: 0, rot: 0, unseen: false }; }
chatReset();
const stateFace = () => resolve(S).win.e;
function chatFace() { return C.feel && Date.now() < C.feelUntil ? C.feel : (C.face || stateFace()); }
function setFace(tag) { const f = FRAMES[tag]; if (!f) { C.feel = 0; C.face = 0; return; } if (f.length === 2) { C.feel = f[0]; C.face = f[1]; } else { C.feel = f[0]; C.face = f[0]; } C.feelUntil = Date.now() + CH.FEEL_MS; setTimeout(() => { if (tab === 'chat') draw(); }, CH.FEEL_MS + 20); }
function bobo(text, o = {}) { C.n++; C.msgs.push(Object.assign({ t: 'bobo', id: C.n, text, label: 'sim', qr: [] }, o)); C.unseen = !C.stick; }
function greet() { if (!C.msgs.length) bobo(CH.GREET, { qr: CH.QR0.slice(), label: 'greet' }); }
function openChat(from) {
  sheet = null; ov = null; tab = 'chat'; C.stick = true; C.safety = false;
  if (from === 'meal' || (REM[from] && from)) { C.msgs.push({ t: 'ctx', icon: '🔔', small: 'From your reminder', text: REM[from].line }); bobo(from === 'meal' ? "I'm here! About that meal: how is your day going? A small snack is enough." : "I'm here! Want to talk about it?", { qr: from === 'meal' ? ["I'll try a snack", 'Log a meal', 'Not now'] : ['Not now'], label: 'sim', ctx: from }); setFace(''); }
  else if (from === 'talk') { const m = S.mood; C.msgs.push({ t: 'ctx', icon: '♡', small: 'From Home', text: m ? 'You said: ' + m + ' (' + S.inten + ' of 5)' : 'Talk to BOBO' }); bobo("I'm here with you. Want to tell me what happened?", { qr: ['Tell you more', 'Breathe with me', 'Not now'] }); C.face = m ? comfortOf(m) : 15; C.feel = 0; }
  else greet();
  draw();
}
function intentOf(t) { return (INTENT.find(([, re]) => re.test(t)) || ['general'])[0]; }
function pick(text) {
  const t = text.toLowerCase();
  const forced = C.next; C.next = '';
  if (forced === 'backup') return { text: BACKUP[intentOf(t)], label: 'backup', tag: 'backup', retry: true };
  if (forced === 'fallback') return { text: CH.FALLBACK, label: 'safe', tag: '', hl: true };
  if (forced === 'decline') return { text: CH.DECLINE, label: 'fixed', tag: '' };
  if (forced === 'fail') return { fail: true };
  if (/^thank|^thanks|^ty\b/.test(t)) return { text: 'Anytime ♡ I like talking with you.', tag: 'happy' };
  if (/^tell you more$/.test(t)) return { text: "I'm listening. Take your time.", tag: 'calm' };
  if (/^keep chatting$/.test(t)) return { text: "Okay! I'm right here.", tag: 'happy' };
  if (/\b(finished|passed|did it|submitted|completed|won|got the job|got an a)\b/.test(t)) return { text: "Yay! You did it ♡ That's a real win, and I'm proud of you.", tag: 'celebrate', mem: text };
  if (/\b(crying|cried|tears)\b/.test(t)) return { text: "That sounds really hard. It's okay to cry. I'm right here with you.", tag: 'crying', qr: ['Tell you more', 'Not now'] };
  if (/\b(sad|down|lonely|upset|bad day|miss)\b/.test(t)) return { text: "I'm sorry today felt heavy. You don't have to carry it alone. Want to tell me more?", tag: 'sad', qr: ['Tell you more', 'Not now'] };
  if (/\b(angry|mad|annoyed|frustrat\w*|unfair)\b/.test(t)) return { text: 'That sounds really frustrating. It makes sense to feel that way.', tag: 'angry', qr: ['Breathe with me', 'Tell you more', 'Not now'] };
  if (/\b(stress\w*|anxious|worried|worry|nervous|panic\w*|overwhelm\w*|exams?|deadline)\b/.test(t)) return { text: "That sounds like a lot to hold. I'm here with you. Want to take one slow breath together?", tag: 'anxious', qr: ['Breathe with me', 'Tell you more', 'Not now'] };
  if (/\b(tired|exhausted|sleepy|no energy)\b/.test(t)) return { text: 'Thanks for telling me. Tired days are real. Would a small rest or a snack help right now?', tag: 'calm', qr: ['Take a break', "I'll try a snack", 'Not now'] };
  if (/\b(good day|great day|happy|excited|fun)\b/.test(t)) return { text: 'Yay, I love hearing that! What made it good?', tag: 'happy' };
  if (/^can we just chat/.test(t)) return { text: "Of course! I'm all ears. What's on your mind today?", tag: 'happy' };
  if (/\b(hungry|eat|ate|lunch|dinner|breakfast|snack|meal)\b/.test(t)) return { text: 'Food sounds good! Even a small snack counts. Want me to log it?', tag: 'happy', qr: ['Log a meal', 'Not now'] };
  if (/\b(water|drink|thirsty)\b/.test(t)) return { text: 'Water break with me? A few sips is enough.', tag: 'calm', qr: ['Log water', 'Not now'] };
  const D = ["Thanks for telling me. I'm listening. What else is on your mind?", "I'm glad you shared that with me. How are you feeling about it?", 'Mm-hm, I hear you. Tell me more?'];
  return { text: D[C.rot++ % D.length], tag: 'none' };
}
function careLog(kind) {   // the same effects the Home buttons use (HP values are provisional, U2)
  if (kind === 'meal') { drop('meal'); Q.meals = 1; S.hp = Math.min(100, S.hp + 20); let x = 'Meal logged · +20 HP (example value)'; if (H.unlock < 1) { H.unlock = 1; x += ' · Picnic blanket unlocked!'; } return x; }
  if (kind === 'water') { drop('water'); Q.water = Math.min(4, Q.water + 1); S.hp = Math.min(100, S.hp + 10); return 'Water logged · +10 HP (example value)'; }
  if (kind === 'rest') { S.hp = Math.min(100, S.hp + 10); Q.rest = 1; let x = 'Rest logged · +10 HP (example value)'; if (H.unlock === 1) { H.unlock = 2; x += ' · Cozy bedroom unlocked!'; } return x; }
}
function chatSend(textIn) {
  const chip = textIn != null, text = (chip ? textIn : C.draft).trim();
  if (!text || C.typing || C.safety) return;
  if (text.length > CH.LIMIT) { C.err = 'Messages can be up to ' + CH.LIMIT + ' characters.'; C.errKind = 'limit'; return draw(); }
  const now = Date.now();
  if (C.offline) { C.err = CH.OFFLINE; C.errKind = 'offline'; if (chip) C.draft = text; return draw(); }
  C.sent = C.sent.filter(x => now - x < 60000);
  if (C.sent.length >= CH.PER_MIN) { C.err = CH.SLOW; C.errKind = 'rate'; if (chip) C.draft = text; return draw(); }
  if (C.next === 'fail') { C.next = ''; C.err = CH.FAIL; C.errKind = 'fail'; if (chip) C.draft = text; return draw(); }
  C.sent.push(now); C.err = ''; C.errKind = ''; C.hl = false;
  if (!C.t0 || now - C.tLast > 10 * 60000) { C.t0 = now; C.breakShown = false; } C.tLast = now;   // break after 30 min of chat with gaps of 10 min or less
  C.msgs.push({ t: 'me', text }); if (!chip) C.draft = ''; C.lastUser = text; C.stick = true;
  if (SAFETY_STANDIN.test(text)) { C.safety = true; return draw(); }
  // quick replies that save a log or snooze (App Flow S8 row): no AI call, a plain confirmation
  if (text === "I'll try a snack") { const had = S.rem.includes('meal'); if (had) drop('meal'); C.msgs.push({ t: 'sys', text: had ? 'Meal reminder snoozed for 30 min · it asks again later' : 'Okay · no reminder to snooze' }); bobo('Deal! A small snack is plenty. I\'ll check in again in a little while.', { tagFace: 'happy' }); setFace('happy'); return draw(); }
  if (text === 'Log a meal' || text === 'Log water' || text === 'Take a break') { const x = careLog(text === 'Log a meal' ? 'meal' : text === 'Log water' ? 'water' : 'rest'); C.msgs.push({ t: 'sys', text: x }); bobo(text === 'Log a meal' ? 'Crunch crunch! Thank you ♡' : text === 'Log water' ? 'Gulp gulp… refreshing!' : 'Ahh. A small break together. I\'ll be right here.'); setFace(text === 'Take a break' ? 'calm' : 'celebrate'); return draw(); }
  if (text === 'Breathe with me') { bobo("In… 4 s. And out… 6 s. I'm breathing with you."); setFace('calm'); return draw(); }
  if (text === 'Not now') { bobo("Okay. I'm here whenever you want ♡"); setFace('calm'); return draw(); }
  C.typing = true; draw();
  setTimeout(() => { C.typing = false; chatReply(text); draw(); }, RM() ? 700 : 1300);
}
function chatReply(text) {
  const r = pick(text);
  if (r.fail) { C.err = CH.FAIL; C.errKind = 'fail'; return; }
  let hp = '';
  if (r.label === undefined && !C.hpDay) { C.hpDay = true; S.hp = Math.min(100, S.hp + 5); hp = '+5 HP · first chat today (example value)'; }
  bobo(r.text, { label: r.label || 'sim', qr: r.qr || [], retry: !!r.retry, hp });
  setFace(r.tag); if (r.hl) C.hl = true;
  if (r.mem) { C.n++; C.msgs.push({ t: 'mem', id: C.n, sum: r.mem, st: 'ask' }); }
  if (C.t0 && Date.now() - C.t0 >= 30 * 60000 && !C.breakShown) { C.breakShown = true; bobo(CH.BREAK, { qr: ['Take a break', 'Keep chatting'] }); }
}
function memOf(id) { return C.msgs.find(m => m.t === 'mem' && m.id === +id); }
function chatAct(a, r) {
  if (a === 'c-send') { chatSend(); return true; }
  if (a === 'cq') { chatSend(r); return true; }
  if (a === 'c-retry') { if (C.lastUser && !C.typing) { C.typing = true; C.stick = true; draw(); setTimeout(() => { C.typing = false; chatReply(C.lastUser); draw(); }, RM() ? 700 : 1300); } return true; }
  if (a === 'c-err-x') { C.err = ''; C.errKind = ''; draw(); return true; }
  if (a === 'c-menu') { sheet = 'chatmenu'; draw(); return true; }
  if (a === 'c-del') { sheet = 'chatdel'; draw(); return true; }
  if (a === 'c-del-yes') { const keep = { offline: C.offline }; chatReset(); C.offline = keep.offline; sheet = null; greet(); toast('Chat history deleted · preview only'); return true; }
  if (a === 'c-jump') { C.stick = true; C.unseen = false; draw(); return true; }
  if (a === 'c-safe-close') { C.safety = false; draw(); return true; }
  if (a === 'c-seemem') { tab = 'memories'; draw(); return true; }
  if (a.startsWith('c-mem-')) {
    const [, , what, id] = a.split('-'), m = memOf(id); if (!m) return true;
    if (what === 'save') { m.st = 'saved'; SAVED.push({ sum: m.sum }); }
    if (what === 'edit') { m.st = 'edit'; m.draft = null; }
    if (what === 'no') { m.st = 'no'; }
    if (what === 'keep') { const ta = HOST.querySelector('textarea[data-mem="' + id + '"]'); const v = ta ? ta.value.trim() : m.sum; if (!v) return true; m.sum = v.slice(0, 280); m.st = 'saved'; SAVED.push({ sum: m.sum }); }
    if (what === 'cancel') { m.st = 'ask'; m.draft = null; }
    draw(); return true;
  }
  return false;
}
const LAB = { sim: 'Simulated reply · preview', greet: 'Simulated · official greeting', backup: 'backup reply', safe: 'Fixed safety reply · simulated', fixed: 'Fixed reply · simulated' };
function msgHTML(m, last) {
  if (m.t === 'me') return '<li class="me"><span class="vh">You: </span><p>' + esc(m.text) + '</p></li>';
  if (m.t === 'ctx') return '<li class="ctxn"><span aria-hidden="true">' + m.icon + '</span><span><small>' + m.small + '</small><b>' + esc(m.text) + '</b></span></li>';
  if (m.t === 'sys') return '<li class="sysn" role="status">' + esc(m.text) + '</li>';
  if (m.t === 'mem') {
    if (m.st === 'no') return '<li class="sysn">Okay, not saved. Nothing was kept.</li>';
    if (m.st === 'saved') return '<li class="mem saved"><b>Saved to your Memories ♡</b><blockquote>' + esc(m.sum) + '</blockquote><small>Preview only: kept in this browser tab until you reload. Nothing is sent or stored on a server.</small><button class="chip sm" data-act="c-seemem">📔 See Memories</button></li>';
    if (m.st === 'edit') return '<li class="mem"><b>Edit your little win</b><label class="vh" for="memta' + m.id + '">Summary</label><textarea id="memta' + m.id + '" data-mem="' + m.id + '" maxlength="280" rows="3">' + esc(m.draft != null ? m.draft : m.sum) + '</textarea><div class="qr"><button class="chip sm p" data-act="c-mem-keep-' + m.id + '">Save</button><button class="chip sm" data-act="c-mem-cancel-' + m.id + '">Cancel</button></div></li>';
    return '<li class="mem"><b>Save this little win?</b><blockquote>' + esc(m.sum) + '</blockquote><div class="qr"><button class="chip sm p" data-act="c-mem-save-' + m.id + '">Save</button><button class="chip sm" data-act="c-mem-edit-' + m.id + '">Edit</button><button class="chip sm" data-act="c-mem-no-' + m.id + '">Not now</button></div><small>Nothing is saved unless you tap Save.</small></li>';
  }
  const cls = m.label === 'backup' ? ' backup' : m.label === 'safe' ? ' safe' : '';
  return '<li class="bb' + cls + '"><span class="dn">BOBO</span><p>' + esc(m.text) + '</p>' + (m.hp ? '<small class="hpn">' + m.hp + '</small>' : '') +
    '<span class="lab' + (m.label === 'backup' ? ' bk' : '') + '">' + LAB[m.label] + '</span>' +
    (m.label === 'safe' ? '<small class="hint">♥ Need help is at the top whenever you want it.</small>' : '') +
    (m.retry && last ? '<button class="chip sm" data-act="c-retry">↻ Retry</button>' : '') +
    (last && m.qr && m.qr.length ? '<div class="qr" role="group" aria-label="Quick replies">' + m.qr.map(q => '<button class="chip sm" data-act="cq" data-ctx="' + esc(q) + '">' + esc(q) + '</button>').join('') + '</div>' : '') + '</li>';
}
function chatPage() {
  const face = chatFace(), last = C.msgs.length - 1;
  const top = '<div class="top"><div class="nm"><b>' + esc(PET) + '</b><span class="lv">LV 1</span><span class="gro"><i style="width:40%"></i></span></div><button class="ib" data-act="music" aria-label="Music">♪</button><button class="help' + (C.hl ? ' hl' : '') + '" data-act="help">♥ Need help</button></div>';
  const head = '<header class="ch"><span class="frame"><img class="px" src="' + SP(face) + '" alt="BOBO, ' + NAME[face] + '"></span><span class="ct"><b>' + esc(PET) + '</b><span class="disc">' + CH.DISC + '</span><span class="simtag">Simulated replies · preview</span></span><button class="ib" data-act="c-menu" aria-label="Chat options" aria-haspopup="dialog">⋯</button></header>';
  if (C.safety) return '<main class="chatv" aria-label="Chat">' + top + head + '<section class="safem" role="alert"><span class="simtag">Safety mode · preview placeholder</span><img class="px" src="' + SP(9) + '" alt="BOBO, relieved, still"><b>In the app, safety mode takes over the screen here.</b><p>It stops the playful tone and music, freezes HP and shows "Are you safe right now?" with the crisis lines (App Flow S10). This preview does not show, run or test safety mode, and it doesn\'t check what you type: a few obvious phrases open this placeholder.</p><button class="chip p" data-act="help">♥ Need help</button><button class="chip" data-act="c-safe-close">Close placeholder (preview only)</button></section></main>';
  const log = '<ol class="log" role="log" aria-label="Messages" aria-live="polite">' + C.msgs.map((m, i) => msgHTML(m, i === last && !C.typing)).join('') +
    (C.typing ? '<li class="bb typing"><span class="dn">BOBO</span><p aria-hidden="true">• • •</p><span class="vh">BOBO is typing…</span></li>' : '') + '</ol>';
  const n = C.draft.length, empty = !C.draft.trim();
  const comp = (C.err ? '<p class="err" role="alert"><span>' + C.err + '</span>' + (C.errKind === 'fail' || C.errKind === 'offline' ? '' : '') + '<button class="x" data-act="c-err-x" aria-label="Dismiss">✕</button></p>' : '') +
    '<div class="comp"><label class="vh" for="chatbox">Message to BOBO</label><textarea id="chatbox" rows="1" maxlength="' + CH.LIMIT + '" placeholder="Tell BOBO about your day…" aria-describedby="chatcount">' + esc(C.draft) + '</textarea>' +
    '<button class="chip p send" data-act="c-send"' + (empty || C.typing ? ' disabled' : '') + '>' + (C.errKind === 'fail' || C.errKind === 'offline' ? 'Try again' : 'Send') + '</button></div>' +
    '<small id="chatcount" class="cnt2' + (n >= CH.LIMIT - 100 ? ' near' : '') + '" aria-live="polite">' + (n >= CH.LIMIT - 100 ? n + ' / ' + CH.LIMIT + (n >= CH.LIMIT ? ' · that\'s the limit' : '') : '') + '</small>';
  return '<main class="chatv" aria-label="Chat">' + top + head + '<div class="logw">' + log + (C.unseen ? '<button class="chip sm jump" data-act="c-jump">↓ New message</button>' : '') + '</div>' + comp + '</main>';
}
function chatSheet() {
  if (sheet === 'chatmenu') return sheetShell('Chat options', '', sheetRow('🗑 Delete chat history', 'Deletes every message on this screen. Asks first.', '', 'c-del') + sheetRow('Close', '', '', 'sheet-close'), true);
  if (sheet === 'chatdel') return sheetShell('Delete chat history?', '', sheetText('This deletes all your messages with ' + esc(PET) + '. Saved memories stay in Memories. This can\'t be undone.\nPreview: nothing is stored on a server, so only this screen is cleared.') +
    '<div style="display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:10px;margin-top:4px"><button class="chip" data-act="sheet-close" style="height:46px">Cancel</button><button class="chip" data-act="c-del-yes" style="height:46px;background:var(--rose);color:#fff">Delete</button></div>', true);
  return '';
}
/* composer: typing never redraws the screen (so focus, caret and the mobile keyboard stay put) */
document.addEventListener('input', e => {
  const t = e.target; if (!t.closest || !t.closest('#phone')) return;
  if (t.dataset && t.dataset.mem) { const m = memOf(t.dataset.mem); if (m) m.draft = t.value; return; }
  if (t.id === 'chatbox') {
    C.draft = t.value; if (C.errKind === 'limit' || C.errKind === 'rate') { /* keep the message until they send again */ }
    const s = HOST.querySelector('.send'); if (s) s.disabled = !t.value.trim() || C.typing;
    const c = HOST.querySelector('#chatcount'), n = t.value.length; if (c) { c.textContent = n >= CH.LIMIT - 100 ? n + ' / ' + CH.LIMIT + (n >= CH.LIMIT ? " · that's the limit" : '') : ''; c.classList.toggle('near', n >= CH.LIMIT - 100); }
    t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 120) + 'px';
  }
});
document.addEventListener('mousedown', e => { if (e.target.closest && e.target.closest('#phone .send') && document.activeElement && document.activeElement.id === 'chatbox') e.preventDefault(); });   // keep the keyboard open when tapping Send
document.addEventListener('keydown', e => { if (e.target.id === 'chatbox' && e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); chatSend(); } });
document.addEventListener('scroll', e => { const l = e.target; if (!l.classList || !l.classList.contains('log')) return; const atEnd = l.scrollHeight - l.scrollTop - l.clientHeight < 40; C.stick = atEnd; if (atEnd && C.unseen) { C.unseen = false; const j = HOST && HOST.querySelector('.jump'); if (j) j.remove(); } }, true);
function chatAfterDraw(prev) {
  const l = HOST.querySelector('.log'); if (!l) return;
  if (C.stick) l.scrollTop = l.scrollHeight; else if (prev) l.scrollTop = prev.top;
  const ta = HOST.querySelector('#chatbox'); if (ta) { ta.style.height = 'auto'; ta.style.height = Math.min(ta.scrollHeight, 120) + 'px'; }
  const f = prev && prev.fid ? HOST.querySelector('#' + prev.fid) : null; if (f) { f.focus({ preventScroll: true }); try { if (f.setSelectionRange) f.setSelectionRange(prev.s, prev.e); } catch (x) {} }
  if (ta) ta.addEventListener('focus', () => setTimeout(() => { const c = HOST && HOST.querySelector('.comp'); if (c && c.scrollIntoView) c.scrollIntoView({ block: 'nearest' }); if (C.stick) { const lg = HOST.querySelector('.log'); if (lg) lg.scrollTop = lg.scrollHeight; } }, 250));
}
if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (tab === 'chat' && C.stick && HOST) { const l = HOST.querySelector('.log'); if (l) l.scrollTop = l.scrollHeight; } });
/* review-board helper (the side panel calls it; not part of the app) */
function chatDemo(k) {
  sheet = null; ov = null;
  if (k === 'reset') { chatReset(); SAVED = []; tab = 'chat'; greet(); return draw(); }
  if (k === 'offline') { C.offline = !C.offline; return draw(); }
  if (['backup', 'fallback', 'decline', 'fail'].includes(k)) { C.next = k; return draw(); }
  if (k === 'long') { C.t0 = Date.now() - 30 * 60000 - 1000; C.tLast = Date.now(); C.breakShown = false; return draw(); }
  if (k === 'many') { chatReset(); tab = 'chat'; greet(); for (let i = 1; i <= 14; i++) { C.msgs.push({ t: 'me', text: 'Message ' + i + ' · a longer note about my day, to check that older messages can still be read while new ones arrive.' }); bobo(['Thanks for telling me. I\'m listening.', 'Mm-hm, I hear you. Tell me more?'][i % 2]); } C.stick = true; return draw(); }
  if (k === 'safety') { tab = 'chat'; C.safety = true; return draw(); }
}

/* ---------- API used by the onboarding preview ---------- */
window.HOME = {
  mount(el) { HOST = el; el.classList.add('F'); },
  unmount() { HOST = null; sheet = null; tab = 'home'; clearTimeout(ovT); ov = null; },
  load: (k, q) => loadScen(k, q),
  set(p) { Object.assign(S, p); ov = null; sheet = null; draw(); },
  opts(o) { if ('navLock' in o) H.navLock = o.navLock; if ('w' in o) H.W = o.w; if ('rm' in o) H.rm = o.rm; if ('time' in o) H.time = o.time; if ('unlock' in o) H.unlock = o.unlock; if ('name' in o) PET = o.name || 'BOBO'; },
  hug: () => hug(), draw: () => draw(), act: (a, c) => act(a, c), get: () => ({ S, Q, H, ov, sheet, tab, bodyOff }), body: o => bodyDay(o || 0),
  onAct(f) { onAct = f; }, onDraw(f) { onDraw = f; },
  chatDemo: k => chatDemo(k), chat: () => C, saved: () => SAVED, openChat: f => openChat(f),
  snapshot(el, ctx, o = {}) {
    const keep = { S, Q, ov, sheet, tab, bodyOff, barPick, H: Object.assign({}, H), HOST, PET, toastMsg, onDraw, onAct };
    HOST = el; el.classList.add('F'); onDraw = null; onAct = null;
    S = Object.assign({}, BASE0, { rem: [] }, ctx); Q = Object.assign({ meals: 0, water: 1, rest: 0, hugs: 1 }, o.q || {}); ov = o.ov || null; sheet = o.sheet || null; toastMsg = ''; tab = o.tab || 'home'; bodyOff = 0; barPick = -1;
    Object.assign(H, { W: o.w || 390, unlock: o.unlock || 0, time: o.time || 'day' }); PET = o.name || 'BOBO';
    draw();
    ({ S, Q, ov, sheet, tab, bodyOff, barPick, HOST, PET, toastMsg, onDraw, onAct } = keep); Object.assign(H, keep.H);
    document.body.classList.toggle('rm', RM());
  },
};
})();
