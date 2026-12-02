/* static tabs: before / after, animations, sprite map, decisions */
(function () {
const TAG = { bug: ['t-bug', 'Confirmed bug'], ok: ['t-ok', 'Approved'], opt: ['t-opt', 'Optional'], fe: ['t-fe', 'Frontend'], be: ['t-be', 'Backend'], ai: ['t-ai', 'AI behaviour'], sim: ['t-sim', 'Simulated'], prd: ['t-prd', 'PRD decision'], doc: ['t-prd', 'Doc change (proposed)'] };
const tags = t => t.split(' ').map(k => '<span class="tag ' + TAG[k][0] + '">' + TAG[k][1] + '</span>').join('');

/* ---------- before / after ---------- */
const BA = [
  ['Fix 1 · Home "Not yet": hungry face + water line', 'before_home_notyet', 'after_home_notyet', 'ok bug fe', ['Before: 10 hungry with "a glass of water is a good start".', 'After: "Busy or not hungry? Even a small snack later counts." with Busy / Not hungry.']],
  ['Fix 1 · water only after "Not hungry"', 'after_home_notyet', 'after_home_water', 'ok fe', ['BOBO switches to 12 drinking with "Then a few sips of water with me?". Face, line and buttons all say water. Try it live in tab 1 → Meal reminder → Not yet → Not hungry.']],
  ['Fix 3 · meal reminder face', 'before_home_idle', 'after_home_meal', 'ok bug fe', ['Before: 33 busy fanning (watch score) while asking about a meal.', 'After: 10 hungry while the meal reminder is in the bubble. The watch score stays as window weather.', 'Fix 12: the "draft emote" label is gone.']],
  ['Fixes 4 + 10 · one context per bubble, stress check first', 'before_home_high', 'after_home_high', 'ok bug fe prd', ['Before: breathe line and meal buttons in one bubble.', 'After: the eligible stress check asks how you feel; the meal waits in 🔔. Live version uses the PRD wording: "BOBO noticed a busy body signal. How do you feel?".']],
  ['Fix 5 · Watch matches Home', 'before_home_watch', 'after_home_watch', 'ok bug fe sim', ['Before: Home 33, watch 18 for the same moment.', 'After: the watch reads the same resolved state (10 here).']],
  ['Fix 6 · Chat header', 'before_chat', 'after_chat', 'ok bug fe', ['Before: always 31 celebrating.', 'After: rests on 18; 31 only for 2.5 s after a win, then the resolver runs again. In a hard chat it rests on 15 or 09.']],
  ['Fix 7 · Memories mood → face', 'before_memories', 'after_memories', 'ok bug fe', ['Before: "The walk helped" (Relieved) shows 23 drowsy.', 'After: 09 relieved. Memory text and mood are never changed.']],
  ['Fix 9 · Friends hug faces (V8 layout unchanged)', 'before_friends_hug', 'after_friends_hug', 'ok fe prd', ['Sender: 32 → 15 loving. Receiver: 15 → 20 heart eyes. Only the two sprites change.']],
  ['Memorial portrait (decision 2)', 'before_memorial', null, 'ok prd doc', ['No visual change: the original portrait stays.', 'It is now defined as a static memorial photo: never animated, never driven by the resolver, even with motion on. Lifecycle rule gets an explicit exception.']],
  ['New states from the same resolver', 'after_home_sad', 'after_home_hug', 'ok fe', ['Left: you say sad → 25 for 1.5 s, then 15 comfort.', 'Right: hug arrives → 20 heart eyes for 2.5 s, then the latest context. In a hard moment the hug uses 15 instead (open item C).']],
  ['More states', 'after_home_done', 'after_home_nodata', 'ok fe', ['Left: task done → 31 + hop for 2.5 s.', 'Right: no data → 03 curious asks instead of guessing.']],
  ['Sleep and stretch reminders', 'after_home_sleep', 'after_home_stretch', 'ok fe', ['Left: 23 drowsy + wind-down line.', 'Right: 35 exercise (draft) + stretch line.']],
];
document.getElementById('baList').innerHTML = BA.map(([t, b, a, tg, pts]) => '<div class="card"><h3 style="font-size:17px">' + t + '</h3><div>' + tags(tg) + '</div><div class="pair"' + (a ? '' : ' style="grid-template-columns:1fr"') + '><figure><figcaption>' + (b.startsWith('before') ? 'Current' : 'Step 1') + '</figcaption><img loading="lazy" src="shots/' + b + '.png" alt=""></figure>' + (a ? '<figure><figcaption>Proposed</figcaption><img loading="lazy" src="shots/' + a + '.png" alt=""></figure>' : '') + '</div><ul>' + pts.map(p => '<li>' + p + '</li>').join('') + '</ul></div>').join('');

/* ---------- animations ---------- */
const SEQ = [
  ['Meal → Done', [[10, 'idle', 'Have you eaten yet?'], [11, 'squish', 'Yum! You ate? Me too ♡'], [31, 'hop', 'Yay! You did it ♡'], [18, 'idle', 'Resolver runs again: nothing due → 18']]],
  ['Meal → Not yet → Not hungry → water', [[10, 'idle', 'Have you eaten yet?'], [10, 'squish', 'Busy or not hungry?'], [12, 'idle', 'Then a few sips of water with me?'], [12, 'squish', 'Gulp gulp… refreshing!'], [31, 'hop', 'Yay!']]],
  ['Celebration ends, water now due', [[31, 'hop', 'Yay! You did it ♡'], [12, 'idle', 'Water break with me? (new latest context)']]],
  ['You say sad while a meal is due', [[26, 'squish', '(BOBO feels it with you)'], [15, 'idle', "I'm here with you. It's okay to rest."], [10, 'idle', 'After you answer: Have you eaten yet?']]],
  ['High watch stress, eligible', [[34, 'idle', 'BOBO noticed a busy body signal. How do you feel?'], [28, 'squish', 'You: stressed'], [9, 'breathe', 'Want to breathe with me for a minute?']]],
  ['Hug arrives', [[18, 'idle', '…'], [20, 'hop', 'Jason sent you a hug ♡ +10 HP'], [18, 'idle', 'Latest context again']]],
  ['Hug arrives in a hard moment', [[15, 'idle', "I'm here with you."], [15, 'squish', 'Jason sent you a hug ♡'], [15, 'idle', "I'm here with you."]]],
  ['Low HP 20%', [[23, 'idle', 'BOBO is tired. A snack would help 🌻'], [17, 'squish', 'Crunch crunch! Thank you ♡'], [18, 'idle', 'HP 40 → no warning while… (demo)']]],
  ['AI tag missing in a hard chat', [[9, 'idle', 'That\'s a lot at once. (tag missing → 09, not 18)']]],
  ['Safety mode (no animation)', [[9, 'still', "I'm really glad you told me. Are you safe right now?"]]],
];
const sp = n => 'sprites/' + String(n).padStart(2, '0') + '.png';
document.getElementById('seqs').innerHTML = SEQ.map((s, i) => '<div class="card seqc"><h3 style="font-size:15px;margin-bottom:6px">' + s[0] + '</h3><div class="stage"><div class="cap" id="cap' + i + '"></div><div style="width:130px;height:130px;margin-bottom:8px"><div class="fbox" id="si' + i + '"></div></div></div><div class="small" style="margin:6px 0">' + s[1].map(x => pad(x[0]) + ' ' + NAME[x[0]]).join(' → ') + '</div><button class="chip sm p" id="sp' + i + '">▶ Play</button></div>').join('');
SEQ.forEach((s, i) => { setFace(document.getElementById('si' + i), s[1][0][0], 'idle'); document.getElementById('cap' + i).textContent = s[1][0][2];
  document.getElementById('sp' + i).onclick = () => { let k = 0; const step = () => { const [e, a, l] = s[1][k]; const box = document.getElementById('si' + i); box.dataset.key = ''; setFace(box, e, a); document.getElementById('cap' + i).textContent = l; if (++k < s[1].length) setTimeout(step, 1700); }; step(); }; });

/* ---------- sprite map ---------- */
const M = [
 [1,'Blushing, hands to cheeks','Shy, small, happy','Tap BOBO; a compliment','Hehe, hi!','hop once','Home, Chat, Friends','Sad or worried moments','18'],
 [2,'Big smile, sparkles','Bouncy','Watch score relaxed (0–25)','Full of energy today!','idle','Home, Body','User said tired or sad','18'],
 [3,'Small smile, "?" bubble','Head tilt, listening','No data; check-in prompt; thinking while AI replies','Hi! What are you up to?','idle','Home, Chat, Watch','Answers with a clear subject','18'],
 [4,'Spiral eyes','Wobbly','Fainted (HP 0) only','BOBO fainted. One small care action will help.','still','Home, Watch, Me','Jokes, stress, low HP above 0','none'],
 [5,'Open mouth, alert','Surprised','Tap BOBO (random)','Oh! You found me.','hop once','Home, Chat','Warnings or bad news','01'],
 [6,'Eyes half shut, drop by mouth','Tired','Not mapped now (decision 4)','—','—','—','Low HP: the drop can read as a tear','23'],
 [7,'Asleep under starry blanket','Cosy','After a sleep log','Zzz… sleep well.','breathe','Home','Daytime idle','24'],
 [8,'Ice pack, thermometer','Sick','Not used','—','—','—','Never: illness reads as punishment','—'],
 [9,'Eyes closed, soft sigh','Calm, relieved','Calm mood; comfort after stressed / angry; breathing; safety; rest mode; memorial photo (static)','I\'m breathing with you.','breathe / still','Home, Chat, Body, Me, Memories','Hunger or sleep reminders','18'],
 [10,'Drooling, fork and spoon','Hungry','Meal reminder and its follow-up only','Have you eaten yet?','idle, squish on Not yet','Home, Watch','Water, sleep or mood lines','03'],
 [11,'Eating a seed','Eating','Right after a meal is logged','Yum! You ate? Me too ♡','squish','Home, Chat','Before the user has eaten','18'],
 [12,'Sipping from a cup','Drinking','Water reminder (stands in for "thirsty") and water log','Water break with me?','idle, squish on log','Home, Watch','Meal reminders','03'],
 [13,'Glasses, book','Studying','Study break log','Study break! Rest your eyes.','idle','Home','Watch score busy (use 33)','18'],
 [14,'Big wave','Hello','Welcome screen','Hi! I\'m BOBO.','hop once','Onboarding','Sad goodbyes','32'],
 [15,'Hearts, arms open','Comforting','Comfort after sad / crying; your BOBO sending a hug; hug or win in a hard moment; supportive chat rest face','I\'m here with you.','idle','Home, Chat, Friends','Big celebrations','09'],
 [16,'Party hat, horn','Party','Colour or room unlock','A new colour for us!','hop','Home','Quest done (use 31)','31'],
 [17,'Nibbling a seed','Snacking','Snack log','Crunch crunch!','squish','Home, Chat','Meal reminder','11'],
 [18,'Smile, eyes closed','Cheerful','Default resting face; happy mood; watch steady; normal-chat fallback','Nice and steady.','idle','All','Fallback in a hard chat (use 15 / 09)','09'],
 [19,'Sparkly eyes','Excited','Replay "Hello" slide','Your week with BOBO!','hop','Memories','Everyday idle','18'],
 [20,'Heart eyes','Loved','Hug received (your BOBO or friend\'s); memory saved','Jason sent you a hug ♡','hop once','Home, Chat, Friends','Hard moments (use 15)','15'],
 [21,'Wink, sparkle','Playful','Later / snooze; tap BOBO','Okay! I\'ll ask again later.','hop once','Home, Chat','Serious moments','18'],
 [22,'Wide eyes','Shocked','Not used','—','—','—','Warnings (too alarming)','05'],
 [23,'Eyes closed, sleepy sigh','Drowsy','Sleep reminder; tired mood; low HP 40% and 20%','BOBO could use a little care.','idle','Home, Watch','Calm or relieved memories (use 09)','09'],
 [24,'Asleep, "zzz"','Sleeping','Quiet hours; after Wind down','Zzz… see you in the morning.','breathe','Home, Watch, Me','Daytime reminders','07'],
 [25,'Teary eyes','Sad','Feel-with: user sad 1–3 (1.5 s, then 15)','(then comfort)','squish','Home, Chat','About missed logs or BOBO\'s HP','15'],
 [26,'Crying','Crying','Feel-with: sad 4–5, or AI tag crying (1.5 s)','(then comfort)','squish','Home, Chat','Ever about BOBO itself','25'],
 [27,'Angry mark','Angry','Feel-with: user angry (1.5 s, then 09)','That\'s really frustrating.','squish','Home, Chat','At the user','09'],
 [28,'Worried lines, sweat','Anxious','Feel-with: user stressed, or AI tag anxious (then 09)','That sounds like a lot.','squish','Home, Chat','Watch score (use 33 / 34)','09'],
 [29,'Fever','Fever','Not used','—','—','—','Never','—'],
 [30,'"?" head scratch','Confused','Backup reply when AI is off','My thoughts got tangled. Here\'s a backup reply.','idle','Chat','Normal replies','03'],
 [31,'Party hat, confetti','Celebrating','Quest done; AI tag celebrate in a normal chat (2.5 s)','Yay! You did it ♡','hop','Home, Chat, Memories','Resting face; hard moments','18'],
 [32,'Little wave','Greeting','Daily greeting; stork box opens','Good evening!','hop once','Home, Onboarding','Sending a hug (use 15)','14'],
 [33,'Fanning, sweat drop','Busy (draft)','Watch score busy 51–75 (replaces 13); stress check answered "busy"','Busy day? A 1-minute stretch could help.','idle','Home, Body, Watch','While a reminder is in the bubble','18'],
 [34,'Under a blanket','Wants a pause (draft)','Watch score high; S17 stress check (stands in for "gently concerned")','BOBO noticed a busy body signal. How do you feel?','idle','Home, Body, Watch','Telling the user they are stressed','09'],
 [35,'Headband, sweat','Exercise (draft)','Exercise log; stretch reminder','Stretch with me for a minute?','hop on done','Home, Watch','Rest mode','18'],
 [36,'Peeking from the box','Arriving (draft)','Stork delivery','Hi! Nice to meet you.','still → 32','Onboarding','After arrival','32'],
];
const DRAFT = [33, 34, 35, 36], NEVER = [6, 8, 22, 29];
document.getElementById('board').innerHTML = M.map(r => '<button class="sp' + (DRAFT.includes(r[0]) ? ' draft' : NEVER.includes(r[0]) ? ' warn' : '') + '" onclick="document.getElementById(\'row' + r[0] + '\').scrollIntoView({block:\'center\'})" style="cursor:pointer;font:inherit"><img class="px" src="' + sp(r[0]) + '" alt=""><b>' + pad(r[0]) + ' ' + NAME[r[0]] + '</b>' + r[3] + '</button>').join('');
const SCR = ['All', 'Home', 'Chat', 'Watch', 'Body', 'Memories', 'Friends', 'Me', 'Onboarding'];
function mapTable(f) { document.getElementById('mapTable').innerHTML = '<tr><th>Sprite</th><th>File · ID</th><th>Face</th><th>Body language</th><th>Use for</th><th>Line example</th><th>Animation</th><th>Screens</th><th>Never use for</th><th>Fallback</th></tr>' + M.filter(r => f === 'All' || r[6].includes(f)).map(r => '<tr id="row' + r[0] + '"><td><img class="px" src="' + sp(r[0]) + '" alt=""></td><td>' + pad(r[0]) + '_bobo_' + NAME[r[0]].replace(/ /g, '_') + '.png</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td>' + r[3] + '</td><td>' + r[4] + '</td><td>' + r[5] + '</td><td>' + r[6] + '</td><td>' + r[7] + '</td><td>' + r[8] + '</td></tr>').join(''); }
SCR.forEach(s => document.getElementById('mapFilter').append(btn(s, '', () => { document.querySelectorAll('#mapFilter .chip').forEach(x => x.classList.toggle('on', x.textContent === s)); mapTable(s); })));
mapTable('All');

/* ---------- decisions ---------- */
const FIX = [
 [1, 'Hungry face + water line', 'ok bug fe'], [2, 'One shared resolver', 'ok fe'], [3, 'Reminder faces match', 'ok bug fe'], [4, 'One context per bubble', 'ok bug fe'], [5, 'Watch = Home', 'ok bug fe sim'], [6, 'Chat header 18, 31 only after a win', 'ok bug fe'], [7, 'Memories mood → face', 'ok bug fe'], [8, 'Sprite framing normalised', 'ok fe'], [9, 'Hug faces 15 / 20', 'ok fe'], [10, 'Eligible stress check before reminders', 'ok fe'], [12, 'Draft labels hidden', 'ok fe'],
];
const DEC = [
 ['Hug expressions', 'Sender 15 loving, receiver 20 heart eyes. Friends V8 layout and animations unchanged.', 'PRD D31 text and Friends canvas sprites'],
 ['Memorial portrait', 'Original portrait stays as a static memorial photo. Never animated, never driven by the resolver.', 'PRD F02 "Dead: no emote" gets an exception: "except the static memorial photo"'],
 ['Stress check priority', 'Eligible (high 30+ min, no movement in 20 min, under 3 a day, not quiet hours), unanswered, and not during safety mode or a supportive chat → before routine reminders. User mood always wins.', 'PRD D30 bubble order: add S17 between friend nudge and reminder'],
 ['Low HP expression', '23 drowsy at 40% and 20%. 06 is no longer used for low HP.', 'PRD F14 warnings line: 06 → 23'],
 ['Busy stress expression', '33 busy fanning everywhere, Home and Watch from the same state.', 'Any table still mapping busy → 13'],
];
const OPEN = [
 ['A', 'Hard mood before HP warnings', 'Approved. Comfort first; HP bar stays visible; HP warning bubbles wait until the supportive moment ends. Safety, fainted handling, hard-time shield and lifecycle unchanged.'],
 ['B', 'HP wording', 'Approved. 40%: "BOBO could use a little care. Would you like to take a small break together?" with Take a break / Log a meal / Rest mode. 20%: "BOBO is feeling tired. Want to share a small snack?". Same principle for all reminders.'],
 ['C', 'Hug or win in a hard moment', 'Approved. 15 loving + gentle squish (no hop); Chat shows a quiet toast; mechanics unchanged; resolver runs again after; reduced motion respected.'],
 ['D', 'Stress check "Busy"', 'Approved with conditions. Not a journal mood, never converted to Stressed. Proposed storage for the team (not built): a stress-check answer record {answer: calm | busy | stressed, at, score_bucket}; only calm / stressed also create a journal mood at intensity 3 (PRD F13). Needs team sign-off before any DB or API change.'],
 ['E', 'Fainted before quiet hours', 'Approved. Visible if the user opens the app; calm words ("BOBO is resting deeply…"), no animation, no new faint, warning or death messages during quiet hours. Revive and HP rules unchanged.'],
];
const F11 = ['The AI reply ends with one tag from the fixed list: sad, crying, angry, anxious, happy, calm, celebrate, none.',
 'Server: a missing tag or one not on the list → none (already in PRD AI step 7).',
 'New: the server also rejects happy and celebrate when the conversation is difficult: the user\'s latest check-in is sad, stressed or angry, a low check-in or hard-time shield is active, or the input classifier flagged distress. Rejected → none.',
 'New: none maps to the resting face for the context. Normal chat → 18 cheerful. Difficult chat → 15 loving (sad) or 09 calm (stressed, angry, unknown). Never 18 or 31 in a difficult chat.',
 'Feel-with tags (sad, crying, angry, anxious) show for 1.5 s, then the comfort face: 15 for sad / crying, 09 for angry / anxious.',
 'The output safety check still reads only the text. The tag never changes HP, rewards or memory.',
 'Tests: missing tag, tag off the list, celebrate while sad, happy during shield, crying in a normal chat, AI off (backup reply → 30 confused).',
 'Status: pending backend implementation requirement (fix 11). Simulated in this preview only; the repo is not touched.'];
const PRI = ['<b>Safety mode</b>: overrides everything. 09, no animation, crisis card; all else paused.', '<b>Fainted</b> (PRD D30 #1).', '<b>Quiet hours</b>: BOBO sleeps; reminders, prompts and HP warnings held.', '<b>What the user said</b> (sad, stressed, angry): feel with it 1.5 s, then comfort. Everything below waits until it\'s answered.', '<b>Supportive conversation open</b>: nothing interrupts it.', '<b>Low HP 20%, then 40%</b>: 23 drowsy (skipped in rest mode).', '<b>Eligible, unanswered stress check</b>: 34 asks how you feel.', '<b>Routine reminders</b>: meal → sleep → water → stretch → daily check-in; one in the bubble, the rest in 🔔.', '<b>Idle</b>: rest mode → your mood today → watch score → 03 curious asking.', '<b>Short feedback</b> (hug 2.5 s, win 2.5 s, logs 1.6 s) plays on top; when it ends, the resolver runs again on the latest context.'];
document.getElementById('fix').innerHTML =
 '<div class="card" style="margin-bottom:14px"><h2 style="font-size:20px;margin-bottom:6px">Approved fixes, now in this preview</h2><table><tr><th>#</th><th>Fix</th><th>Status</th></tr>' + FIX.map(f => '<tr><td>' + f[0] + '</td><td>' + f[1] + '</td><td>' + tags(f[2]) + '</td></tr>').join('') + '</table><p class="small" style="margin-top:6px">All frontend only. No change to HP, rewards, reminders, lifecycle or the database. The official canvas is untouched.</p></div>' +
 '<div class="card" style="margin-bottom:14px"><h2 style="font-size:20px;margin-bottom:6px">One priority list (replaces the two that disagreed)</h2><ol style="line-height:1.6;margin:0 0 0 18px">' + PRI.map(p => '<li>' + p + '</li>').join('') + '</ol><p class="small" style="margin-top:6px">The watch score is never described as the user\'s mood. A friend\'s BOBO only shows the vibe that friend chose to share.</p></div>' +
 '<div class="card" style="margin-bottom:14px"><h2 style="font-size:20px;margin-bottom:6px">Your five PRD decisions</h2><table><tr><th>Topic</th><th>Decision</th><th>Doc to change later (not done yet)</th></tr>' + DEC.map(d => '<tr><td><b>' + d[0] + '</b></td><td>' + d[1] + '</td><td>' + d[2] + '</td></tr>').join('') + '</table></div>' +
 '<div class="card" style="margin-bottom:14px"><h2 style="font-size:20px;margin-bottom:6px">Fix 11 · AI emote validation <span class="tag t-be">Pending backend requirement</span></h2><ol style="line-height:1.55;margin:0 0 0 18px">' + F11.map(x => '<li>' + x + '</li>').join('') + '</ol></div>' +
 '<div class="card" style="margin-bottom:14px"><h2 style="font-size:20px;margin-bottom:6px">Decisions A–E (approved)</h2><table><tr><th></th><th>Item</th><th>What the preview does</th></tr>' + OPEN.map(o => '<tr><td><b>' + o[0] + '</b></td><td><b>' + o[1] + '</b></td><td>' + o[2] + '</td></tr>').join('') + '</table></div>' +
 '<div class="card" style="margin-bottom:14px"><h2 style="font-size:20px;margin-bottom:6px">Fallback sprites (no new art)</h2><table><tr><td>Thirsty</td><td>12 drinking</td></tr><tr><td>Hugging</td><td>15 loving</td></tr><tr><td>Gently concerned</td><td>34 high blanket (stress check) or 03 curious (no data)</td></tr><tr><td>Unclear context</td><td>03 curious when nothing is known; 09 calm or 15 loving in a hard moment</td></tr></table></div>' +
 '<div class="card"><h2 style="font-size:20px;margin-bottom:6px">Judging estimate (internal)</h2><table class="score"><tr><th>Criterion</th><th>Before</th><th>With approved fixes</th><th>Why</th></tr><tr><td><b>Viral potential</b></td><td>4/5</td><td>4/5</td><td style="text-align:left">The hug and the feel-with-then-comfort moment are the clips people share. Room visuals (next phase) decide whether this reaches 5.</td></tr><tr><td><b>Practical functionality</b></td><td>3/5</td><td>4/5</td><td style="text-align:left">One resolver gives one answer on every screen and is testable (tab 2). It only counts once the team builds it in the app.</td></tr><tr><td><b>Clarity and UX</b></td><td>3/5</td><td>4/5</td><td style="text-align:left">No more mixed bubbles or mismatched faces; feelings come before chores.</td></tr><tr><td><b>Total</b></td><td>10/15</td><td>12/15</td><td></td></tr></table></div>';
})();
