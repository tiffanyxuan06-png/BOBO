/* BOBO first-run preview (simulated; nothing is saved) */
const $ = id => document.getElementById(id);
const SP = n => 'sprites/' + String(n).padStart(2, '0') + '.png';
const W = { w: 390 }, H = { 360: 780, 390: 844, 430: 932 };
let S = { scr: 'welcome', step: 0, mode: 'signup', form: { user: '', email: '', pass: '', adult: false, pdpa: false }, name: 'BOBO', revived: false, sound: false };
const RM = () => $('rmc').checked || matchMedia('(prefers-reduced-motion: reduce)').matches;
const help = '<button class="help" onclick="toast(\'Need help: support lines and the crisis card\')">♥ Need help</button>';
let toastT; function toast(m) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = m; $('phone').append(t); clearTimeout(toastT); toastT = setTimeout(() => t.remove(), 2400); }
function wtoast(m) { $('wt').textContent = m; setTimeout(() => $('wt').textContent = '', 2000); }
function go(scr, step = 0) { stopStork(); S.scr = scr; S.step = step; draw(); }

/* ---------- tour steps: real Home screenshots + coach marks ---------- */
const P1 = [
  { img: 'home_meal', spot: [100, 320, 190, 190], t: 'Meet BOBO', p: 'BOBO lives in your phone and feels your day with you. This is a demo BOBO.' },
  { img: 'home_meal', spot: [102, 315, 63, 44], tap: true, t: 'BOBO reminds you gently', p: 'One reminder at a time, in BOBO\'s bubble. Tap <b>Done</b> when you\'ve eaten.' },
  { img: 'home_done', spot: [10, 62, 238, 39], t: 'Caring for yourself cares for BOBO', p: 'Logging a meal gave BOBO +20 HP. If nothing is updated for a day, HP slowly goes down.' },
  { img: 'home_meal', spot: [212, 589, 82, 68], tap: true, t: 'Tell BOBO how you feel', p: 'Check in once a day, and any time your mood changes. Tap <b>Check in</b>.' },
  { img: 'home_sad', spot: [100, 320, 190, 190], t: 'BOBO feels with you', p: 'On a hard day BOBO stays with you. It never blames you.' },
  { img: 'home_hug', spot: [88, 252, 290, 124], t: 'Friends can send hugs', p: 'Your Care Circle can send hugs and flowers. Your moods, chats and memories stay private.' },
  { img: 'home_high', spot: [88, 252, 290, 140], t: 'Your watch shapes BOBO\'s day', p: 'When your watch\'s stress score is high, BOBO asks how you feel. Your answer always counts more than the watch.' },
];
const P2 = [
  { img: 'home_hp40', spot: [10, 62, 238, 39], t: '1 day with no updates', p: 'A missing update doesn\'t mean you skipped anything. BOBO just gets a little tired: HP 40%.' },
  { img: 'home_hp20', spot: [88, 252, 290, 98], t: '2 days', p: 'BOBO is tired. One small care action, like logging a snack, helps.' },
  { card: 'faint' }, { card: 'revived' }, { card: 'goodbye' },
  { img: 'memorial_after', spot: [12, 672, 217, 56], t: 'The Memorial', p: 'A tomb stays in your Memorial garden. Friends can send flowers once a day. The cause is never shown to them.' },
];
function coach(st, part, i, n) {
  const k = W.w / 390, [x, y, w, h] = st.spot.map(v => v * k);
  const low = y > 420 * k;
  return '<img class="shot" src="shots/' + st.img + '.png" alt="Home screen, demo">' +
    '<div class="dim" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px"></div>' +
    (st.tap ? '<button class="spot pulse" aria-label="Tap here" style="left:' + x + 'px;top:' + y + 'px;width:' + w + 'px;height:' + h + 'px;z-index:25" onclick="next()"></button>' : '') +
    '<div class="coach" style="' + (low ? 'top:62px' : 'bottom:16px') + '"><div class="card"><span class="demo">Tour · demo data</span> <span class="small">Part ' + part + '</span><h3>' + st.t + '</h3><p>' + st.p + '</p>' +
    '<div class="crow"><div class="dots">' + Array.from({ length: n }, (_, j) => '<i class="' + (j === i ? 'on' : '') + '"></i>').join('') + '</div>' +
    (st.tap ? '<span class="hint">Tap the glowing spot</span>' : '<button class="chip p sm" onclick="next()">' + (part === 1 && i === n - 1 ? 'Continue' : part === 2 && i === n - 1 ? 'Finish tour' : 'Next') + '</button>') + '</div>' +
    (part === 2 ? '<div style="text-align:right;margin-top:4px"><button class="link" onclick="go(\'signup\')">Skip the rest</button></div>' : '') + '</div></div>';
}
function card2(kind) {
  const skip = '<button class="link" onclick="go(\'signup\')">Skip the rest</button>';
  const hdr = '<span class="demo">Tour · demo data</span> <span class="small">Part 2</span>';
  if (kind === 'faint') return '<div class="center">' + hdr + '<div class="small">Day 3 · HP 0</div><img class="px" src="' + SP(4) + '" alt="BOBO fainted" style="width:160px"><h2 class="ttl" style="font-size:24px">BOBO fainted</h2><p class="lead">Tap Revive to use 1 of 3 stars. Then do one care action within 24 hours, and BOBO wakes up with 60 HP.</p><div class="btns"><button class="chip p" onclick="next()">Revive (3 left)</button></div>' + skip + '</div>';
  if (kind === 'revived') return '<div class="center">' + hdr + '<img class="px" src="' + SP(18) + '" alt="BOBO cheerful" style="width:160px"><h2 class="ttl" style="font-size:24px">BOBO is back ♡</h2><p class="lead">HP 60 · 2 stars left. If no care happens within 24 hours, or no stars are left, BOBO passes away.</p><div class="btns"><button class="chip p" onclick="next()">Next</button></div>' + skip + '</div>';
  if (kind === 'goodbye') return '<div class="center">' + hdr + '<div style="width:120px;height:120px;border:4px solid #B9926B;background:#FFF8EF;border-radius:6px;padding:6px"><img class="px" src="' + SP(9) + '" alt="Memorial photo of BOBO" style="width:100%"></div><h2 class="ttl" style="font-size:22px">BOBO\'s journey has ended</h2><p class="lead">Thank you for caring for BOBO. Its memory stays in your Memorial.</p><div class="card" style="text-align:left;max-width:320px;width:100%"><b>How are you doing?</b><div class="small" style="margin-top:2px">It\'s okay to feel sad. Need help is always at the top.</div></div><div class="btns"><button class="chip p" onclick="next()">Visit the Memorial</button></div>' + skip + '</div>';
}
function next() {
  if (S.scr === 'p1') { if (S.step < P1.length - 1) { S.step++; draw(); } else go('p2notice'); return; }
  if (S.scr === 'p2') { if (S.step < P2.length - 1) { S.step++; draw(); } else go('signup'); }
}

/* ---------- screens ---------- */
function welcome() {
  return '<div class="center"><img class="px" src="' + SP(32) + '" alt="BOBO waving hello" style="width:170px"><h1 class="ttl" style="font-size:40px">BOBO</h1><p class="lead">Meet BOBO, your virtual companion for everyday care, emotional check-ins and little moments of connection.</p>' +
    '<div class="btns"><button class="chip p" onclick="go(\'p1\')">Take the quick tour</button><button class="chip" onclick="S.mode=\'signin\';go(\'signup\')">I already have an account</button></div>' +
    '<p class="small" style="max-width:300px">New here? The tour comes first; it shows how caring for BOBO works. For ages 18+.</p></div>';
}
function p2notice() {
  return '<div class="center"><span class="demo">Tour · demo data</span><img class="px" src="' + SP(23) + '" alt="BOBO drowsy" style="width:130px"><h2 class="ttl" style="font-size:24px">Part 2 · when BOBO isn\'t cared for</h2>' +
    '<p class="lead">This part shows what happens when BOBO\'s status isn\'t updated for a while, including BOBO passing away and the Memorial. It\'s demo data; your own BOBO isn\'t affected.</p>' +
    '<div class="btns"><button class="chip p" onclick="go(\'p2\')">Watch Part 2</button><button class="chip" onclick="go(\'signup\')">Skip to sign up</button></div><p class="small">You can also skip at any point.</p></div>';
}
function signup() {
  const f = S.form, up = S.mode === 'signup';
  const taken = f.user.trim().toLowerCase() === 'aina' || f.user.trim().toLowerCase() === 'jason';
  const okEmail = /^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(f.email), okPass = f.pass.length >= 8;
  const valid = up ? (f.user.trim().length >= 3 && !taken && okEmail && okPass && f.adult && f.pdpa) : (f.user.trim() && f.pass);
  return '<div class="form"><h2 class="ttl" style="font-size:26px">' + (up ? 'Create your account' : 'Welcome back') + '</h2><p class="small" style="margin:0">' + (up ? 'Your own BOBO starts after you sign up. There\'s no guest mode.' : 'Sign in to continue your BOBO journey.') + '</p>' +
    '<div class="field"><label for="u">' + (up ? 'Username' : 'Username or email') + '</label><input id="u" autocomplete="username" value="' + esc(f.user) + '" oninput="S.form.user=this.value;rf()">' + (up && taken ? '<div class="err">That username is taken. Try another.</div>' : '') + '</div>' +
    (up ? '<div class="field"><label for="e">Email</label><input id="e" type="email" autocomplete="email" value="' + esc(f.email) + '" oninput="S.form.email=this.value;rf()">' + (f.email && !okEmail ? '<div class="err">Check the email address.</div>' : '') + '</div>' : '') +
    '<div class="field"><label for="pw">Password</label><input id="pw" type="password" autocomplete="' + (up ? 'new-password' : 'current-password') + '" value="' + esc(f.pass) + '" oninput="S.form.pass=this.value;rf()">' + (up && f.pass && !okPass ? '<div class="err">At least 8 characters.</div>' : '') + '</div>' +
    (up ? '<label class="check"><input type="checkbox" ' + (f.adult ? 'checked' : '') + ' onchange="S.form.adult=this.checked;rf()"> I\'m 18 or older.</label><label class="check"><input type="checkbox" ' + (f.pdpa ? 'checked' : '') + ' onchange="S.form.pdpa=this.checked;rf()"> I agree that BOBO stores my data only to run the app, as described in the privacy notice (PDPA). I can delete it any time.</label>' : '') +
    '<button class="chip p" style="min-height:50px" ' + (valid ? '' : 'disabled') + ' onclick="' + (up ? 'go(\'stork\')' : 'toast(\'Signed in · goes to your Home (simulated)\')') + '">' + (up ? 'Create account' : 'Sign in') + '</button>' +
    '<button class="link" onclick="S.mode=\'' + (up ? 'signin' : 'signup') + '\';rf()">' + (up ? 'Already have an account? Sign in' : 'New here? Create an account') + '</button>' +
    '<p class="small" style="margin:0">Preview only: nothing is sent. Try the username "aina" to see the taken error.</p></div>';
}
function rf() { const a = document.activeElement && document.activeElement.id; const pos = a && document.activeElement.selectionStart; draw(); if (a) { const e = $(a); if (e) { e.focus(); try { e.setSelectionRange(pos, pos); } catch (x) {} } } }
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
function nameScr() {
  return '<div class="center"><img class="px" src="' + SP(32) + '" alt="BOBO greeting" style="width:160px"><h2 class="ttl" style="font-size:26px">Name your BOBO</h2>' +
    '<div class="field" style="width:100%;max-width:320px;text-align:left"><label for="nm">Name</label><input id="nm" maxlength="16" value="' + esc(S.name) + '" oninput="S.name=this.value"><div class="small" style="margin-top:4px">"BOBO" is the default. You can rename BOBO later in Me.</div></div>' +
    '<p class="small" style="max-width:300px">Everyone\'s first BOBO has the same fur colour. More colours unlock later.</p>' +
    '<div class="btns"><button class="chip p" onclick="go(\'home\')">Start our journey</button></div></div>';
}
function home() { return '<img class="shot" src="shots/home_new.png" alt="Home, the existing approved design"><div class="coach" style="bottom:90px"><div class="card"><b>Home · unchanged</b><div class="small">The existing approved Home. A new BOBO starts at 100 HP and asks how your day is going.</div><div class="crow"><span></span><button class="chip sm" onclick="go(\'welcome\')">Restart preview</button></div></div></div>'; }

/* ---------- 9 s stork opening (placeholder art) ---------- */
let raf = 0, t0 = 0, audio = null;
function stork() {
  return '<div class="stage" id="stage"><img class="bg" src="art/scene.png" alt=""><img class="sprite" id="sk" src="art/stork_up.png" alt="" style="width:168px"><img class="sprite" id="bx" src="art/box.png" alt="" style="width:66px;display:none">' +
    '<img class="sprite" id="pet" src="' + SP(36) + '" alt="BOBO" style="width:120px;display:none"><img class="sprite" id="bxf" src="art/box_front.png" alt="" style="width:66px;display:none"><div id="fx"></div>' +
    '<div class="endtxt" id="end"><div class="ttl">Your life grows a little life.</div><button class="chip p" style="min-height:50px;padding:0 26px" onclick="go(\'name\')">Meet Your BOBO</button></div></div>' +
    '<button class="chip sm skip" onclick="go(\'name\')">Skip</button><button class="chip sm snd" aria-pressed="' + S.sound + '" onclick="S.sound=!S.sound;this.textContent=S.sound?\'🔊 Sound on\':\'🔈 Sound off\';this.setAttribute(\'aria-pressed\',S.sound)">' + (S.sound ? '🔊 Sound on' : '🔈 Sound off') + '</button>' +
    '<div class="small" style="position:absolute;left:12px;bottom:10px;z-index:41;background:rgba(255,248,239,.85);border-radius:6px;padding:0 6px" id="clock"></div>';
}
function stopStork() { cancelAnimationFrame(raf); raf = 0; }
function tone(f, d, type = 'sine', v = .05) { if (!S.sound) return; audio = audio || new (window.AudioContext || window.webkitAudioContext)(); const o = audio.createOscillator(), g = audio.createGain(); o.type = type; o.frequency.value = f; g.gain.value = v; g.gain.exponentialRampToValueAtTime(.0001, audio.currentTime + d); o.connect(g); g.connect(audio.destination); o.start(); o.stop(audio.currentTime + d); }
const lerp = (a, b, k) => a + (b - a) * Math.max(0, Math.min(1, k));
const ease = k => k < 0 ? 0 : k > 1 ? 1 : k * k * (3 - 2 * k);
function storkFrame(t, el) {   // pure function of time, used by the animation and the key-frame strip
  const w = el.clientWidth, h = el.clientHeight, cx = w / 2, ground = h * 0.74;
  const sk = el.querySelector('#sk'), bx = el.querySelector('#bx'), pet = el.querySelector('#pet'), bxf = el.querySelector('#bxf'), fx = el.querySelector('#fx'), end = el.querySelector('#end');
  const flap = Math.floor(t * 5.5) % 2 ? 'down' : 'up';
  let sx, sy, carry = t < 4;
  if (t < 2) { const k = ease(t / 2); sx = lerp(w + 20, cx - 20, k); sy = lerp(-140, h * 0.28, k); }
  else if (t < 4) { const k = ease((t - 2) / 2); sx = lerp(cx - 20, cx - 2, k); sy = lerp(h * 0.28, ground - 150, k); }
  else { const k = ease((t - 4) / 1.6); sx = lerp(cx - 2, -260, k); sy = lerp(ground - 150, -160, k); }
  sk.style.display = t < 5.8 ? 'block' : 'none';
  sk.src = 'art/stork_' + flap + (carry ? '' : '_nb') + '.png';
  sk.style.transform = 'translate(' + sx + 'px,' + sy + 'px)';
  // the box sits on the ground from 4 s; sprite 36 has the same box, so at 6 s the sprite takes over
  const pw = 120 * (parseFloat(pet.style.width) / 120 || 1), petX = cx - pw / 2, petY = ground - pw * 0.97;
  const bw = pw * 0.78, boxX = petX + pw * 0.11, boxY = ground - bw * 0.9;
  bx.style.width = bw + 'px'; bxf.style.display = 'none';
  const showBox = (t >= 4 && t < 6) || t >= 7;
  bx.style.display = showBox ? 'block' : 'none';
  if (showBox) { const shake = t > 4.4 && t < 6 ? Math.sin(t * 28) * 4 : 0; bx.src = t >= 7 ? 'art/box_open.png' : 'art/box.png'; bx.style.transform = 'translate(' + boxX + 'px,' + boxY + 'px) rotate(' + shake + 'deg)'; }
  // BOBO: peeks from the box (36) 6.0–7.0, jumps out with a happy blink (18) 7.0–8.0, greets (32) from 8.0
  if (t < 6) pet.style.display = 'none'; else {
    pet.style.display = 'block'; pet.style.clipPath = 'none';
    let px = petX, py = petY, src = 36;
    if (t >= 6 && t < 7) { py = petY + 6 * Math.sin(Math.min(1, (t - 6) / .3) * Math.PI); }
    else { const k = Math.min(1, (t - 7) / .6); src = t < 8 ? 18 : 32; px = lerp(petX, petX - pw * 0.55, k); py = lerp(petY, ground - pw * 0.95, k) - Math.sin(k * Math.PI) * pw * 0.5; }
    pet.src = SP(src); pet.style.transform = 'translate(' + px + 'px,' + py + 'px)';
  }
  // sparkles 4.4–6.4 around the box, hearts from 8.0 above BOBO
  let f = '';
  if (t > 4.4 && t < 6.6) for (let i = 0; i < 5; i++) { const a = i * 1.3 + t * 2, r = 54 + 8 * Math.sin(t * 3 + i); const op = .4 + .6 * Math.abs(Math.sin(t * 4 + i)); f += '<img class="sprite" src="art/sparkle.png" alt="" style="width:21px;opacity:' + op.toFixed(2) + ';transform:translate(' + (cx - 10 + Math.cos(a) * r) + 'px,' + (boxY + bw * .3 + Math.sin(a) * r * .6) + 'px)">'; }
  if (t >= 8) for (let i = 0; i < 3; i++) { const k = ((t - 8) * .8 + i / 3) % 1; f += '<img class="sprite" src="art/heart.png" alt="" style="width:21px;opacity:' + (1 - k).toFixed(2) + ';transform:translate(' + (petX - pw * 0.55 + pw * 0.2 + i * 28) + 'px,' + (ground - pw * 1.25 - k * 40) + 'px)">'; }
  fx.innerHTML = f;
  end.classList.toggle('show', t >= 8.2);
}
function playStork() {
  const el = $('stage'); if (!el) return;
  if (RM()) { storkFrame(9, el); $('clock').textContent = 'Reduced motion: final frame only'; return; }
  t0 = performance.now(); let lastFlap = -1, cues = {};
  const cue = (k, fn) => { if (!cues[k]) { cues[k] = 1; fn(); } };
  const loop = now => { const t = Math.min(9, (now - t0) / 1000); storkFrame(t, el); $('clock').textContent = t.toFixed(1) + ' s · placeholder art';
    const fl = Math.floor(t * 5.5); if (t < 5.8 && fl !== lastFlap && fl % 2 === 0) { lastFlap = fl; tone(180, .12, 'triangle', .03); }
    if (t >= 4) cue('land', () => tone(90, .25, 'sine', .08)); if (t >= 4.6) cue('sp1', () => tone(1320, .3, 'sine', .03)); if (t >= 5.6) cue('sp2', () => tone(1568, .3, 'sine', .03)); if (t >= 8) cue('end', () => tone(1047, .5, 'sine', .03));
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
  if (S.scr === 'stork') h = stork();
  if (S.scr === 'name') h = nameScr();
  if (S.scr === 'home') h = home();
  ph.innerHTML = '<div class="scr">' + h + '</div>' + (S.scr === 'home' ? '' : help);
  if (S.scr === 'stork') playStork();
  $('notes').innerHTML = NOTES[S.scr] || '';
  document.querySelectorAll('#jump .chip').forEach(b => b.classList.toggle('on', b.dataset.k === S.scr));
  document.querySelectorAll('#wid .chip').forEach(b => b.classList.toggle('on', +b.dataset.k === W.w));
}
const NOTES = {
  welcome: '<h3 style="margin-top:0">Welcome <span class="tag t-new">new</span></h3><p>Replaces the egg and the guest option. Uses the requirements\' promotional intro (Q4) as the welcome line. New users go to the tour first (Q11). Returning users sign in directly, which doesn\'t bypass anything: the tour is for new accounts.</p><p class="small">Open: PRD D17 also puts "Load Demo Experience" (Aina / Jason demo logins) here. The requirements file doesn\'t mention it, so it\'s left out until you decide.</p>',
  p1: '<h3 style="margin-top:0">Tour Part 1 · can\'t be skipped <span class="tag t-new">new</span></h3><p>7 short steps on the real Home: meet BOBO, a reminder, Done → +20 HP, check in, BOBO comforts you, friends\' hugs, the watch stress check. Two steps need a tap on the glowing spot. There\'s no Skip button in Part 1 (Q11).</p><p class="small">In the app this runs in the browser only, with demo data, and writes nothing (handoff prompt 4F).</p>',
  p2notice: '<h3 style="margin-top:0">Part 2 notice <span class="tag t-new">new</span></h3><p>A gentle warning before the neglect, death and Memorial part, with Skip. Wording follows the approved no-guilt rules: "status isn\'t updated", never "you neglected".</p>',
  p2: '<h3 style="margin-top:0">Tour Part 2 · skippable <span class="tag t-new">new</span></h3><p>HP 40% → HP 20% (23 drowsy, approved wording) → faint (04) → revive with a star → passing away (static memorial photo) → Memorial and flowers. "Skip the rest" is on every step.</p><p class="small">The faint, revived and goodbye cards are new screens built from the existing card, button and sprite styles. HP rules are unchanged.</p>',
  signup: '<h3 style="margin-top:0">Sign up / sign in <span class="tag t-new">new</span></h3><p>Everyone signs in before their own BOBO (Q6). No guest mode. Username, email, password, 18+ and PDPA consent; the button stays disabled until all are valid, with inline errors. Uses Santai sign-in, as in the repo.</p>',
  stork: '<h3 style="margin-top:0">Stork opening · 9 s <span class="tag t-new">new</span></h3><p>Follows the requirements storyboard: stork flies in from the top right (0–2 s), sets the box down (2–4 s), flies off as the box shakes and sparkles (4–6 s), BOBO peeks out (36), jumps out and smiles (18 → 32) (6–8 s), hearts, then "Your life grows a little life." and "Meet Your BOBO" (8–9 s).</p><p>Skip is always there. Sound is off by default; the tones are placeholders for the wing, landing and sparkle sounds. Reduced motion shows the final frame.</p><p class="small"><span class="tag t-sim">placeholder</span> The stork, box and sky are my pixel placeholders. Final art should come from AI, like the room; I can write a short stork asset spec.</p>',
  name: '<h3 style="margin-top:0">Name your BOBO <span class="tag t-new">new</span></h3><p>"BOBO" is the default name and can be changed (Q3). No colour picker: every first BOBO has the same fur colour.</p><p class="small">Open: how colours unlock. The requirements say a 14-day login streak; PRD D19 and the repo rules say growth bar, no streaks. The line stays neutral until you decide.</p>',
  home: '<h3 style="margin-top:0">Home · unchanged <span class="tag t-same">existing</span></h3><p>The first-run flow ends on the existing approved Home.</p>',
};
[['welcome', 'Welcome'], ['p1', 'Tour Part 1'], ['p2notice', 'Part 2 notice'], ['p2', 'Tour Part 2'], ['signup', 'Sign up'], ['stork', 'Stork opening'], ['name', 'Name'], ['home', 'Home']].forEach(([k, n]) => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = n; b.dataset.k = k; b.onclick = () => go(k); $('jump').append(b); });
[360, 390, 430].forEach(w => { const b = document.createElement('button'); b.className = 'chip sm'; b.textContent = w + ' px'; b.dataset.k = w; b.onclick = () => { W.w = w; draw(); }; $('wid').append(b); });
$('rmc').onchange = () => { document.body.classList.toggle('rm', RM()); draw(); };

/* key frames strip */
(function frames() {
  const T = [[1, 'Stork arrives (0–2 s)'], [3, 'Delivery (2–4 s)'], [5, 'Box shakes, sparkles (4–6 s)'], [6.5, 'BOBO peeks out (36)'], [7.3, 'BOBO jumps out'], [8.6, 'Hearts + welcome (8–9 s)']];
  $('frames').innerHTML = T.map((f, i) => '<figure><figcaption class="small">' + f[1] + '</figcaption><div class="phone" style="width:190px;height:338px;border-radius:16px"><div class="stage" id="kf' + i + '"><img class="bg" src="art/scene.png" alt=""><img class="sprite" id="sk" src="art/stork_up.png" alt="" style="width:84px"><img class="sprite" id="bx" src="art/box.png" alt="" style="width:33px;display:none"><img class="sprite" id="pet" src="sprites/36.png" alt="" style="width:60px;display:none"><img class="sprite" id="bxf" src="art/box_front.png" alt="" style="width:33px;display:none"><div id="fx"></div><div class="endtxt" id="end" style="bottom:20px"><div class="ttl" style="font-size:12px;margin-bottom:4px">Your life grows a little life.</div><span class="chip p sm" style="min-height:24px;font-size:10px">Meet Your BOBO</span></div></div></div></figure>').join('');
  // the strip is half size: scale positions by drawing at full size then shrinking
  T.forEach((f, i) => { const el = $('kf' + i); el.style.width = '390px'; el.style.height = '694px'; el.style.transform = 'scale(.487)'; el.style.transformOrigin = '0 0'; el.querySelectorAll('img.sprite').forEach(im => im.style.width = (parseFloat(im.style.width) * 2) + 'px'); el.querySelector('#end .ttl').style.fontSize = '24px'; el.querySelector('#end').style.bottom = '60px'; el.querySelector('#end .chip').style.cssText = 'min-height:50px;font-size:15px;padding:0 26px'; storkFrame(f[0], el); });
})();

/* decisions */
$('decide').innerHTML = '<h2>What changes, and what needs your decision</h2><table><tr><th>Item</th><th>Change</th><th>Type</th></tr>' +
  [['Egg', 'Replaced by the 9 s stork opening', 'new screen'], ['Guest option', 'Removed; sign up / sign in only', 'new screen'], ['Tour', 'Part 1 (mandatory) + Part 2 (skippable) before sign-up', 'new screens'], ['Watch', '+ hearts, + nudge with Send hug, inside the existing sheet; desktop frame beside the phone', 'content'], ['Mochi', '→ BOBO in all 8 places in Memories', 'content'], ['Body', 'No change', '–'], ['Everything else', 'No change', '–']].map(r => '<tr><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td><td>' + r[2] + '</td></tr>').join('') + '</table>' +
  '<h3 style="margin:14px 0 6px">Needs your decision (requirements file vs PRD v3.1)</h3><table><tr><th>Topic</th><th>Requirements file</th><th>PRD v3.1 / repo rules</th><th>In this preview</th></tr>' +
  [['Colour unlock', '14 consecutive login days', 'Growth bar; no streaks (D19, repo rule 1)', 'Neutral line: "More colours unlock later"'], ['Demo accounts', 'Not mentioned', 'Load Demo Experience with Aina / Jason logins (D17)', 'Left out'], ['Presenter controls', 'Q12: none', 'S27 Demo Controls for demo accounts', 'Left out'], ['AI pipeline', 'Keyword screen, classifier only when flagged, streaming allowed', 'Qwen3Guard on every message and reply; no streaming (D20, repo rule 2)', 'Not part of this UI work'], ['Opening sounds', 'Wing, landing and sparkle sounds', 'D21: stork sounds only, colour unlocks silent', 'Placeholder tones, off by default']].map(r => '<tr><td><b>' + r[0] + '</b></td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td></tr>').join('') + '</table>';
draw();
