(function () {
const sp = n => '<img class="px" style="width:44px;height:44px;vertical-align:middle" src="sprites/' + String(n).padStart(2, '0') + '.png" alt="">';
const T = { bug: '<span class="tag t-bug">Confirmed bug</span>', opt: '<span class="tag t-opt">Optional</span>', fe: '<span class="tag t-fe">Frontend</span>', be: '<span class="tag t-be">Backend</span>', ai: '<span class="tag t-ai">AI behaviour</span>', sim: '<span class="tag t-sim">Simulated in canvas</span>', prd: '<span class="tag t-prd">Needs PRD approval</span>' };
const FIX = [
 [1, 'Home "Not yet": hungry face with a water line', 'bug fe', 'Keep the meal subject: "Busy or not hungry?" → Busy (snooze 30 min) or Not hungry (switch to 12 drinking + water). Copy change and one follow-up step.', 'S'],
 [2, 'One resolver for every BOBO face, line and button set', 'fe', 'A single resolveBobo(context) function (shown in tab 1) used by Home, Watch, Chat header and Me. Stops each screen picking its own face. Frontend only; reads data the API already returns.', 'M'],
 [3, 'Home idle shows 33 busy fanning while asking about a meal', 'bug fe', 'While a reminder is in the bubble, BOBO shows that reminder\'s face. The watch score stays in the window weather.', 'S'],
 [4, 'Home bubble mixes the breathe line with meal buttons', 'bug fe', 'One context per bubble. Meal waits in 🔔.', 'S'],
 [5, 'Watch shows a different face from Home', 'bug fe sim', 'Watch reads the same resolver output (short line, 2 buttons).', 'S'],
 [6, 'Chat header rests on 31 celebrating', 'bug fe', 'Rest on 18 cheerful; 31 only for 2.5 s after a win.', 'S'],
 [7, 'Memory "The walk helped" (Relieved) shows 23 drowsy', 'bug fe', 'Map the memory\'s mood to its emote: Relieved → 09.', 'S'],
 [8, 'Normalise sprite framing', 'opt fe', 'Pad every sprite to one 400 × 400 frame with the feet on the same line, so swapping emotes doesn\'t make BOBO jump. No redraw.', 'S'],
 [9, 'Hug faces on Friends', 'opt fe prd', 'Sender 32 → 15, receiver 15 → 20, if you approve PRD F02 over D31.', 'S'],
 [10, 'Stress check before routine reminders', 'opt fe prd', 'Show the S17 "How do you feel?" ask above meal / water reminders while the watch score is high and unanswered.', 'S'],
 [11, 'AI emote tag must match the reply', 'opt ai be', 'The AI already returns an emote tag. Add a server check: the tag must be on an allow-list for the detected mood (for example no 31 when the user says sad); otherwise use 18. Backend change, no new route.', 'M'],
 [12, 'Hide the "draft emote" label on Home', 'opt fe', 'Keep the D24 draft list in the docs; don\'t print "draft" on the user\'s screen.', 'S'],
];
const CONF = [
 ['Hug received face', 'PRD F02 table: "Hug received → 20 heart eyes". PRD D31: "the friend\'s BOBO turns to 15". The Friends canvas follows D31.', 'Pick one. Proposal: 20 for the receiver, 15 for your BOBO sending.'],
 ['Memorial portrait', 'PRD F02: "Dead: no emote; the tomb only". The Memories memorial and "new BOBO" sheets show 09.', 'Either drop the sprite (tomb only) or note an exception for the memorial portrait.'],
 ['Stress check vs bubble order', 'PRD D30 bubble order: fainted → HP 20% → HP 40% → friend nudge → reminder → daily check-in. The S17 stress check isn\'t in that list.', 'Add S17 between friend nudge and reminder, only while unanswered.'],
 ['06 sleepy for HP 20%', 'PRD uses 06 for HP 20%. 06 has a drop near the mouth that can read as a tear. D23 says low HP looks tired, never sad.', 'Check 06 on a phone. If it reads as sad, use 23 drowsy for HP 20% too.'],
 ['Watch stress "busy"', 'Earlier docs mapped busy to 13 studying; D24 changed it to 33 busy fanning (draft).', 'Keep 33; update any doc table still showing 13.'],
];
const MISS = [
 ['Thirsty', '12 drinking', 'BOBO invites you to drink together. Reads fine. No new sprite needed.'],
 ['Hugging (two arms around something)', '15 loving', 'Arms open with hearts reads as a hug. Optional new sprite later.'],
 ['Gently concerned (asks, doesn\'t judge)', '34 high blanket (draft) or 03 curious', 'Used for the stress check. Optional new sprite for a softer "are you okay?" look.'],
 ['Stretching (not workout)', '35 exercise (draft)', 'Headband reads as a workout; fine for a 1-minute stretch.'],
 ['Listening while you type', '03 curious', 'Good enough. No new sprite.'],
];
const DUP = [['16 party / 31 celebrating', 'Almost the same. Use 31 for wins, 16 only for unlocks.'], ['09 relieved / 23 drowsy', 'Both eyes-closed. 09 = calm, relieved, breathing. 23 = sleepy. Keep both, never swap.'], ['14 waving / 32 greeting', 'Both wave. 14 for onboarding hello, 32 for daily greetings.'], ['24 sleeping / 07 sleeping blanket', '24 = quiet hours, 07 = after a sleep log.']];
const J = [
 ['Viral potential', 4, 4, 'A BOBO that reacts to the right thing at the right moment is the part people film and share. The hug (heart eyes, +10 HP) and the feel-with-then-comfort moment are the clips. Mismatched faces make it look random.'],
 ['Practical functionality', 3, 4, 'Today the screens disagree (Home 33, Watch 18, Chat 31 for the same moment). One resolver gives one answer everywhere and is easy to test with a fake clock.'],
 ['Clarity and UX', 3, 4, 'The water-under-a-hungry-face bug and two contexts in one bubble are the clearest UX faults a judge would notice in a 3-minute demo.'],
];
document.getElementById('fix').innerHTML =
 '<div class="card" style="margin-bottom:14px"><h2 style="font-size:20px;margin-bottom:6px">Ranked fixes</h2><p class="small">Approve each one separately. Effort: S = under an hour, M = half a day. None touch the database, HP, rewards, reminders or lifecycle rules.</p><table><tr><th>#</th><th>Fix</th><th>Type</th><th>Change</th><th>Effort</th></tr>' + FIX.map(f => '<tr><td>' + f[0] + '</td><td><b>' + f[1] + '</b></td><td>' + f[2].split(' ').map(k => T[k]).join('') + '</td><td>' + f[3] + '</td><td>' + f[4] + '</td></tr>').join('') + '</table></div>' +
 '<div class="card" style="margin-bottom:14px"><h2 style="font-size:20px;margin-bottom:6px">Priority rules</h2><ol style="line-height:1.6;margin:0 0 0 18px"><li><b>Safety mode</b> wins over everything: 09 still, no animation, crisis card.</li><li><b>Fainted / HP warnings</b> in PRD D30 order.</li><li><b>What the user said</b> (check-in or chat): feel with it for 1.5 s (25 / 26 / 27 / 28), then comfort (15 or 09). Reminders wait in 🔔.</li><li><b>Direct moments</b>: hug received (20), task done (31), for 2.5 s, then back.</li><li><b>Active reminder</b>: its own face, line and buttons together (meal 10, water 12, sleep 23, stretch 35, check-in 03).</li><li><b>Watch score high and unanswered</b>: 34 asks "How do you feel?" (proposed; see conflicts).</li><li><b>Idle</b>: user\'s mood today, else watch score face, else 03 curious asking.</li></ol><p class="small" style="margin-top:6px">The watch score is never described as the user\'s mood. A friend\'s BOBO only ever shows the vibe that friend chose to share.</p></div>' +
 '<div class="card" style="margin-bottom:14px"><h2 style="font-size:20px;margin-bottom:6px">PRD conflicts to decide</h2><table><tr><th>Topic</th><th>What disagrees</th><th>Proposal</th></tr>' + CONF.map(c => '<tr><td><b>' + c[0] + '</b></td><td>' + c[1] + '</td><td>' + c[2] + '</td></tr>').join('') + '</table></div>' +
 '<div class="card" style="margin-bottom:14px"><h2 style="font-size:20px;margin-bottom:6px">Missing expressions and fallbacks</h2><p class="small">All fallbacks use existing sprites. New sprites listed only for your approval; nothing redrawn.</p><table><tr><th>Needed</th><th>Fallback now</th><th>Note</th></tr>' + MISS.map(m => '<tr><td>' + m[0] + '</td><td>' + m[1].replace(/(\d\d)/, (x) => sp(+x) + ' ' + x) + '</td><td>' + m[2] + '</td></tr>').join('') + '</table><h3 style="margin:12px 0 6px;font-size:16px">Near duplicates</h3><table>' + DUP.map(d => '<tr><td><b>' + d[0] + '</b></td><td>' + d[1] + '</td></tr>').join('') + '</table><h3 style="margin:12px 0 6px;font-size:16px">Don\'t use in normal states</h3><p style="margin:0">' + sp(8) + ' 08 sick, ' + sp(29) + ' 29 fever (illness reads as punishment), ' + sp(22) + ' 22 shocked (too alarming for warnings).</p></div>' +
 '<div class="card"><h2 style="font-size:20px;margin-bottom:6px">Judging assessment (internal estimate)</h2><table class="score"><tr><th>Criterion</th><th>Today</th><th>With fixes 1–7</th><th>Why</th></tr>' + J.map(j => '<tr><td><b>' + j[0] + '</b></td><td>' + j[1] + '/5</td><td>' + j[2] + '/5</td><td style="text-align:left">' + j[3] + '</td></tr>').join('') + '<tr><td><b>Total</b></td><td>10/15</td><td>12/15</td><td></td></tr></table><p class="small" style="margin-top:6px">Scores are my estimates, not official results. The remaining gap is visual polish and the live AI demo, outside this audit.</p></div>';
})();
