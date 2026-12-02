/* BOBO first-run preview v2 (simulated; nothing is saved) */
const $ = id => document.getElementById(id);
const SP = n => 'sprites/' + String(n).padStart(2, '0') + '.png';
const W = { w: 390 }, H = { 360: 780, 390: 844, 430: 932 };
let S = { scr: 'welcome', step: 0, mode: 'signup', form: { user: '', email: '', pass: '', adult: false, pdpa: false }, si: { user: '', pass: '', err: '' }, name: 'BOBO', sound: false, p1done: false, acct: null };
const RM = () => $('rmc').checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
const help = '<button class="help" onclick="toast(\'Need help: support lines and the crisis card\')">♥ Need help</button>';
const EX = '<span class="tag t-sim">example value · not final</span>';
let toastT; function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; $('phone').append(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2600); }
function wtoast(m) { $('wt').textContent = m; setTimeout(() => $('wt').textContent = '', 2000); }
function go(scr, step = 0) {
  stopStork();
  // new accounts can't be created before Part 1 is finished, whichever screen the user came from
  if (scr === 'signup' && S.mode === 'signup' && !S.p1done) { scr = 'p1'; step = 0; setTimeout(() => toast('New accounts start with the quick tour'), 30); }
  if (scr === 'p2notice') S.p1done = true;
  S.scr = scr; S.step = step; draw();
}

/* ---------- tour steps: screenshots of the approved Home + coach marks (preview only) ---------- */
const P1 = [
  { img: 'home_meal', spot: [100, 320, 190, 190], t: 'Meet BOBO', p: 'BOBO lives in your phone and feels your day with you. This is a tutorial BOBO, not yours yet.' },
  { img: 'home_meal', spot: [102, 315, 63, 44], tap: true, t: 'BOBO reminds you gently', p: 'One reminder at a time, in BOBO\'s bubble. Tap <b>Done</b> when you\'ve eaten.' },
  { img: 'home_done', spot: [10, 62, 238, 39], t: 'Caring for yourself cares for BOBO', p: 'Logging a meal refills BOBO\'s HP. ' + EX + '<br>When nothing is updated for a while, HP slowly goes down. Missing a login never costs HP.' },
  { img: 'home_meal', spot: [212, 589, 82, 68], tap: true, t: 'Tell BOBO how you feel', p: 'Check in once a day, and any time your mood changes. Tap <b>Check in</b>.' },
  { img: 'home_sad', spot: [100, 320, 190, 190], t: 'BOBO feels with you', p: 'On a hard day BOBO stays with you. It never blames you.' },
  { img: 'home_hug', spot: [88, 252, 290, 124], t: 'Friends can send hugs', p: 'Your Care Circle can send hugs and flowers. Your moods, chats and memories stay private.' },
  { img: 'home_high', spot: [88, 252, 290, 140], t: 'Your watch shapes BOBO\'s day', p: 'When your watch\'s stress score is high, BOBO asks how you feel. Your answer always counts more than the watch.' },
];
const P2 = [
  { img: 'home_hp40', spot: [10, 62, 238, 39], t: 'A day with no care updates', p: 'A missing update doesn\'t mean you skipped anything. BOBO just gets a little tired. ' + EX },
  { img: 'home_hp20', spot: [88, 252, 290, 98], t: 'A little longer', p: 'BOBO is tired. One small care action, like logging a snack, helps. ' + EX },
  { card: 'faint' }, { card: 'revived' }, { card: 'goodbye' },
  { img: 'memorial_after', spot: [12, 672, 217, 56], t: 'The Memorial', p: 'A tomb stays in your Memorial garden. Friends can send flowers once a day. The cause is never shown to them.' },
];
function coach(st, part, i, n) {
  const k = W.w / 390, [x, y, w, h] = st.spot.map(v => v * k);
  const low = y > 420 * k;
  return '<img class="shot" src="shots/' + st.img + '.png" alt="Home screen, tutorial data">' +
    '<div class="dim" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px"></div>' +
    (st.tap ? '<button class="spot pulse" aria-label="Tap here" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;z-index:25" onclick="next()"></button>' : '') +
    '<div class="coach" style="' + (low ? 'top:62px' : 'bottom:16px') + '"><div class="card"><span class="demo">Tutorial · demo data</span> <span class="small">Part ' + part + (part === 1 ? ' · required' : '') + '</span><h3>' + st.t + '</h3><p>' + st.p + '</p>' +
    '<div class="crow"><div class="dots">' + Array.from({ length: n }, (_, j) => '<i class="' + (j === i ? 'on' : '') + '"></i>').join('') + '</div>' +
    (st.tap ? '<span class="hint">Tap the glowing spot</span>' : '<button class="chip p sm" onclick="next()">' + (part === 1 && i === n - 1 ? 'Continue' : part === 2 && i === n - 1 ? 'Finish tour' : 'Next') + '</button>') + '</div>' +
    (part === 2 ? '<div style="text-align:right;margin-top:4px"><button class="link" onclick="go(\'signup\')">Skip the rest</button></div>' : '') + '</div></div>';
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

/* ---------- screens ---------- */
function welcome() {
  return '<div class="center"><img class="px" src="' + SP(32) + '" alt="BOBO waving hello" style="width:170px"><h1 class="ttl" style="font-size:40px">BOBO</h1>' +
    '<p class="lead">Far above the clouds is a little kingdom where newborn BOBOs wait for their person. When you\'re ready, a stork brings yours down.</p>' +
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
    '<label class="check"><input type="checkbox" ' + (f.adult ? 'checked' : '') + ' onchange="S.form.adult=this.checked;rf()"> I\'m 18 or older.</label><label class="check"><input type="checkbox" ' + (f.pdpa ? 'checked' : '') + ' onchange="S.form.pdpa=this.checked;rf()"> I agree that BOBO stores my data only to run the app, as described in the privacy notice (PDPA). I can delete it any time.</label>' +
    '<button class="chip p" style="min-height:50px" ' + (valid ? '' : 'disabled') + ' onclick="S.acct={name:S.form.user,demo:false};go(\'stork\')">Create account</button>' +
    '<button class="link" onclick="S.mode=\'signin\';rf()">Already have an account? Sign in</button>' +
    '<p class="small" style="margin:0">Preview only: nothing is sent. "aina", "jason" and "cindy" are taken.</p></div>';
}
function signin() {
  const f = S.si, ok = f.user.trim() && f.pass;
  return '<div class="form"><h2 class="ttl" style="font-size:26px">Welcome back</h2><p class="small" style="margin:0">Sign in to continue your BOBO journey.</p>' +
    '<div class="field"><label for="su">Username or email</label><input id="su" autocomplete="username" value="' + esc(f.user) + '" oninput="S.si.user=this.value;S.si.err=\'\';rf()"></div>' +
    '<div class="field"><label for="sp">Password</label><input id="sp" type="password" autocomplete="current-password" value="' + esc(f.pass) + '" oninput="S.si.pass=this.value;S.si.err=\'\';rf()">' + (f.err ? '<div class="err" role="alert">' + f.err + '</div>' : '') + '</div>' +
    '<button class="chip p" style="min-height:50px" ' + (ok ? '' : 'disabled') + ' onclick="doSignin()">Sign in</button>' +
    '<button class="link" onclick="' + (S.p1done ? 'S.mode=\'signup\';rf()' : 'S.mode=\'signup\';go(\'p1\')') + '">' + (S.p1done ? 'New here? Create an account' : 'New here? Start with the quick tour') + '</button>' +
    '<p class="small" style="margin:0">Preview only: "cindy" is a returning user; any other name shows the no-account message.</p>' +
    '<div style="margin-top:auto;text-align:center"><button class="link" style="font-size:12.5px;color:var(--muted)" onclick="go(\'demo\')">Demo accounts</button></div></div>';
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
    '<div class="btns"><button class="chip p" onclick="S.acct={name:\'Aina\',demo:true};go(\'home\')">Enter as Aina</button><button class="chip p" onclick="S.acct={name:\'Jason\',demo:true};go(\'home\')">Enter as Jason</button><button class="chip" onclick="S.mode=\'signin\';go(\'signup\')">Back</button></div>' +
    '<p class="small" style="max-width:300px">No sign-up. Demo credentials live in the seed file, never in the app or docs.</p></div>';
}
function rf() { const a = document.activeElement && document.activeElement.id; const pos = a && document.activeElement.selectionStart; draw(); if (a) { const e = $(a); if (e) { e.focus(); try { e.setSelectionRange(pos, pos); } catch (x) {} } } }
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
function nameScr() {
  return '<div class="center"><img class="px" src="' + SP(32) + '" alt="BOBO greeting" style="width:160px"><h2 class="ttl" style="font-size:26px">Name your BOBO</h2>' +
    '<p class="small" style="margin:0;max-width:300px">Your BOBO came all the way from the sky kingdom. What will you call it?</p>' +
    '<div class="field" style="width:100%;max-width:320px;text-align:left"><label for="nm">Name</label><input id="nm" maxlength="16" value="' + esc(S.name) + '" oninput="S.name=this.value"><div class="small" style="margin-top:4px">"BOBO" is the default. You can rename BOBO later in Me.</div></div>' +
    '<p class="small" style="max-width:310px">Everyone\'s first BOBO has the same fur colour. Log in 14 days in a row to unlock 7 more. Missing a day never costs HP or takes away anything you\'ve earned.</p>' +
    '<div class="btns"><button class="chip p" onclick="go(\'home\')">Start our journey</button></div></div>';
}
function home() {
  const a = S.acct || {}, msg = a.demo ? 'Signed in as ' + esc(a.name) + ' · demo account. Pre-made, so the tutorial and stork are skipped.' : a.returning ? 'Welcome back. Returning users go straight to their Home.' : 'A new BOBO starts full and asks how your day is going.';
  return '<img class="shot" src="shots/home_new.png" alt="Home, the existing approved design"><div class="coach" style="bottom:90px"><div class="card">' + (a.demo ? '<span class="demo">demo</span> ' : '') + '<b>Home · unchanged</b><div class="small">' + msg + '</div><div class="crow"><span></span><button class="chip sm" onclick="restart()">Restart preview</button></div></div></div>';
}
function restart() { S.p1done = false; S.acct = null; S.mode = 'signup'; S.si = { user: '', pass: '', err: '' }; go('welcome'); }

/* ---------- sky kingdom placeholder (pixel art drawn in code) ---------- */
const KINGDOM = (() => {
  const Wd = 40, Ht = 34, g = [...Array(Ht)].map(() => Array(Wd).fill(''));
  const set = (x, y, c) => { if (x >= 0 && y >= 0 && x < Wd && y < Ht) g[y][x] = c; };
  const rect = (x, y, w, h, c) => { for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++) set(i, j, c); };
  const circ = (cx, cy, r, c) => { for (let j = cy - r; j <= cy + r; j++) for (let i = cx - r; i <= cx + r; i++) if ((i - cx) ** 2 + (j - cy) ** 2 <= r * r + r) set(i, j, c); };
  const roof = (x0, x1, yb, ya, c, c2) => { const m = (x0 + x1) / 2; for (let y = ya; y <= yb; y++) { const half = (x1 - x0) / 2 * (y - ya) / (yb - ya); for (let i = Math.round(m - half); i <= Math.round(m + half); i++) set(i, y, i > m ? c2 : c); } };
  rect(9, 15, 8, 14, 'k'); rect(17, 9, 9, 20, 'k'); rect(26, 16, 7, 13, 'k');
  rect(16, 15, 1, 14, 'K'); rect(25, 9, 1, 20, 'K'); rect(32, 16, 1, 13, 'K');
  roof(8, 17, 15, 8, 'p', 'P'); roof(16, 26, 9, 2, 'l', 'L'); roof(25, 33, 16, 10, 'p', 'P');
  rect(12, 7, 3, 1, 'n'); rect(20, 1, 3, 1, 'n'); rect(28, 9, 3, 1, 'n');
  rect(20, 13, 2, 3, 'g'); rect(12, 19, 2, 2, 'g'); rect(28, 20, 2, 2, 'g'); rect(20, 22, 3, 5, 'd');
  circ(7, 29, 4, 'w'); circ(14, 28, 5, 'w'); circ(22, 29, 5, 'w'); circ(30, 28, 5, 'w'); circ(35, 30, 3, 'w');
  for (let y = 31; y < Ht; y++) for (let x = 0; x < Wd; x++) if (g[y][x] === 'w') g[y][x] = 'c';
  const o = g.map(r => r.slice());
  for (let y = 0; y < Ht; y++) for (let x = 0; x < Wd; x++) if (!g[y][x] && [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (g[y + b] || [])[x + a])) o[y][x] = 'o';
  const C = { o: '#8A7F79', k: '#FFF8EF', K: '#F3E3CF', p: '#F2A7B6', P: '#D9788F', l: '#C9B6EE', L: '#9C86D1', n: '#C98B55', g: '#FFD879', d: '#A66B3C', w: '#FFFFFF', c: '#D7E4EE' };
  const cv = document.createElement('canvas'); cv.width = Wd; cv.height = Ht; const x = cv.getContext('2d');
  o.forEach((r, j) => r.forEach((c, i) => { if (c) { x.fillStyle = C[c]; x.fillRect(i, j, 1, 1); } }));
  return cv.toDataURL();
})();

/* ---------- 9 s stork opening (placeholder art) ---------- */
let raf = 0, t0 = 0, audio = null;
function stageInner(big) {
  const s = big ? 1 : 1;
  return '<img class="bg" src="art/scene.png" alt="">' +
    '<img class="sprite" id="kd" src="' + KINGDOM + '" alt="" style="width:' + 120 * s + 'px">' +
    '<img class="sprite" id="c1" src="art/cloud.png" alt="" style="width:96px;opacity:.9"><img class="sprite" id="c2" src="art/cloud.png" alt="" style="width:64px;opacity:.85">' +
    '<img class="sprite" id="bx" src="art/box.png" alt="" style="width:66px;display:none">' +
    '<img class="sprite" id="pet" src="' + SP(36) + '" alt="BOBO" style="width:120px;display:none">' +
    '<img class="sprite" id="sk" src="art/stork_up.png" alt="" style="width:168px;transform-origin:50% 50%">' +
    '<div id="fx"></div>' +
    '<div class="cap" id="cap" aria-live="polite"></div>' +
    '<div class="endtxt" id="end"><div class="small rmstory" id="rmstory"></div><div class="ttl">Your life grows a little life.</div><button class="chip p" style="min-height:50px;padding:0 26px" onclick="go(\'name\')">Meet Your BOBO</button></div>';
}
function stork() {
  return '<div class="stage" id="stage">' + stageInner() + '</div>' +
    '<button class="chip sm skip" onclick="go(\'name\')">Skip</button><button class="chip sm snd" aria-pressed="' + S.sound + '" onclick="S.sound=!S.sound;this.textContent=S.sound?\'🔊 Sound on\':\'🔈 Sound off\';this.setAttribute(\'aria-pressed\',S.sound)">' + (S.sound ? '🔊 Sound on' : '🔈 Sound off') + '</button>' +
    '<div class="small" style="position:absolute;left:12px;bottom:10px;z-index:41;background:rgba(255,248,239,.85);border-radius:6px;padding:0 6px" id="clock"></div>';
}
function stopStork() { cancelAnimationFrame(raf); raf = 0; }
/* gentle placeholder sounds, synthesised (final build uses recorded CC0 files, see the spec) */
function ac() { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); return audio; }
function env(g, t, a, d, v) { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); }
function note(f, d, v = .03, f2) { const c = ac(), t = c.currentTime, o = c.createOscillator(), g = c.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d); env(g, t, .015, d, v); o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + d + .05); }
function whoosh(d = .15, v = .02, fq = 700) { const c = ac(), t = c.currentTime, n = c.sampleRate * d, b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0); for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1; const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = b; f.type = 'lowpass'; f.frequency.value = fq; env(g, t, .03, d - .03, v); s.connect(f); f.connect(g); g.connect(c.destination); s.start(t); }
const SFX = {
  wing: () => whoosh(.15, .025, 650), land: () => { whoosh(.25, .05, 260); note(140, .25, .04, 80); },
  sparkle: () => { note(1568, .35, .018); setTimeout(() => S.sound && note(2093, .35, .014), 90); },
  pop: () => note(520, .1, .04, 300), hop: () => note(420, .16, .03, 760),
  chime: () => [784, 988, 1175].forEach((f, i) => setTimeout(() => S.sound && note(f, .6, .022), i * 140)),
};
function play(k) { if (S.sound) try { SFX[k](); } catch (e) {} }
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
const LINES = ['Far above the clouds, a little kingdom is home to newborn BOBOs.', 'Today, a stork is bringing one down to you.'];
function storkFrame(t, el, still) {   // pure function of time; used by the animation and the key-frame strip
  const w = el.clientWidth, h = el.clientHeight, cx = w / 2, ground = h * 0.74;
  const q = id => el.querySelector('#' + id);
  const sk = q('sk'), bx = q('bx'), pet = q('pet'), fx = q('fx'), end = q('end'), kd = q('kd'), cap = q('cap');
  // canvas mapping (432 × 936, bottom-anchored), see the asset spec
  const C = (x, y) => [x - (432 - w) / 2, y - (936 - h)];
  const [kx, ky] = C(270, 290); kd.style.transform = 'translate(' + kx + 'px,' + ky + 'px)';
  const drift = still ? 0 : t;
  const [c1x, c1y] = C(24, 380), [c2x, c2y] = C(300, 470);
  q('c1').style.transform = 'translate(' + (((c1x - drift * 6) % (w + 100) + w + 100) % (w + 100) - 100) + 'px,' + c1y + 'px)';
  q('c2').style.transform = 'translate(' + (((c2x - drift * 10) % (w + 80) + w + 80) % (w + 80) - 80) + 'px,' + c2y + 'px)';
  const flap = Math.floor(t * 5.5) % 2 ? 'down' : 'up';
  let sx, sy, sc = 1, carry = t < 4;
  const door = [kx + 60 - 84, ky + 50 - 66];
  if (t < 2) { const k = ease(t / 2); sx = lerp(door[0], cx - 20, k); sy = lerp(door[1], h * 0.28, k); sc = lerp(.35, 1, k); }
  else if (t < 4) { const k = ease((t - 2) / 2); sx = lerp(cx - 20, cx - 2, k); sy = lerp(h * 0.28, ground - 150, k); }
  else { const k = ease((t - 4) / 1.6); sx = lerp(cx - 2, -260, k); sy = lerp(ground - 150, -160, k); }
  sk.style.display = t < 5.8 && !still ? 'block' : 'none';
  sk.src = 'art/stork_' + flap + (carry ? '' : '_nb') + '.png';
  sk.style.transform = 'translate(' + sx + 'px,' + sy + 'px) scale(' + sc + ')';
  const pw = 120, petX = cx - pw / 2, petY = ground - pw * 0.97;
  const bw = pw * 0.78, boxX = petX + pw * 0.11, boxY = ground - bw * 0.9;
  bx.style.width = bw + 'px';
  const showBox = (t >= 4 && t < 6) || t >= 7;
  bx.style.display = showBox ? 'block' : 'none';
  if (showBox) { const shake = t > 4.4 && t < 6 ? Math.sin(t * 28) * 4 : 0; bx.src = t >= 7 ? 'art/box_open.png' : 'art/box.png'; bx.style.transform = 'translate(' + boxX + 'px,' + boxY + 'px) rotate(' + shake + 'deg)'; }
  if (t < 6) pet.style.display = 'none'; else {
    pet.style.display = 'block';
    let px = petX, py = petY, src = 36;
    if (t < 7) py = petY + 6 * Math.sin(Math.min(1, (t - 6) / .3) * Math.PI);
    else { const k = Math.min(1, (t - 7) / .6); src = t < 8 ? 18 : 32; px = lerp(petX, petX - pw * 0.55, k); py = lerp(petY, ground - pw * 0.95, k) - Math.sin(k * Math.PI) * pw * 0.5; }
    pet.src = SP(src); pet.style.transform = 'translate(' + px + 'px,' + py + 'px)';
  }
  let f = '';
  if (t < 2.4 && !still) [[18, 6], [96, 22]].forEach(([dx, dy], i) => { const op = .3 + .7 * Math.abs(Math.sin(t * 3 + i * 1.7)); f += '<img class="sprite" src="art/sparkle.png" alt="" style="width:18px;opacity:' + op.toFixed(2) + ';transform:translate(' + (kx + dx) + 'px,' + (ky + dy) + 'px)">'; });
  if (t > 4.4 && t < 6.6) for (let i = 0; i < 5; i++) { const a = i * 1.3 + t * 2, r = 54 + 8 * Math.sin(t * 3 + i); const op = .4 + .6 * Math.abs(Math.sin(t * 4 + i)); f += '<img class="sprite" src="art/sparkle.png" alt="" style="width:21px;opacity:' + op.toFixed(2) + ';transform:translate(' + (cx - 10 + Math.cos(a) * r) + 'px,' + (boxY + bw * .3 + Math.sin(a) * r * .6) + 'px)">'; }
  if (t >= 8) for (let i = 0; i < (still ? 2 : 3); i++) { const k = still ? .3 : ((t - 8) * .8 + i / 3) % 1; f += '<img class="sprite" src="art/heart.png" alt="" style="width:21px;opacity:' + (1 - k).toFixed(2) + ';transform:translate(' + (petX - pw * 0.55 + pw * 0.2 + i * 28) + 'px,' + (ground - pw * 1.25 - k * 40) + 'px)">'; }
  fx.innerHTML = f;
  const line = still ? '' : t >= .2 && t < 2 ? LINES[0] : t >= 2 && t < 4 ? LINES[1] : '';
  const op = still ? 0 : t < .2 ? 0 : t < .6 ? (t - .2) / .4 : t > 3.6 && t < 4 ? (4 - t) / .4 : line ? 1 : 0;
  if (cap.dataset.l !== line && line) { cap.textContent = line; cap.dataset.l = line; }
  cap.style.opacity = op.toFixed(2);
  q('rmstory').textContent = still ? LINES.join(' ') : '';
  end.classList.toggle('show', t >= 8.2);
}
function playStork() {
  const el = $('stage'); if (!el) return;
  if (RM()) { storkFrame(9, el, true); $('clock').textContent = 'Reduced motion: still final frame'; play('chime'); return; }
  t0 = performance.now(); let lastFlap = -1; const cues = {};
  const cue = (k, at, t, fn) => { if (t >= at && !cues[k]) { cues[k] = 1; fn(); } };
  const loop = now => { const t = Math.min(9, (now - t0) / 1000); storkFrame(t, el); $('clock').textContent = t.toFixed(1) + ' s · placeholder art and sounds';
    const fl = Math.floor(t * 5.5); if (t < 5.8 && fl !== lastFlap && fl % 2 === 1) { lastFlap = fl; play('wing'); }
    cue('land', 4, t, () => play('land')); cue('s1', 4.6, t, () => play('sparkle')); cue('s2', 5.6, t, () => play('sparkle')); cue('pop', 6, t, () => play('pop')); cue('hop', 7, t, () => play('hop')); cue('end', 8, t, () => play('chime'));
    if (t < 9) raf = requestAnimationFrame(loop); };
  raf = requestAnimationFrame(loop);
}

/* ---------- draw ---------- */
function draw() {
  const ph = $('phone'); ph.style.width = W.w + 'px'; ph.style.height = H[W.w] + 'px';
  let h = '';
  if (S.scr === 'welcome') h = welcome();
  if (S.scr === 'p1') h = coach(P1[S.step], 1, S.step, P1.length);
  if (S.scr === 'p2notice') h = p2notice();
  if (S.scr === 'p2') h = P2[S.step].card ? card2(P2[S.step].card) : coach(P2[S.step], 2, S.step, P2.length);
  if (S.scr === 'signup') h = signup();
  if (S.scr === 'demo') h = demoScr();
  if (S.scr === 'stork') h = stork();
  if (S.scr === 'name') h = nameScr();
  if (S.scr === 'home') h = home();
  ph.innerHTML = '<div class="scr">' + h + '</div>' + (S.scr === 'home' ? '' : help);
  if (S.scr === 'stork') playStork();
  const nk = S.scr === 'signup' && S.mode === 'signin' ? 'signin' : S.scr;
  $('notes').innerHTML = NOTES[nk] || '';
  document.querySelectorAll('#jump .chip').forEach(b => b.classList.toggle('on', b.dataset.k === nk));
  document.querySelectorAll('#wid .chip').forEach(b => b.classList.toggle('on', +b.dataset.k === W.w));
}
const CHG = '<span class="tag t-chg">changed</span>', SAME = '<span class="tag t-same">same as v1</span>';
const NOTES = {
  welcome: '<h3 style="margin-top:0">Welcome ' + CHG + '</h3><p><b>Changed:</b> the first line now tells the origin story (sky kingdom, newborn BOBOs, the stork). The Q4 promotional line stays as a smaller second line. AI disclosure added to the footnote (PRD S1).</p><p><b>Not here:</b> no demo login buttons. Demo accounts open from a small link at the bottom of Sign in.</p><p class="small">Layout, sprite, type and buttons are the same as v1.</p>',
  p1: '<h3 style="margin-top:0">Tour Part 1 · required ' + CHG + '</h3><p><b>Changed:</b> the card says "Part 1 · required" and "Tutorial · demo data". The HP step no longer states +20 HP as fact; it carries an "example value · not final" tag and says missing a login never costs HP.</p><p><b>Can\'t be bypassed:</b> finishing Part 1 is the only way to reach Create account. Sign in → "New here?" now leads into the tour, not to sign-up.</p><p class="small">Preview uses screenshots of the approved Home. Final build: the real Home components with tutorial data in memory, written to no account.</p>',
  p2notice: '<h3 style="margin-top:0">Part 2 notice ' + SAME + '</h3><p>Only the label changed to "Tutorial · demo data".</p>',
  p2: '<h3 style="margin-top:0">Tour Part 2 · skippable ' + CHG + '</h3><p><b>Changed:</b> HP percentages, days, star counts, time limits and wake-up HP are no longer stated as rules. They are tagged "example value · not final" until you approve the HP mechanics. "Skip the rest" is still on every step.</p>',
  signup: '<h3 style="margin-top:0">Create account ' + CHG + '</h3><p><b>Changed:</b> reachable only after Part 1. "aina" and "jason" are reserved, so normal sign-up can never create or touch a demo account.</p><p class="small">The fields, checks and errors are the same as v1.</p>',
  signin: '<h3 style="margin-top:0">Sign in ' + CHG + '</h3><p><b>Changed:</b></p><ul style="margin:0;padding-left:18px"><li>"New here?" goes to the tour until Part 1 is done.</li><li>An unknown username shows "No account… start with the quick tour", never an account form.</li><li>Typing a demo username here is refused; demo accounts are separate.</li><li>A small, low-contrast "Demo accounts" link sits at the bottom.</li></ul><p class="small">Server rule for the build: Create account needs a Part 1 completion token, so the tour can\'t be skipped by calling the API either.</p>',
  demo: '<h3 style="margin-top:0">Demo accounts <span class="tag t-new">new</span></h3><p>Aina and Jason, already friends, demo week loaded, reset nightly, flagged as demo by the server and isolated from real users. No sign-up, tutorial or stork. No Demo Controls panel (Q12).</p><p class="small">Built from the existing card and button styles.</p>',
  stork: '<h3 style="margin-top:0">Stork opening · 9 s ' + CHG + '</h3><p><b>Changed:</b></p><ul style="margin:0;padding-left:18px"><li>A small sky kingdom on a cloud sits at the upper right; the stork flies out of it, growing as it comes closer.</li><li>Two short story lines show at 0.2–2 s and 2–4 s.</li><li>Gentler placeholder sounds: soft wing whoosh, landing, sparkle, box pop, hop, welcome chime.</li><li>Reduced motion: still final frame with both story lines and the button.</li></ul><p><b>Same:</b> 9 s timing, Skip, sound off by default, BOBO sprites 36 → 18 → 32.</p><p class="small"><span class="tag t-sim">placeholder</span> Kingdom, stork, box, sky and sounds are placeholders. The final art and sounds are specified below.</p>',
  name: '<h3 style="margin-top:0">Name your BOBO ' + CHG + '</h3><p><b>Changed:</b> one story line ("came all the way from the sky kingdom") and the colour rule: 7 colours unlock after 14 login days in a row. Missing a day never costs HP or removes anything. Colour changes are silent.</p>',
  home: '<h3 style="margin-top:0">Home ' + SAME + '</h3><p>Unchanged. New users, returning users and demo accounts all land here.</p>',
};
[['welcome', 'Welcome'], ['p1', 'Tour Part 1'], ['p2notice', 'Part 2 notice'], ['p2', 'Tour Part 2'], ['signup', 'Create account'], ['signin', 'Sign in'], ['demo', 'Demo accounts'], ['stork', 'Stork opening'], ['name', 'Name'], ['home', 'Home']].forEach(([k, n]) => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = n; b.dataset.k = k; b.onclick = () => { if (k === 'signup') { S.p1done = true; S.mode = 'signup'; } if (k === 'signin') { S.mode = 'signin'; k = 'signup'; } go(k); }; $('jump').append(b); });
[360, 390, 430].forEach(w => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = w + ' px'; b.dataset.k = w; b.onclick = () => { W.w = w; draw(); }; $('wid').append(b); });
$('rmc').onchange = () => { document.body.classList.toggle('rm', RM()); draw(); };

/* key frames strip */
(function frames() {
  const T = [[1, 'Leaves the sky kingdom (0–2 s)'], [3, 'Delivery (2–4 s)'], [5, 'Box shakes, sparkles (4–6 s)'], [6.5, 'BOBO peeks out (36)'], [7.3, 'BOBO jumps out (18)'], [8.6, 'Hearts + welcome (32)']];
  $('frames').innerHTML = T.map((f, i) => '<figure><figcaption class="small">' + f[1] + '</figcaption><div class="phone" style="width:190px;height:411px;border-radius:16px"><div class="stage" id="kf' + i + '" style="width:390px;height:844px;transform:scale(.487);transform-origin:0 0">' + stageInner() + '</div></div></figure>').join('');
  T.forEach((f, i) => storkFrame(f[0], $('kf' + i)));
})();
draw();
