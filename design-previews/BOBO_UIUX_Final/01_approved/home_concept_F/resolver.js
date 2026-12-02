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

