/* BOBO first-run preview v5 (built on v3/v4; simulated; nothing is saved). Home = approved Concept F, run live through home.js. */
const $ = id => document.getElementById(id);
const SP = n => 'sprites/' + String(n).padStart(2, '0') + '.png';
const W = { w: 390 }, H = { 360: 780, 390: 844, 430: 932 };
let S = { scr: 'welcome', step: 0, mode: 'signup', form: { user: '', email: '', pass: '', adult: false, pdpa: false }, si: { user: '', pass: '', err: '' }, name: 'BOBO', sound: false, p1done: false, acct: null, entered: '' };
const RM = () => $('rmc').checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
const needHelp = '<button class="nh" onclick="toast(\'Need help: support lines and the crisis card\')">♥ Need help</button>';
const EX = '<span class="tag t-sim">example value · not final</span>';
let toastT; function toast(m) { const t = document.createElement('div'); t.className = 'ptoast'; t.setAttribute('role', 'status'); t.textContent = m; $('phone').append(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2600); }
function wtoast(m) { $('wt').textContent = m; setTimeout(() => $('wt').textContent = '', 2000); }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function go(scr, step = 0) {
  stopStork();
  // a new account can only be created after Part 1, whichever screen the user came from
  if (scr === 'signup' && S.mode === 'signup' && !S.p1done) { scr = 'p1'; step = 0; setTimeout(() => toast('New accounts start with the quick tour'), 30); }
  if (scr === 'p2notice') S.p1done = true;
  S.scr = scr; S.step = step; S.entered = ''; draw();
}

/* ---------- tutorial: coach marks on the live Concept F Home (tutorial data, written nowhere) ---------- */
const MEAL = { rem: ['meal', 'water'], stress: 'steady' };
const P1 = [
  { f: 1, enter: () => { HOME.opts({ unlock: 0, name: 'BOBO' }); HOME.load(MEAL); }, sel: '.petb', t: 'Meet BOBO', p: 'This is a tutorial BOBO, not yours yet. It lives in this cozy room and feels your day with you.' },
  { f: 1, sel: '.dlg [data-act="Done"]', tap: a => a === 'Done' || a === 'meal', t: 'BOBO reminds you gently', p: 'BOBO asks one thing at a time. Tap <b>Done</b> when you\'ve eaten. You can also drag the bowl to BOBO.' },
  { f: 1, sel: '.hp', t: 'Caring for yourself cares for BOBO', p: 'Logging a meal refills BOBO\'s HP. ' + EX + '<br>When nothing is updated for a while, HP slowly goes down. Missing a login never costs HP.' },
  { f: 1, sel: '[data-act="Check in"]', tap: a => a === 'Check in', t: 'Tell BOBO how you feel', p: 'Check in once a day, and any time your mood changes. Tap <b>Check in</b>.' },
  { f: 1, sel: '.dlg', tap: a => ['happy', 'calm', 'tired', 'sad', 'stressed', 'angry'].includes(a), t: 'Pick a feeling', p: 'Choose how you feel right now. Any answer is okay.' },
  { f: 1, sel: '.petb', t: 'BOBO feels with you', p: 'BOBO feels it with you. On a hard day it stays close and never blames you.' },
  { f: 1, enter: () => HOME.hug(), sel: '[data-act="hugs"]', t: 'Friends can send hugs', p: 'Your Care Circle can send hugs and flowers. Your moods, chats and memories stay private.' },
  { f: 1, enter: () => HOME.set({ stress: 'high', mood: '', ack: false, stressAns: '', prompts: 0, rem: [] }), sel: '[data-act="window"]', t: 'Your watch shapes BOBO\'s day', p: 'The window shows your watch\'s stress score as weather. When it\'s high, BOBO asks how you feel. Your answer always counts more than the watch.' },
];
const P2 = [
  { f: 1, enter: () => { HOME.opts({ unlock: 0, name: 'BOBO' }); HOME.load({ hp: 40, stress: 'steady' }); }, sel: '.hp', t: 'A day with no care updates', p: 'A missing update doesn\'t mean you skipped anything. BOBO just gets a little tired. ' + EX },
  { f: 1, enter: () => HOME.set({ hp: 20 }), sel: '.dlg', t: 'A little longer', p: 'BOBO is tired. One small care action, like logging a snack, helps. ' + EX },
  { card: 'faint' }, { card: 'revived' }, { card: 'goodbye' },
  { img: 'memorial_after', spot: [12, 672, 217, 56], t: 'The Memorial', p: 'A tomb stays in your Memorial garden. Friends can send flowers once a day. The cause is never shown to them.' },
];
function coachCard(st, part, i, n) {
  return '<div class="card"><span class="demo">Tutorial · demo data</span> <span class="small">Part ' + part + (part === 1 ? ' · required' : '') + '</span><h3>' + st.t + '</h3><p>' + st.p + '</p>' +
    '<div class="crow"><div class="dots">' + Array.from({ length: n }, (_, j) => '<i class="' + (j === i ? 'on' : '') + '"></i>').join('') + '</div>' +
    (st.tap ? '<span class="hint">Tap the glowing spot</span>' : '<button class="chip p sm" onclick="next()">' + (part === 1 && i === n - 1 ? 'Continue' : part === 2 && i === n - 1 ? 'Finish tour' : 'Next') + '</button>') + '</div>' +
    (part === 2 ? '<div style="text-align:right;margin-top:4px"><button class="link" onclick="go(\'signup\')">Skip the rest</button></div>' : '') + '</div>';
}
function tourStep() { return S.scr === 'p1' ? [P1[S.step], 1, P1.length] : S.scr === 'p2' ? [P2[S.step], 2, P2.length] : [null]; }
function placeCoach() {
  const [st] = tourStep(), host = $('fhost'), layer = $('coachL');
  if (!st || !st.f || !host || !layer) return;
  const ph = $('phone'), t = host.querySelector(st.sel), sc = host.querySelector('.scroll');
  let box = '';
  if (t) {
    if (sc && sc.contains(t)) { const tr = t.getBoundingClientRect(), sr = sc.getBoundingClientRect(); if (tr.top < sr.top + 8) sc.scrollTop -= sr.top + 8 - tr.top; else if (tr.bottom > sr.bottom - 8) sc.scrollTop += tr.bottom - sr.bottom + 8; }
    const r = t.getBoundingClientRect(), p = ph.getBoundingClientRect(), pad = 5;
    const x = r.left - p.left - 3 - pad, y = r.top - p.top - 3 - pad, w = r.width + pad * 2, h = r.height + pad * 2;
    box = '<div class="dim" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px"></div>' + (st.tap ? '<div class="ring" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px"></div>' : '');
    layer.dataset.low = (r.top + r.height / 2 - p.top) > ph.clientHeight * 0.5 ? '1' : '';
  }
  const low = layer.dataset.low === '1';
  layer.querySelector('.boxes').innerHTML = box;
  layer.querySelector('.blocker').style.display = st.tap ? 'none' : 'block';
  const c = layer.querySelector('.coach'); c.style.top = low ? '10px' : 'auto'; c.style.bottom = low ? 'auto' : '10px';
}
function renderF(st, part, i, n) {
  const ph = $('phone');
  if (!$('fhost') || !$('coachL')) { ph.innerHTML = '<div id="fhost"></div><div id="coachL"><div class="boxes"></div><div class="blocker"></div><div class="coach"></div></div>'; HOME.mount($('fhost')); }
  HOME.opts({ w: W.w, rm: RM(), navLock: true });
  $('coachL').querySelector('.coach').innerHTML = coachCard(st, part, i, n);
  const key = S.scr + S.step;
  if (S.entered !== key) { S.entered = key; if (st.enter) st.enter(); else HOME.draw(); } else HOME.draw();
}
function staticCoach(st, part, i, n) {   // the Memorial step (Memories is unchanged, so its approved screenshot is still current)
  const k = W.w / 390, [x, y, w, h] = st.spot.map(v => v * k);
  return '<img class="shot" src="shots/' + st.img + '.png" alt="Memories, Memorial garden, tutorial data"><div class="dim" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px"></div>' +
    '<div class="coach" style="top:10px">' + coachCard(st, part, i, n) + '</div>';
}
function card2(kind) {
  const skip = '<button class="link" onclick="go(\'signup\')">Skip the rest</button>';
  const hdr = '<span class="demo">Tutorial · demo data</span> <span class="small">Part 2</span>';
  if (kind === 'faint') return '<div class="center">' + hdr + '<img class="px" src="' + SP(4) + '" alt="BOBO fainted" style="width:160px"><h2 class="ttl" style="font-size:24px">BOBO fainted</h2><p class="lead">Use a revive star, then do one small care action, and BOBO wakes up.</p><p class="small" style="margin:0">Stars, time limit and wake-up HP: ' + EX + '</p><div class="btns"><button class="chip p" onclick="next()">Revive</button></div>' + skip + '</div>';
  if (kind === 'revived') return '<div class="center">' + hdr + '<img class="px" src="' + SP(18) + '" alt="BOBO cheerful" style="width:160px"><h2 class="ttl" style="font-size:24px">BOBO is back ♡</h2><p class="lead">If BOBO isn\'t cared for after a revive, or no stars are left, BOBO passes away.</p><p class="small" style="margin:0">Revive rules ' + EX + '</p><div class="btns"><button class="chip p" onclick="next()">Next</button></div>' + skip + '</div>';
  if (kind === 'goodbye') return '<div class="center">' + hdr + '<div style="width:120px;height:120px;border:4px solid #B9926B;background:#FFF8EF;border-radius:6px;padding:6px"><img class="px" src="' + SP(9) + '" alt="Memorial photo of BOBO" style="width:100%"></div><h2 class="ttl" style="font-size:22px">BOBO\'s journey has ended</h2><p class="lead">Thank you for caring for BOBO. Its memory stays in your Memorial.</p><div class="card" style="text-align:left;max-width:320px;width:100%"><b>How are you doing?</b><div class="small" style="margin-top:2px">It\'s okay to feel sad. Need help is always at the top.</div></div><div class="btns"><button class="chip p" onclick="next()">Visit the Memorial</button></div>' + skip + '</div>';
}
function next() {
  if (S.scr === 'p1') { if (S.step < P1.length - 1) { S.step++; draw(); } else go('p2notice'); return; }
  if (S.scr === 'p2') { if (S.step < P2.length - 1) { S.step++; draw(); } else go('signup'); }
}
HOME.onAct(a => { const [st] = tourStep(); if (st && st.f && st.tap && st.tap(a)) setTimeout(next, 60); });
HOME.onDraw(() => { if ($('coachL')) requestAnimationFrame(placeCoach); });

/* ---------- screens ---------- */
const STORY = 'In a distant, magical kingdom in the sky, storks deliver newborn BOBOs to the people waiting for them. One is waiting for you.';
function welcome() {
  return '<div class="center"><img class="px" src="' + SP(32) + '" alt="BOBO waving hello" style="width:170px"><h1 class="ttl" style="font-size:40px">BOBO</h1>' +
    '<p class="lead">' + STORY + '</p>' +
    '<p class="small" style="max-width:320px;margin:0">BOBO is your companion for everyday care, emotional check-ins and little moments of connection.</p>' +
    '<div class="btns"><button class="chip p" onclick="S.mode=\'signup\';go(\'p1\')">Take the quick tour</button><button class="chip" onclick="S.mode=\'signin\';go(\'signup\')">I already have an account</button></div>' +
    '<p class="small" style="max-width:300px">New here? The tour comes first; it shows how caring for BOBO works. BOBO is an AI, not a therapist. For ages 18+.</p></div>';
}
function p2notice() {
  return '<div class="center"><span class="demo">Tutorial · demo data</span><img class="px" src="' + SP(23) + '" alt="BOBO drowsy" style="width:130px"><h2 class="ttl" style="font-size:24px">Part 2 · when BOBO isn\'t cared for</h2>' +
    '<p class="lead">This part shows what happens when BOBO\'s status isn\'t updated for a while, including BOBO passing away and the Memorial. It\'s tutorial data; your own BOBO isn\'t affected.</p>' +
    '<div class="btns"><button class="chip p" onclick="go(\'p2\')">Watch Part 2</button><button class="chip" onclick="go(\'signup\')">Skip to sign up</button></div><p class="small">You can also skip at any point.</p></div>';
}
const EXISTING = ['cindy'], DEMO = ['aina', 'jason'];
function signup() {
  if (S.mode === 'signin') return signin();
  const f = S.form;
  const taken = [...EXISTING, ...DEMO].includes(f.user.trim().toLowerCase());
  const okEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email), okPass = f.pass.length >= 8;
  const valid = f.user.trim().length >= 3 && !taken && okEmail && okPass && f.adult && f.pdpa;
  return '<div class="form"><h2 class="ttl" style="font-size:26px">Create your account</h2><p class="small" style="margin:0">Your own BOBO arrives after you sign up. There\'s no guest mode.</p>' +
    '<div class="field"><label for="u">Username</label><input id="u" autocomplete="username" value="' + esc(f.user) + '" oninput="S.form.user=this.value;rf()">' + (taken ? '<div class="err">That username is taken. Try another.</div>' : '') + '</div>' +
    '<div class="field"><label for="e">Email</label><input id="e" type="email" autocomplete="email" value="' + esc(f.email) + '" oninput="S.form.email=this.value;rf()">' + (f.email && !okEmail ? '<div class="err">Check the email address.</div>' : '') + '</div>' +
    '<div class="field"><label for="pw">Password</label><input id="pw" type="password" autocomplete="new-password" value="' + esc(f.pass) + '" oninput="S.form.pass=this.value;rf()">' + (f.pass && !okPass ? '<div class="err">At least 8 characters.</div>' : '') + '</div>' +
    '<label class="check"><input id="c18" type="checkbox" ' + (f.adult ? 'checked' : '') + ' onchange="S.form.adult=this.checked;rf()"> I\'m 18 or older.</label><label class="check"><input id="cpd" type="checkbox" ' + (f.pdpa ? 'checked' : '') + ' onchange="S.form.pdpa=this.checked;rf()"> I agree that BOBO stores my data only to run the app, as described in the privacy notice (PDPA). I can delete it any time.</label>' +
    '<button id="create" class="chip p" style="min-height:50px" ' + (valid ? '' : 'disabled') + ' onclick="S.acct={name:S.form.user,demo:false};go(\'stork\')">Create account</button>' +
    '<button class="link" onclick="S.mode=\'signin\';rf()">Already have an account? Sign in</button>' +
    '<p class="small" style="margin:0">Preview only: nothing is sent. "aina", "jason" and "cindy" are taken.</p></div>';
}
function signin() {
  const f = S.si, ok = f.user.trim() && f.pass;
  return '<div class="form"><h2 class="ttl" style="font-size:26px">Welcome back</h2><p class="small" style="margin:0">Sign in to continue your BOBO journey.</p>' +
    '<div class="field"><label for="su">Username or email</label><input id="su" autocomplete="username" value="' + esc(f.user) + '" oninput="S.si.user=this.value;S.si.err=\'\';rf()"></div>' +
    '<div class="field"><label for="sp">Password</label><input id="sp" type="password" autocomplete="current-password" value="' + esc(f.pass) + '" oninput="S.si.pass=this.value;S.si.err=\'\';rf()">' + (f.err ? '<div class="err" role="alert">' + f.err + '</div>' : '') + '</div>' +
    '<button id="signinBtn" class="chip p" style="min-height:50px" ' + (ok ? '' : 'disabled') + ' onclick="doSignin()">Sign in</button>' +
    '<button id="newHere" class="link" onclick="' + (S.p1done ? 'S.mode=\'signup\';rf()' : 'S.mode=\'signup\';go(\'p1\')') + '">' + (S.p1done ? 'New here? Create an account' : 'New here? Start with the quick tour') + '</button>' +
    '<p class="small" style="margin:0">Preview only: "cindy" is a returning user; any other name shows the no-account message.</p>' +
    '<div style="margin-top:auto;text-align:center"><button id="demoLink" class="link" style="font-size:12.5px;color:var(--muted)" onclick="go(\'demo\')">Demo accounts</button></div></div>';
}
function doSignin() {
  const u = S.si.user.trim().toLowerCase();
  if (EXISTING.includes(u)) { S.acct = { name: S.si.user.trim(), demo: false, returning: true }; go('home'); return; }
  if (DEMO.includes(u)) { S.si.err = 'Demo accounts open from "Demo accounts" below.'; draw(); return; }
  S.si.err = 'No account with that username. New here? Start with the quick tour.'; draw();
}
function demoScr() {
  return '<div class="center"><span class="demo">Demo accounts</span><h2 class="ttl" style="font-size:24px">Try BOBO with a demo week</h2>' +
    '<p class="lead">Aina and Jason are already friends. Their data is demo data, reset every night and kept apart from real accounts.</p>' +
    '<div class="btns"><button id="asAina" class="chip p" onclick="S.acct={name:\'Aina\',demo:true};go(\'home\')">Enter as Aina</button><button class="chip p" onclick="S.acct={name:\'Jason\',demo:true};go(\'home\')">Enter as Jason</button><button class="chip" onclick="S.mode=\'signin\';go(\'signup\')">Back</button></div>' +
    '<p class="small" style="max-width:300px">No sign-up. Demo credentials live in the seed file, never in the app or docs.</p></div>';
}
function rf() { const a = document.activeElement && document.activeElement.id; const pos = a && document.activeElement.selectionStart; draw(); if (a) { const e = $(a); if (e) { e.focus(); try { e.setSelectionRange(pos, pos); } catch (x) {} } } }
function nameScr() {
  return '<div class="center"><img class="px" src="' + SP(32) + '" alt="BOBO greeting" style="width:160px"><h2 class="ttl" style="font-size:26px">Name your BOBO</h2>' +
    '<p class="small" style="margin:0;max-width:300px">Your BOBO came all the way from the kingdom in the sky. What will you call it?</p>' +
    '<div class="field" style="width:100%;max-width:320px;text-align:left"><label for="nm">Name</label><input id="nm" maxlength="16" value="' + esc(S.name) + '" oninput="S.name=this.value"><div class="small" style="margin-top:4px">"BOBO" is the default. You can rename BOBO later in Me.</div></div>' +
    '<p class="small" style="max-width:310px">Everyone\'s first BOBO has the same fur colour. Log in 14 days in a row to unlock 7 more. Miss a day before then and the count starts again. Once unlocked, the colours are yours to keep. Missing a day never costs HP or takes away anything you\'ve earned.</p>' +
    '<div class="btns"><button id="startJ" class="chip p" onclick="go(\'home\')">Start our journey</button></div></div>';
}
function renderHome() {
  const ph = $('phone');
  if (!$('fhost') || $('coachL')) { ph.innerHTML = '<div id="fhost"></div>'; HOME.mount($('fhost')); }
  HOME.opts({ w: W.w, rm: RM(), navLock: false });
  if (S.entered === 'home') return HOME.draw();
  S.entered = 'home';
  const a = S.acct || {};
  if (a.demo) { HOME.opts({ unlock: 0, name: 'BOBO' }); HOME.load('meal'); }
  else if (a.returning) { HOME.opts({ unlock: 0, name: 'BOBO' }); HOME.load('idle'); }
  else { HOME.opts({ unlock: 0, name: S.name.trim() || 'BOBO' }); HOME.load({ rem: ['checkin'], stress: 'steady', hp: 100 }, { meals: 0, water: 0, rest: 0, hugs: 0 }); }
}
function restart() { S.replay = false; S.p1done = false; S.acct = null; S.mode = 'signup'; S.name = 'BOBO'; S.si = { user: '', pass: '', err: '' }; S.form = { user: '', email: '', pass: '', adult: false, pdpa: false }; go('welcome'); }

/* ---------- 9 s stork opening (placeholder art; Q7 storyboard) ---------- */
let raf = 0, t0 = 0, audio = null;
function stageInner() {
  return '<img class="bg" src="art/scene.png" alt="">' +
    '<img class="sprite" id="bx" src="art/box.png" alt="" style="width:66px;display:none">' +
    '<img class="sprite" id="pet" src="' + SP(36) + '" alt="BOBO" style="width:120px;display:none">' +
    '<img class="sprite" id="sk" src="art/stork_up.png" alt="" style="width:168px">' +
    '<div id="fx"></div><div class="cap" id="cap" aria-live="polite"></div>' +
    '<div class="endtxt" id="end"><div class="small rmstory" id="rmstory"></div><div class="ttl">Your life grows a little life.</div><button class="chip p" style="min-height:50px;padding:0 26px" onclick="go(\'name\')">Meet Your BOBO</button></div>';
}
function stork() {
  return '<div class="stage" id="stage">' + stageInner() + '</div>' +
    '<button class="chip sm skip" onclick="go(\'name\')">Skip</button><button class="chip sm snd" aria-pressed="' + S.sound + '" onclick="S.sound=!S.sound;this.textContent=S.sound?\'🔊 Sound on\':\'🔈 Sound off\';this.setAttribute(\'aria-pressed\',S.sound)">' + (S.sound ? '🔊 Sound on' : '🔈 Sound off') + '</button>' +
    '<div class="small" style="position:absolute;left:12px;bottom:10px;z-index:41;background:rgba(255,248,239,.85);border-radius:6px;padding:0 6px" id="clock"></div>';
}
function stopStork() { cancelAnimationFrame(raf); raf = 0; }
/* placeholder sounds, synthesised: wing flapping, box landing, magical sparkle (final build uses recorded files, see the spec) */
function ac() { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); return audio; }
function env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function note(f, d, v = .03, f2) { const c = ac(), t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, .015, d, v); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .05); }
function whoosh(d = .15, v = .02, fq = 700) { const c = ac(), t = c.currentTime, n = c.sampleRate * d, b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = fq; env(g, t, .03, d - .03, v); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); }
const SFX = { wing: () => whoosh(.15, .025, 650), land: () => { whoosh(.25, .05, 260); note(140, .25, .04, 80); }, sparkle: () => { note(1568, .35, .018); setTimeout(() => S.sound && note(2093, .35, .014), 90); } };
function play(k) { if (S.sound) try { SFX[k](); } catch (e) {} }
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
const LINES = ['In a magical kingdom in the sky, storks deliver newborn BOBOs.', 'Today, one is on its way to you.'];
function storkFrame(t, el, still) {   // pure function of time; used by the animation and the key-frame strip
  const w = el.clientWidth, h = el.clientHeight, cx = w / 2, ground = h * 0.74, q = id => el.querySelector('#' + id);
  const sk = q('sk'), bx = q('bx'), pet = q('pet'), fx = q('fx'), end = q('end'), cap = q('cap');
  const flap = Math.floor(t * 5.5) % 2 ? 'down' : 'up';
  let sx, sy, carry = t < 4;
  if (t < 2) { const k = ease(t / 2); sx = lerp(w + 20, cx - 20, k); sy = lerp(-140, h * 0.28, k); }          // in from the upper-right corner
  else if (t < 4) { const k = ease((t - 2) / 2); sx = lerp(cx - 20, cx - 2, k); sy = lerp(h * 0.28, ground - 150, k); }   // descends, sets the box down
  else { const k = ease((t - 4) / 1.6); sx = lerp(cx - 2, -260, k); sy = lerp(ground - 150, -160, k); }    // flies away
  sk.style.display = t < 5.8 && !still ? 'block' : 'none';
  sk.src = 'art/stork_' + flap + (carry ? '' : '_nb') + '.png';
  sk.style.transform = 'translate(' + sx + 'px,' + sy + 'px)';
  const pw = 120, petX = cx - pw / 2, petY = ground - pw * 0.97, bw = pw * 0.78, boxX = petX + pw * 0.11, boxY = ground - bw * 0.9;
  bx.style.width = bw + 'px';
  const showBox = (t >= 4 && t < 6) || t >= 7;
  bx.style.display = showBox ? 'block' : 'none';
  if (showBox) { const shake = t > 4.4 && t < 6 ? Math.sin(t * 28) * 4 : 0; bx.src = t >= 7 ? 'art/box_open.png' : 'art/box.png'; bx.style.transform = 'translate(' + boxX + 'px,' + boxY + 'px) rotate(' + shake + 'deg)'; }
  if (t < 6) pet.style.display = 'none'; else {   // 36 peeks out, 18 jumps out (blink and smile), 32 smiles at the user
    pet.style.display = 'block';
    let px = petX, py = petY, src = 36;
    if (t < 7) py = petY + 6 * Math.sin(Math.min(1, (t - 6) / .3) * Math.PI);
    else { const k = Math.min(1, (t - 7) / .6); src = t < 8 ? 18 : 32; px = lerp(petX, petX - pw * 0.55, k); py = lerp(petY, ground - pw * 0.95, k) - Math.sin(k * Math.PI) * pw * 0.5; }
    pet.src = SP(src); pet.style.transform = 'translate(' + px + 'px,' + py + 'px)';
  }
  let f = '';
  if (t > 4.4 && t < 6.6) for (let i = 0; i < 6; i++) {   // sparkles and little hearts around the shaking box
    const a = i * 1.05 + t * 2, r = 54 + 8 * Math.sin(t * 3 + i), op = .4 + .6 * Math.abs(Math.sin(t * 4 + i));
    f += '<img class="sprite" src="art/' + (i % 3 === 2 ? 'heart' : 'sparkle') + '.png" alt="" style="width:21px;opacity:' + op.toFixed(2) + ';transform:translate(' + (cx - 10 + Math.cos(a) * r) + 'px,' + (boxY + bw * .3 + Math.sin(a) * r * .6) + 'px)">';
  }
  if (t >= 8) for (let i = 0; i < (still ? 2 : 3); i++) { const k = still ? .3 : ((t - 8) * .8 + i / 3) % 1; f += '<img class="sprite" src="art/heart.png" alt="" style="width:21px;opacity:' + (1 - k).toFixed(2) + ';transform:translate(' + (petX - pw * 0.55 + pw * 0.2 + i * 28) + 'px,' + (ground - pw * 1.25 - k * 40) + 'px)">'; }
  fx.innerHTML = f;
  const line = still ? '' : t >= .2 && t < 2 ? LINES[0] : t >= 2 && t < 4 ? LINES[1] : '';
  const op = still || !line ? 0 : t < .6 ? (t - .2) / .4 : t > 3.6 ? (4 - t) / .4 : 1;
  if (line && cap.dataset.l !== line) { cap.textContent = line; cap.dataset.l = line; }
  cap.style.opacity = Math.max(0, op).toFixed(2);
  q('rmstory').textContent = still ? LINES.join(' ') : '';
  end.classList.toggle('show', t >= 8.2);
}
function playStork() {
  const el = $('stage'); if (!el) return;
  if (RM()) { storkFrame(9, el, true); $('clock').textContent = 'Reduced motion: still final frame'; return; }
  t0 = performance.now(); let lastFlap = -1; const cues = {};
  const cue = (k, at, t, fn) => { if (t >= at && !cues[k]) { cues[k] = 1; fn(); } };
  const loop = now => { const t = Math.min(9, (now - t0) / 1000); storkFrame(t, el); $('clock').textContent = t.toFixed(1) + ' s · placeholder art and sounds';
    const fl = Math.floor(t * 5.5); if (t < 5.8 && fl !== lastFlap && fl % 2 === 1) { lastFlap = fl; play('wing'); }
    cue('land', 4, t, () => play('land')); cue('s1', 4.6, t, () => play('sparkle')); cue('s2', 5.6, t, () => play('sparkle'));
    if (t < 9) raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
}

/* ---------- draw ---------- */
function draw() {
  const ph = $('phone'); ph.style.width = W.w + 'px'; ph.style.height = H[W.w] + 'px';
  document.body.classList.toggle('rm', RM());
  const nk = S.scr === 'signup' && S.mode === 'signin' ? 'signin' : S.scr;
  const [st, part, n] = tourStep();
  if (st && st.f) renderF(st, part, S.step, n);
  else if (S.scr === 'home') renderHome();
  else {
    HOME.unmount();
    let h = '';
    if (S.scr === 'welcome') h = welcome();
    if (S.scr === 'p2' && st.card) h = card2(st.card);
    if (S.scr === 'p2' && st.img) h = staticCoach(st, part, S.step, n);
    if (S.scr === 'p2notice') h = p2notice();
    if (S.scr === 'signup') h = signup();
    if (S.scr === 'demo') h = demoScr();
    if (S.scr === 'stork') h = stork();
    if (S.scr === 'name') h = nameScr();
    ph.innerHTML = '<div class="scr">' + h + '</div>' + needHelp;
    if (S.scr === 'stork') playStork();
  }
  $('notes').innerHTML = (S.replay && (nk === 'stork' || nk === 'name') ? '<p><span class="tag t-chg">v4 replay</span> <b>New BOBO after a permanent passing.</b> The same 9 s opening plays, with Skip. The previous BOBO\'s Memorial, memories and flowers are kept (Memories isn\'t in this preview). Revival, returning to the app and regular sign-in never play it.</p>' : '') + (NOTES[nk] || '');
  document.querySelectorAll('#jump .chip').forEach(b => b.classList.toggle('on', b.dataset.k === (S.replay && (nk === 'stork' || nk === 'name') ? 'newbobo' : nk)));
  document.querySelectorAll('#wid .chip').forEach(b => b.classList.toggle('on', +b.dataset.k === W.w));
}
const CHG = '<span class="tag t-chg">changed in v3</span>', SAME = '<span class="tag t-same">same as v2</span>';
const NOTES = {
  welcome: '<h3 style="margin-top:0">Welcome ' + CHG + '</h3><p>The story line now follows Q7: the sky kingdom, the storks and newborn BOBOs. The Q4 line stays as the smaller second line. Layout, sprite, type and buttons are unchanged.</p>',
  p1: '<h3 style="margin-top:0">Tour Part 1 · required ' + CHG + '</h3><p>Now runs on the <b>live Concept F Home</b> with tutorial data, not screenshots. The glowing spots are real buttons: <b>Done</b> in the dialogue box, <b>☺ Check in</b>, then a feeling. Next steps point at the HP sticker, the hugs pill and the window weather.</p><p class="small">Nothing is saved; reload and it\'s gone. No Skip in Part 1. The flow and wording are otherwise the same as v2.</p>',
  p2notice: '<h3 style="margin-top:0">Part 2 notice ' + SAME + '</h3>',
  p2: '<h3 style="margin-top:0">Tour Part 2 · skippable ' + CHG + '</h3><p>The HP 40% and 20% steps run on the live Concept F Home (HP sticker, low state, v2.2 lines). The faint, revive and goodbye cards are unchanged. The Memorial step keeps its screenshot because Memories hasn\'t changed.</p>',
  signup: '<h3 style="margin-top:0">Create account ' + SAME + '</h3><p>Reachable only after Part 1. Demo usernames are reserved.</p>',
  signin: '<h3 style="margin-top:0">Sign in ' + SAME + '</h3><p>"New here?" leads to the tour until Part 1 is done. Unknown usernames point to the tour. A small "Demo accounts" link sits at the bottom.</p>',
  demo: '<h3 style="margin-top:0">Demo accounts ' + SAME + '</h3><p>Aina and Jason, already friends, demo week loaded, separate from real accounts. Entering now opens the live Concept F Home. No Demo Controls panel.</p>',
  stork: '<h3 style="margin-top:0">Stork opening · 9 s ' + CHG + '</h3><ul style="margin:0;padding-left:18px"><li>Follows the Q7 storyboard: the stork flies in from the upper-right corner, sets the box in the centre and flies away. Sparkles and small hearts appear around the shaking box. BOBO peeks out (36), jumps out (18) and smiles (32). Then hearts, the welcome message and the button.</li><li>Removed from v2: the kingdom drawn in the sky and the extra drifting clouds. The scene stays minimal: sky, clouds and grass, with a fixed camera. The kingdom is told in the two story lines instead.</li><li>Sounds: only wing flapping, box landing and sparkles (Q7).</li></ul><p><b>Same:</b> 9 s, Skip, sound off until tapped, reduced motion shows a still final frame.</p>',
  name: '<h3 style="margin-top:0">Name your BOBO ' + CHG + '</h3><p>Story line follows Q7. The colour line now includes the reset: a missed day before unlocking restarts the 14-day count; unlocked colours stay forever. Colour changes are silent.</p>',
  home: '<h3 style="margin-top:0">Home · approved Concept F ' + CHG + '</h3><p>The live Concept F "Cozy Home", unchanged in layout. Everything works: Done / Not yet / Later / Chat, the bowl and cup (tap or drag), lamp, quests, Check in, Log, hugs pill, 🔔.</p><p><b>⌚</b> opens the approved Watch sheet. <span class="tag t-chg">changed in v4</span> The <b>window</b> and <b>Weather report</b> now open the <b>Body tab</b>, the one Body view. Its "now" score is the same number as the window tag and Weather report.</p><p><span class="tag t-chg">changed in v4</span> Tabs: <b>Home · Body · Chat · Memories · More</b>. More opens Friends · Care Circle and Me. Memories, Friends and Me show a "Not available in this preview" placeholder. Tabs are locked during the tour.</p><p><span class="tag t-new">new in v5</span> <b>Chat</b> works: the tab, <b>Chat with BOBO</b> on a reminder and <b>Talk to BOBO</b> all open it. Every BOBO reply is <b>simulated and labelled</b>. Save this little win? keeps nothing unless you tap Save, and only until you reload. Use the Chat states shortcuts on the left for backup, offline, safety fallback and the other states.</p><p class="small">During the tour, Chat with BOBO still shows the v4 "Opening our chat…" line, because the tabs are locked there.</p><p class="small">New account: your BOBO\'s name, full HP and a check-in question. Demo and returning accounts open their own state. <button class="link" onclick="restart()">Restart preview</button></p>',
};
[['welcome', 'Welcome'], ['p1', 'Tour Part 1'], ['p2notice', 'Part 2 notice'], ['p2', 'Tour Part 2'], ['signup', 'Create account'], ['signin', 'Sign in'], ['demo', 'Demo accounts'], ['stork', 'Stork opening'], ['name', 'Name'], ['home', 'Home'], ['newbobo', 'New BOBO after a passing']].forEach(([k, n]) => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = n; b.dataset.k = k; b.onclick = () => { let to = k; if (k === 'signup') { S.p1done = true; S.mode = 'signup'; } if (k === 'signin') { S.mode = 'signin'; to = 'signup'; } if (k === 'newbobo') { S.p1done = true; S.acct = { name: 'cindy', demo: false, newAfterLoss: true }; S.name = 'BOBO'; S.replay = true; to = 'stork'; } else S.replay = false; go(to); }; $('jump').append(b); });
/* v5 review-only Chat shortcuts (side panel, not in the app) */
function toChat(f) { if (S.scr !== 'home') { S.p1done = true; S.acct = { name: 'cindy', returning: true }; S.replay = false; go('home'); } f(); draw(); }
[['empty', 'Empty chat', () => HOME.chatDemo('reset')], ['reminder', 'From a meal reminder', () => { HOME.load('meal'); HOME.act('Chat with BOBO', 'meal'); }], ['talk', 'Talk to BOBO (sad)', () => { HOME.load('sad'); HOME.act('Talk to BOBO'); }],
 ['win', 'A win + memory card', () => { HOME.chatDemo('reset'); HOME.act('cq', 'I finished my assignment!'); }], ['many', 'Long conversation', () => HOME.chatDemo('many')], ['long', 'Chatting 30 min', () => { HOME.chatDemo('long'); }],
 ['backup', 'Next reply: backup', () => HOME.chatDemo('backup')], ['fail', 'Next send fails', () => HOME.chatDemo('fail')], ['fallback', 'Next reply: safety fallback', () => HOME.chatDemo('fallback')], ['decline', 'Next reply: polite decline', () => HOME.chatDemo('decline')],
 ['offline', 'Offline on / off', () => HOME.chatDemo('offline')], ['safety', 'Safety mode placeholder', () => HOME.chatDemo('safety')]].forEach(([k, n, f]) => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = n; b.dataset.k = k; b.onclick = () => { toChat(() => { if (HOME.get().tab !== 'chat' && !['reminder', 'talk', 'win', 'many', 'safety'].includes(k)) HOME.act('tab:chat'); f(); }); toast(k === 'offline' ? (HOME.chat().offline ? 'Offline (simulated)' : 'Back online (simulated)') : ['backup', 'fail', 'fallback', 'decline'].includes(k) ? 'Set for the next message you send' : n); }; $('chatjump').append(b); });
[360, 390, 430].forEach(w => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = w + ' px'; b.dataset.k = w; b.onclick = () => { W.w = w; S.entered = S.entered; draw(); }; $('wid').append(b); });
$('rmc').onchange = () => draw();

/* key frames strip */
(function frames() {
  const T = [[1, 'Flies in from the upper right (0–2 s)'], [3, 'Sets the box in the centre (2–4 s)'], [5, 'Box shakes, sparkles and hearts (4–6 s)'], [6.5, 'BOBO peeks out (36)'], [7.3, 'BOBO jumps out (18)'], [8.6, 'Hearts, message, button (32)']];
  $('frames').innerHTML = T.map((f, i) => '<figure><figcaption class="small">' + f[1] + '</figcaption><div class="phone" style="width:190px;height:411px;border-radius:16px"><div class="stage" id="kf' + i + '" style="width:390px;height:844px;transform:scale(.487);transform-origin:0 0">' + stageInner() + '</div></div></figure>').join('');
  T.forEach((f, i) => storkFrame(f[0], $('kf' + i)));
})();

/* live Concept F snapshots for the Watch, Body and Home sections (no screenshots) */
function snap(id, ctx, o, scale) {
  const el = $(id); if (!el) return;
  const w = o.w || 390, h = H[w];
  el.style.width = w * scale + 'px'; el.style.height = h * scale + 'px';
  el.innerHTML = '<div class="snapbox" style="width:' + w + 'px;height:' + h + 'px;transform:scale(' + scale + ')"><div class="snapF"></div></div>';
  HOME.snapshot(el.querySelector('.snapF'), ctx, o);
}
function snaps() {
  snap('s_watch', MEAL, { sheet: 'watch', q: { meals: 0, water: 1, rest: 0, hugs: 1 } }, .72);
  snap('s_body', MEAL, { tab: 'body' }, .72);
  snap('s_more', MEAL, { sheet: 'more' }, .72);
  snap('s_mock', MEAL, {}, .513);
  snap('s_home', { rem: ['checkin'], stress: 'steady', hp: 100 }, { q: { meals: 0, water: 0, rest: 0, hugs: 0 } }, .72);
  [360, 390, 430].forEach(w => snap('s_w' + w, MEAL, { w }, .62));
}
snaps();
draw();
