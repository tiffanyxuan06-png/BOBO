/* BOBO emotion & context · experimental preview v2 (simulated) */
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

/* ---------------- state ---------------- */
const BASE = { rem: [], mood: '', inten: 3, ack: false, stress: 'steady', moved: false, prompts: 0, stressAns: '', hp: 72, conv: false, tag: 'none', safety: false, rest: false, quiet: false };
const S = { ...BASE, rem: ['meal'], stress: 'busy', rm: false };
const $ = id => document.getElementById(id);
const RM = () => S.rm || matchMedia('(prefers-reduced-motion: reduce)').matches;

function setFace(box, n, anim) {
  const key = n + '|' + (RM() ? 'still' : anim);
  if (box.dataset.key === key) return;
  box.dataset.key = key;
  box.className = 'fbox';
  void box.offsetWidth;
  if (anim && anim !== 'still' && !RM()) box.classList.add('a-' + anim);
  const old = box.querySelector('img:last-child');
  if (old && old.dataset.n == n) return;
  const im = new Image(); im.className = 'px'; im.src = SP(n); im.alt = 'BOBO, ' + NAME[n]; im.dataset.n = n;
  if (!old || RM()) { box.replaceChildren(im); return; }
  im.style.opacity = 0; box.append(im);
  requestAnimationFrame(() => requestAnimationFrame(() => { im.style.opacity = 1; old.style.opacity = 0; }));
  setTimeout(() => old.remove(), 240);
}

/* overlays: short feedback after a tap or an event; when they end, the resolver runs again on the latest context */
let ov = null, ovT = 0, chatOv = null, chatT = 0;
function overlay(o, ms, after) {
  ov = o; clearTimeout(ovT); render();
  if (ms) ovT = setTimeout(() => { ov = null; if (after) after(); render(); }, ms);
}
function chatOverlay(o, ms) { chatOv = o; clearTimeout(chatT); render(); chatT = setTimeout(() => { chatOv = null; render(); }, ms); }
const feelUntil = {}, lastSig = {};
function withFeel(k, st) {
  const sig = st.rule + '|' + st.feel + '|' + st.e;
  if (st.feel && lastSig[k] !== sig) { feelUntil[k] = Date.now() + 1500; setTimeout(render, 1520); }
  lastSig[k] = sig;
  return st.feel && Date.now() < feelUntil[k] ? { e: st.feel, anim: 'squish' } : { e: st.e, anim: st.anim };
}

/* events */
let hugs = 0;
function hugArrives() {
  if (S.safety) return render();
  if (S.quiet) { overlay({ e: 24, anim: 'breathe', line: 'Zzz… (a hug from Jason waits for the morning)', acts: [] }, 2500); return; }
  const gentle = difficult(S);
  hugs = Math.min(hugs + 1, 9);
  const sub = hugs <= 3 ? '+10 HP · hug ' + hugs + ' of 3 today' : 'Hug received · no HP after 3 a day';
  overlay(gentle ? { e: 15, anim: 'squish', line: 'Jason sent you a hug ♡', sub, acts: [] } : { e: 20, anim: 'hop', line: 'Jason sent you a hug ♡', sub, acts: [] }, 2500);
  if (S.conv) chatOverlay({ toast: '♡ Jason sent you a hug · ' + sub }, 4000); else chatOverlay({ e: 20, anim: 'hop' }, 2500);
}
function taskDone(label) {
  if (S.safety) return render();
  const gentle = difficult(S);
  overlay(gentle ? { e: 15, anim: 'squish', line: 'That counts. Proud of you ♡', sub: label || 'Quest done · +10 growth', acts: [] } : { e: 31, anim: 'hop', line: 'Yay! You did it ♡', sub: label || 'Quest done · +10 growth', acts: [] }, 2500);
  if (!S.conv) chatOverlay({ e: gentle ? 15 : 31, anim: gentle ? 'squish' : 'hop' }, 2500);
}
function doneThenWater() { taskDone(); setTimeout(() => { if (!S.rem.includes('water')) S.rem.push('water'); sync(); render(); }, 1000); }
const drop = k => { S.rem = S.rem.filter(x => x !== k); sync(); };

function act(a, st) {
  const r = (ov && ov.ctx) || st.rem;
  if (a === 'Done' && r === 'meal') return overlay({ e: 11, anim: 'squish', line: 'Yum! You ate? Me too ♡', sub: 'Meal logged · +20 HP', acts: [] }, 1600, () => { drop('meal'); setTimeout(() => taskDone('Quest done: Eat a meal'), 0); });
  if (a === 'Not yet' && r === 'meal') return overlay({ ctx: 'meal', rule: 'Meal follow-up', e: 10, anim: 'squish', line: 'Busy or not hungry? Even a small snack later counts.', w: 'Busy or not hungry?', acts: ['Busy', 'Not hungry'] });
  if (a === 'Busy' && r === 'meal') return overlay({ e: 21, anim: 'hop', line: "Okay! I'll ask again in 30 minutes.", acts: [] }, 1600, () => drop('meal'));
  if (a === 'Not hungry') { drop('meal'); return overlay({ ctx: 'water', rule: 'Water follow-up', e: 12, anim: 'idle', line: 'Then a few sips of water with me?', w: 'A few sips?', acts: ['Done', 'Later'] }); }
  if (a === 'Done' && r === 'water') return overlay({ e: 12, anim: 'squish', line: 'Gulp gulp… refreshing!', sub: 'Water logged · +10 HP', acts: [] }, 1600, () => { drop('water'); setTimeout(() => taskDone('Water logged'), 0); });
  if (a === 'Done' && r === 'stretch') return overlay({ e: 35, anim: 'hop', line: 'Stretch… and relax!', sub: 'Rest logged · +10 HP', acts: [] }, 1600, () => drop('stretch'));
  if (a === 'Wind down') return overlay({ e: 24, anim: 'breathe', line: 'Zzz… sleep well.', acts: [] }, 1800, () => drop('sleep'));
  if (a === 'Later') return overlay({ e: 21, anim: 'hop', line: "Okay! I'll ask again later.", acts: [] }, 1400, () => { if (r) drop(r); });
  if (a === 'Check in') return overlay({ ctx: 'checkin', rule: 'Mood check-in', e: 3, anim: 'idle', line: 'How are you today? Tap a face.', w: 'How are you?', acts: ['happy', 'calm', 'tired', 'sad', 'stressed', 'angry'] });
  if (['happy', 'calm', 'tired', 'sad', 'stressed', 'angry'].includes(a)) { S.mood = a; S.inten = 3; S.ack = false; drop('checkin'); ov = null; sync(); return render(); }
  if (a === 'Calm') { S.mood = 'calm'; S.inten = 3; S.prompts++; sync(); return overlay({ e: 9, anim: 'idle', line: 'Calm it is. Your answer counts more than the watch.', sub: 'Saved as your mood · intensity 3', acts: [] }, 2000); }
  if (a === 'Busy') { S.stressAns = 'busy'; S.prompts++; sync(); return overlay({ e: 33, anim: 'idle', line: "Busy day! I'll keep things short.", sub: 'Saved as a stress-check answer, not a journal mood', acts: [] }, 2000); }
  if (a === 'Stressed') { S.mood = 'stressed'; S.inten = 3; S.ack = false; S.prompts++; sync(); ov = null; return render(); }
  if (a === 'Breathe with me') return overlay({ e: 9, anim: 'breathe', line: "In… 4 s. And out… 6 s. I'm breathing with you.", acts: [] }, 4000);
  if (a === 'Chat with BOBO') return overlay({ e: 18, anim: 'idle', line: 'Opening our chat… (the meal reminder stays in 🔔)', acts: [] }, 1600);
  if (a === 'Talk to BOBO') { S.conv = true; S.ack = true; sync(); return overlay({ e: 15, anim: 'idle', line: 'Opening our chat…', acts: [] }, 1200); }
  if (a === 'Not now') { S.ack = true; sync(); return overlay({ e: 9, anim: 'idle', line: "Okay. I'm here whenever you want ♡", acts: [] }, 1800); }
  if (a === 'Log a snack' || a === 'Log a meal') { const v = S.hp + 20; S.hp = v >= 60 ? 72 : v; sync(); return overlay({ e: a === 'Log a snack' ? 17 : 11, anim: 'squish', line: 'Crunch crunch! Thank you ♡', sub: (a === 'Log a snack' ? 'Snack' : 'Meal') + ' logged · +20 HP', acts: [] }, 1800); }
  if (a === 'Take a break') return overlay({ e: 9, anim: 'breathe', line: 'Ahh. A small break together. Logged as rest.', sub: 'Rest logged · +10 HP', acts: [] }, 2000, () => { S.hp = Math.min(S.hp + 10, 100); sync(); });
  if (a === 'Rest mode') { S.rest = true; sync(); return overlay({ e: 9, anim: 'breathe', line: 'Rest mode on. No HP loss while we rest.', acts: [] }, 1800); }
  if (a === 'Revive (2 left)') return overlay({ e: 4, anim: 'still', line: 'Revive started. One care action within 24 h wakes BOBO with 60 HP.', acts: [] }, 2400);
  if (['Yes', 'No', 'Not sure', 'Need help'].includes(a)) return overlay({ e: 9, anim: 'still', line: '(Crisis card opens · simulated)', acts: [] }, 1800);
}

function btn(label, kind, fn) { const b = document.createElement('button'); b.className = 'chip sm' + (kind ? ' ' + kind : ''); b.textContent = label; if (fn) b.onclick = fn; return b; }

/* ---------------- render ---------------- */
function render() {
  document.body.classList.toggle('rm', S.rm);
  const R = resolve(S); const W = R.win;
  const show = ov && !S.safety ? { ...W, ...ov, acts: ov.acts || [], sub: ov.sub || '', feel: null } : W;
  const f = ov && !S.safety ? { e: ov.e, anim: ov.anim } : withFeel('home', W);
  // Home
  const W2 = STRESS[S.stress];
  $('win').style.background = S.quiet ? '#3A3F66' : W2.sky; $('win').textContent = S.quiet ? '☾' : W2.icon;
  $('wtag').innerHTML = S.stress === 'none' ? 'No watch data<small>add or load demo</small>' : W2.tag + '<small>watch score · demo</small>';
  $('hpTag').textContent = 'HP ' + S.hp + '%'; $('hpTag').classList.toggle('low', S.hp <= 40);
  $('bell').textContent = '🔔 ' + R.bell;
  setFace($('fHome'), f.e, f.anim);
  $('bLine').textContent = show.line; $('bSub').textContent = show.sub || ''; $('bSub').style.display = show.sub ? 'block' : 'none';
  const ba = $('bActs'); ba.replaceChildren(...(show.acts || []).map((a, i) => btn(a, i === 0 ? 'p' : '', () => act(a, W))));
  // Watch: same state
  setFace($('fWatch'), f.e, 'still');
  $('wLine').textContent = ov && !S.safety ? (ov.w || ov.line.split(/[.!?]/)[0]) : W.w;
  const wa = $('wActs'); wa.replaceChildren();
  ((S.safety ? W.wacts : show.acts) || []).slice(0, 2).forEach((a, i) => { const b = document.createElement('button'); b.textContent = a; if (i) b.className = 's'; b.onclick = () => act(a, W); wa.append(b); });
  // Chat
  const ch = R.chat; let cf = withFeel('chat', { ...ch, rule: ch.why });
  if (chatOv && chatOv.e && !S.safety) cf = { e: chatOv.e, anim: chatOv.anim };
  setFace($('fChat'), cf.e, S.safety ? 'still' : cf.anim);
  $('cLine').textContent = ch.line; $('cNote').textContent = (S.safety ? '' : ch.why + ' · ') + ch.note;
  $('cToast').classList.toggle('hide', !(chatOv && chatOv.toast)); $('cToast').textContent = chatOv && chatOv.toast || '';
  // Body
  $('bodySky').style.background = W2.sky; $('bodySky').innerHTML = '<span style="font-size:26px">' + W2.icon + '</span>' + W2.tag + (S.stress === 'none' ? '' : ' · <span style="color:#3D6E96">demo</span>');
  $('bodyLine').textContent = S.mood ? 'You said: ' + S.mood + '. That counts more than the watch.' : S.stress === 'none' ? 'No watch data. Load the demo week, or just tell BOBO how you feel.' : "This is your watch's stress score, not your mood.";
  // Me
  setFace($('fMe'), R.me, 'still'); $('meLine').textContent = S.rest ? 'Rest mode on · HP paused' : 'Day 6 · LV 1';
  // Trace
  const cur = ov && !S.safety ? (ov.rule || 'Short feedback after your tap') + ' (then the resolver runs again)' : W.rule;
  $('trace').innerHTML = '<div><span class="win1">Shown: ' + cur + '</span> <span class="why">' + (ov ? '' : W.why) + '</span></div><div style="margin-top:4px">Sprite <b>' + pad(f.e) + ' ' + NAME[f.e] + '</b>' + (W.feel && !ov ? ' (after ' + pad(W.feel) + ' ' + NAME[W.feel] + ' for 1.5 s)' : '') + ' · animation <b>' + (RM() ? 'none (reduced motion)' : f.anim) + '</b></div>' + (W.note && !ov ? '<div class="why">' + W.note + '</div>' : '') + (R.queue.length ? '<div style="margin-top:6px"><b>Everything else:</b><ol>' + R.queue.map(x => '<li>' + x + '</li>').join('') + '</ol></div>' : '');
}
function sync() {
  ['mood', 'inten', 'stress', 'hp', 'tag', 'prompts'].forEach(k => $(k).value = S[k]);
  ['ack', 'moved', 'conv', 'safety', 'rest', 'quiet', 'rm'].forEach(k => $(k).checked = S[k]);
  document.querySelectorAll('#rem button').forEach(b => b.setAttribute('aria-pressed', S.rem.includes(b.dataset.k)));
}
function load(ctx) { const rm = S.rm; Object.assign(S, BASE, { rem: [] }, JSON.parse(JSON.stringify(ctx)), { rm }); ov = null; chatOv = null; Object.keys(lastSig).forEach(k => delete lastSig[k]); sync(); render(); }

/* ---------------- scenarios ---------------- */
const PRESETS = [
  ['Meal reminder', { rem: ['meal'] }],
  ['Water reminder', { rem: ['water'] }],
  ['Sleep reminder', { rem: ['sleep'] }],
  ['Stretch reminder', { rem: ['stretch'] }],
  ['Meal + water + stretch due', { rem: ['meal', 'water', 'stretch'] }],
  ['High stress + meal', { rem: ['meal'], stress: 'high' }],
  ['Sad + meal due', { rem: ['meal'], mood: 'sad', inten: 4 }],
  ['Low HP 20%', { hp: 20, rem: ['water'] }],
  ['Low HP in a supportive chat', { hp: 20, conv: true, mood: 'sad', inten: 3, ack: true, tag: 'sad' }],
  ['Supportive chat (hug test)', { conv: true, mood: 'sad', ack: true, tag: 'sad', rem: ['meal'] }],
  ['AI tag missing, hard chat', { conv: true, mood: 'stressed', ack: true, tag: '' }],
  ['AI tag invalid, normal chat', { tag: 'party' }],
  ['No data', { stress: 'none' }],
  ['Safety mode', { safety: true, rem: ['meal'], stress: 'high', mood: 'sad', inten: 5 }],
  ['Rest mode', { rest: true, hp: 40 }],
  ['Quiet hours', { quiet: true, rem: ['meal', 'water'], hp: 20 }],
  ['Fainted', { hp: 0, rem: ['meal'] }],
];
PRESETS.forEach(([n, p]) => $('presets').append(btn(n, '', () => load(p))));
$('events').append(btn('♡ Hug arrives', '', hugArrives), btn('✓ Task done', '', () => taskDone()), btn('✓ Done, then water becomes due', '', doneThenWater));
Object.keys(REM).forEach(k => { const b = btn(k, '', () => { S.rem = S.rem.includes(k) ? S.rem.filter(x => x !== k) : [...S.rem, k]; ov = null; sync(); render(); }); b.dataset.k = k; $('rem').append(b); });
['mood', 'stress', 'tag'].forEach(k => $(k).onchange = e => { S[k] = e.target.value; if (k === 'mood') S.ack = false; ov = null; render(); });
['inten', 'hp', 'prompts'].forEach(k => $(k).onchange = e => { S[k] = +e.target.value; ov = null; render(); });
['ack', 'moved', 'conv', 'safety', 'rest', 'quiet', 'rm'].forEach(k => $(k).onchange = e => { S[k] = e.target.checked; if (k !== 'rm') ov = null; document.querySelectorAll('.fbox').forEach(b => b.dataset.key = ''); render(); });
document.querySelectorAll('.tabs .chip').forEach(t => t.onclick = () => { document.querySelectorAll('.tabs .chip').forEach(x => x.classList.toggle('on', x === t)); ['sys', 'tests', 'ba', 'anim', 'map', 'fix'].forEach(id => $(id).classList.toggle('hide', id !== t.dataset.tab)); });

/* Memories polaroids: the confirmed mood picks the face */
[['The walk helped', 'Relieved', 9], ['Lunch with Aina', 'Happy', 18], ['Long night', 'Tired', 23]].forEach(([t, m, e]) => {
  const d = document.createElement('div'); d.className = 'p'; d.innerHTML = '<div class="fbox"><img class="px" src="' + SP(e) + '" alt="BOBO, ' + NAME[e] + '"></div>' + t + '<div class="small">' + m + ' → ' + pad(e) + '</div>'; $('pol').append(d);
});
/* Friends: sender 15, receiver 20, back to the friend's shared vibe */
const VIBE = 1; // Jason shares "cloudy"; his BOBO uses the face of his own shared vibe, never his health data
setFace($('fMine'), 18, 'idle'); setFace($('fJason'), VIBE, 'idle');
let fh = 0;
$('sendHug').onclick = () => { fh = Math.min(fh + 1, 3); $('hugNote').textContent = 'Hug ' + fh + ' of 3 today for Jason\'s BOBO (+10 HP each)'; setFace($('fMine'), 15, 'squish'); setFace($('fJason'), 20, 'hop'); setTimeout(() => { setFace($('fMine'), 18, 'idle'); setFace($('fJason'), VIBE, 'idle'); }, 2500); };

/* ---------------- conflict tests ---------------- */
const TESTS = [
  ['High stress + pending meal', { rem: ['meal'], stress: 'high' }, R => R.win.id === 'stress' && R.win.e === 34 && R.bell === 1, 'Stress check (34) wins; meal waits in 🔔'],
  ['… same, but moved in the last 20 min', { rem: ['meal'], stress: 'high', moved: true }, R => R.win.rem === 'meal' && R.win.e === 10, 'No stress check; meal reminder (10)'],
  ['… same, 3 of 3 checks used today', { rem: ['meal'], stress: 'high', prompts: 3 }, R => R.win.rem === 'meal', 'No stress check; meal reminder'],
  ['… same, during quiet hours', { rem: ['meal'], stress: 'high', quiet: true }, R => R.win.id === 'quiet' && R.win.acts.length === 0, 'BOBO sleeps (24); nothing asked'],
  ['… same, user already said "calm"', { rem: ['meal'], stress: 'high', mood: 'calm' }, R => R.win.rem === 'meal' && R.idle.e === 9, 'User mood wins over the watch: no check, resting face 09'],
  ['Sad while a meal reminder is due', { rem: ['meal'], mood: 'sad', inten: 4 }, R => R.win.id === 'mood' && R.win.feel === 26 && R.win.e === 15 && !R.win.acts.includes('Done'), '26 for 1.5 s → 15 comfort; no meal buttons; meal waits'],
  ['… after the comfort bubble is answered', { rem: ['meal'], mood: 'sad', inten: 4, ack: true }, R => R.win.rem === 'meal' && R.idle.e === 15, 'Meal returns; resting face stays 15, never cheerful'],
  ['Hug arrives during a supportive chat', { conv: true, mood: 'sad', ack: true, tag: 'sad' }, R => R.chat.e === 15 && difficult({ conv: true }), 'Chat face stays 15; hug is a quiet toast; Home shows 15, not 20'],
  ['Celebration ends, water now due', { rem: ['water'] }, R => R.win.rem === 'water' && R.win.e === 12, 'After 31 ends the resolver runs again → 12 water (not back to 31 or 18)'],
  ['Low HP 20% on its own', { hp: 20 }, R => R.win.id === 'hp20' && R.win.e === 23, '23 drowsy, gentle line; never 06, 25 or 26'],
  ['Low HP 20% in a supportive chat', { hp: 20, conv: true, mood: 'sad', ack: true, tag: 'sad' }, R => R.chat.e === 15 && !/HP|snack/.test(R.chat.line), 'Chat: comfort 15, no HP talk; HP warning waits on Home'],
  ['Low HP 20% while user is sad (Home)', { hp: 20, mood: 'sad' }, R => R.win.id === 'mood', 'Comfort first; HP warning shown after (open item A)'],
  ['AI tag missing in a hard chat', { conv: true, mood: 'stressed', ack: true, tag: '' }, R => R.chat.e === 9 && !R.chat.feel, 'Falls back to 09 calm, not 18 cheerful'],
  ['AI tag "celebrate" while user is sad', { mood: 'sad', tag: 'celebrate' }, R => R.chat.e === 15 && !R.chat.feel, 'Rejected → 15 comfort'],
  ['AI tag "party" (not on the list)', { tag: 'party' }, R => R.chat.e === 18 && !R.chat.feel, 'Becomes none → 18 in a normal chat'],
  ['AI tag "crying" in a normal chat', { tag: 'crying' }, R => R.chat.feel === 26 && R.chat.e === 15, '26 for 1.5 s, then comfort 15'],
  ['Safety mode with everything active', { safety: true, rem: ['meal'], stress: 'high', mood: 'sad', inten: 5, hp: 20 }, R => R.win.id === 'safety' && R.win.anim === 'still' && R.chat.e === 9 && R.me === 9, '09, no animation, on every screen'],
  ['Meal reminder has all four replies', { rem: ['meal'] }, R => ['Done', 'Not yet', 'Later', 'Chat with BOBO'].every(x => R.win.acts.includes(x)) && R.win.e === 10, 'Done · Not yet · Later · Chat with BOBO, face 10'],
  ['Several reminders at once', { rem: ['water', 'stretch', 'meal'] }, R => R.win.rem === 'meal' && R.bell === 2, 'One bubble (meal), 2 wait in 🔔'],
  ['No data at all', { stress: 'none' }, R => R.win.e === 3, '03 curious asks; nothing guessed'],
  ['HP 40% wording', { hp: 40 }, R => R.win.e === 23 && !/lonely|hungry/.test(R.win.line) && R.win.acts.includes('Take a break'), '23 drowsy; "could use a little care"; action matches (small break)'],
  ['Fainted before quiet hours', { hp: 0, quiet: true }, R => R.win.id === 'faint' && R.win.anim === 'still' && /resting deeply/.test(R.win.line), 'Still visible, calm words, no alarm'],
  ['Rest mode at HP 40%', { rest: true, hp: 40 }, R => R.win.e === 9 && R.win.id === 'idle', 'No HP warning (no HP loss in rest mode); 09 calm'],
];
(function runTests() {
  let pass = 0;
  const rows = TESTS.map(([name, ctx, check, expect], i) => {
    const c = Object.assign({}, BASE, { rem: [] }, ctx); let ok = false, got = '';
    try { const R = resolve(c); ok = !!check(R); got = 'Home ' + pad(R.win.e) + (R.win.feel ? ' (after ' + pad(R.win.feel) + ')' : '') + ' · ' + R.win.rule + ' · Chat ' + pad(R.chat.e) + (R.chat.feel ? ' (after ' + pad(R.chat.feel) + ')' : '') + ' · 🔔 ' + R.bell; } catch (e) { got = 'error: ' + e.message; }
    if (ok) pass++;
    return '<tr><td>' + (i + 1) + '</td><td><b>' + name + '</b></td><td>' + expect + '</td><td>' + got + '</td><td>' + (ok ? '<span class="ok">Pass</span>' : '<span class="no">Fail</span>') + '</td><td><button class="chip sm" data-t="' + i + '">Load</button></td></tr>';
  });
  $('testTable').innerHTML = '<tr><th>#</th><th>Conflict</th><th>Expected</th><th>Resolver result</th><th>Result</th><th></th></tr>' + rows.join('');
  $('testSum').textContent = pass + ' of ' + TESTS.length + ' pass';
  window.__tests = { pass, total: TESTS.length };
  document.querySelectorAll('#testTable [data-t]').forEach(b => b.onclick = () => { load(TESTS[+b.dataset.t][1]); document.querySelector('[data-tab=sys]').click(); });
})();
sync(); render();
